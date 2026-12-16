import base64
import hashlib
import hmac
import json
from dataclasses import dataclass
from typing import Literal, Protocol
from urllib import error as urllib_error
from urllib import request as urllib_request
from uuid import uuid4

from ..core.config import Settings

STUB_CHECKOUT_SECRET = "primeera-dev-stub-secret"
STUB_WEBHOOK_SECRET = "primeera-dev-stub-webhook-secret"


class PaymentGatewayError(RuntimeError):
    """Raised when payment gateway communication fails."""


@dataclass(frozen=True)
class GatewayOrder:
    gateway_order_id: str
    amount_minor: int
    currency: str
    receipt: str


class PaymentGateway(Protocol):
    @property
    def mode(self) -> Literal["razorpay", "stub"]: ...

    @property
    def key_id(self) -> str: ...

    def create_order(
        self,
        *,
        amount_minor: int,
        currency: str,
        receipt: str,
        notes: dict[str, str],
    ) -> GatewayOrder: ...

    def verify_checkout_signature(
        self,
        *,
        gateway_order_id: str,
        gateway_payment_id: str,
        signature: str,
    ) -> bool: ...

    def verify_webhook_signature(
        self,
        *,
        raw_body: bytes,
        signature: str,
    ) -> bool: ...


def sign_checkout_payload(
    *, secret: str, gateway_order_id: str, gateway_payment_id: str
) -> str:
    message = f"{gateway_order_id}|{gateway_payment_id}".encode()
    return hmac.new(secret.encode("utf-8"), message, hashlib.sha256).hexdigest()


def sign_webhook_payload(*, secret: str, raw_body: bytes) -> str:
    return hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()


class RazorpayGateway:
    mode: Literal["razorpay", "stub"] = "razorpay"

    def __init__(
        self,
        *,
        key_id: str,
        key_secret: str,
        webhook_secret: str,
        base_url: str = "https://api.razorpay.com/v1",
        timeout_seconds: int = 15,
    ) -> None:
        self._key_id = key_id.strip()
        self._key_secret = key_secret.strip()
        self._webhook_secret = webhook_secret.strip()
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds

    @property
    def key_id(self) -> str:
        return self._key_id

    def create_order(
        self,
        *,
        amount_minor: int,
        currency: str,
        receipt: str,
        notes: dict[str, str],
    ) -> GatewayOrder:
        credentials = f"{self._key_id}:{self._key_secret}".encode()
        auth_header = base64.b64encode(credentials).decode("ascii")
        payload = json.dumps(
            {
                "amount": amount_minor,
                "currency": currency,
                "receipt": receipt[:40],
                "notes": notes,
            }
        ).encode("utf-8")

        req = urllib_request.Request(
            url=f"{self._base_url}/orders",
            data=payload,
            method="POST",
            headers={
                "Authorization": f"Basic {auth_header}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
        )
        try:
            with urllib_request.urlopen(req, timeout=self._timeout_seconds) as resp:
                body = json.loads(resp.read().decode("utf-8"))
        except urllib_error.HTTPError as exc:
            raise PaymentGatewayError(
                f"Razorpay order creation failed with status {exc.code}"
            ) from exc
        except (urllib_error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            raise PaymentGatewayError("Unable to reach Razorpay API") from exc

        gateway_order_id = body.get("id")
        if not isinstance(gateway_order_id, str) or not gateway_order_id:
            raise PaymentGatewayError("Razorpay response missing order id")
        return GatewayOrder(
            gateway_order_id=gateway_order_id,
            amount_minor=int(body.get("amount", amount_minor)),
            currency=str(body.get("currency", currency)),
            receipt=str(body.get("receipt", receipt)),
        )

    def verify_checkout_signature(
        self,
        *,
        gateway_order_id: str,
        gateway_payment_id: str,
        signature: str,
    ) -> bool:
        if not (gateway_order_id and gateway_payment_id and signature):
            return False
        expected = sign_checkout_payload(
            secret=self._key_secret,
            gateway_order_id=gateway_order_id,
            gateway_payment_id=gateway_payment_id,
        )
        return hmac.compare_digest(expected, signature.strip())

    def verify_webhook_signature(
        self,
        *,
        raw_body: bytes,
        signature: str,
    ) -> bool:
        if not (self._webhook_secret and signature and raw_body):
            return False
        expected = sign_webhook_payload(
            secret=self._webhook_secret,
            raw_body=raw_body,
        )
        return hmac.compare_digest(expected, signature.strip())


class StubPaymentGateway:
    mode: Literal["razorpay", "stub"] = "stub"

    def __init__(self, *, webhook_secret: str = "") -> None:
        self._webhook_secret = webhook_secret.strip() or STUB_WEBHOOK_SECRET

    @property
    def key_id(self) -> str:
        return ""

    def create_order(
        self,
        *,
        amount_minor: int,
        currency: str,
        receipt: str,
        notes: dict[str, str],
    ) -> GatewayOrder:
        del notes
        return GatewayOrder(
            gateway_order_id=f"order_stub_{uuid4().hex[:14]}",
            amount_minor=amount_minor,
            currency=currency,
            receipt=receipt,
        )

    def verify_checkout_signature(
        self,
        *,
        gateway_order_id: str,
        gateway_payment_id: str,
        signature: str,
    ) -> bool:
        if not (gateway_order_id and gateway_payment_id and signature):
            return False
        expected = sign_checkout_payload(
            secret=STUB_CHECKOUT_SECRET,
            gateway_order_id=gateway_order_id,
            gateway_payment_id=gateway_payment_id,
        )
        return hmac.compare_digest(expected, signature.strip())

    def verify_webhook_signature(
        self,
        *,
        raw_body: bytes,
        signature: str,
    ) -> bool:
        if not (signature and raw_body):
            return False
        expected = sign_webhook_payload(
            secret=self._webhook_secret,
            raw_body=raw_body,
        )
        return hmac.compare_digest(expected, signature.strip())


def get_payment_gateway(settings: Settings) -> PaymentGateway:
    if settings.resolved_payment_provider == "razorpay":
        return RazorpayGateway(
            key_id=settings.razorpay_key_id,
            key_secret=settings.razorpay_key_secret.get_secret_value(),
            webhook_secret=settings.razorpay_webhook_secret.get_secret_value(),
        )
    return StubPaymentGateway(
        webhook_secret=settings.razorpay_webhook_secret.get_secret_value()
    )
