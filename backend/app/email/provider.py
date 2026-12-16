import json
import logging
import smtplib
from dataclasses import dataclass
from email.message import EmailMessage
from pathlib import Path
from typing import Literal, Protocol
from urllib import error as urllib_error
from urllib import request as urllib_request
from uuid import uuid4

from ..core.config import Settings

logger = logging.getLogger("uvicorn.error")


class EmailDeliveryError(RuntimeError):
    """Raised when sending a transactional email fails."""


@dataclass(frozen=True)
class EmailSendResult:
    provider_message_id: str


class EmailProvider(Protocol):
    @property
    def mode(self) -> Literal["resend", "smtp", "console"]: ...

    def send_email(
        self,
        *,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
    ) -> EmailSendResult: ...


class ResendEmailProvider:
    mode: Literal["resend", "smtp", "console"] = "resend"

    def __init__(
        self,
        *,
        api_key: str,
        from_address: str,
        reply_to: str = "",
        base_url: str = "https://api.resend.com",
        timeout_seconds: int = 15,
    ) -> None:
        self._api_key = api_key.strip()
        self._from_address = from_address.strip()
        self._reply_to = reply_to.strip()
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds

    def send_email(
        self,
        *,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
    ) -> EmailSendResult:
        body: dict[str, object] = {
            "from": self._from_address,
            "to": [to_email],
            "subject": subject,
            "html": html_body,
            "text": text_body,
        }
        if self._reply_to:
            body["reply_to"] = self._reply_to

        req = urllib_request.Request(
            url=f"{self._base_url}/emails",
            data=json.dumps(body).encode("utf-8"),
            method="POST",
            headers={
                "Authorization": f"Bearer {self._api_key}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
        )
        try:
            with urllib_request.urlopen(req, timeout=self._timeout_seconds) as resp:
                parsed = json.loads(resp.read().decode("utf-8"))
        except urllib_error.HTTPError as exc:
            raise EmailDeliveryError(
                f"Resend API failed with status {exc.code}"
            ) from exc
        except (urllib_error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            raise EmailDeliveryError("Unable to reach Resend API") from exc

        message_id = parsed.get("id")
        if not isinstance(message_id, str) or not message_id:
            raise EmailDeliveryError("Resend response missing message id")
        return EmailSendResult(provider_message_id=message_id)


class SmtpEmailProvider:
    mode: Literal["resend", "smtp", "console"] = "smtp"

    def __init__(
        self,
        *,
        host: str,
        port: int,
        from_address: str,
        reply_to: str = "",
        username: str = "",
        password: str = "",
        use_tls: bool = True,
        use_ssl: bool = False,
        timeout_seconds: int = 15,
    ) -> None:
        self._host = host.strip()
        self._port = port
        self._from_address = from_address.strip()
        self._reply_to = reply_to.strip()
        self._username = username.strip()
        self._password = password
        self._use_tls = use_tls
        self._use_ssl = use_ssl
        self._timeout_seconds = timeout_seconds

    def send_email(
        self,
        *,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
    ) -> EmailSendResult:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = self._from_address
        msg["To"] = to_email
        if self._reply_to:
            msg["Reply-To"] = self._reply_to
        msg_id = f"<{uuid4().hex}@primeera.local>"
        msg["Message-ID"] = msg_id
        msg.set_content(text_body)
        msg.add_alternative(html_body, subtype="html")

        try:
            if self._use_ssl:
                with smtplib.SMTP_SSL(
                    self._host, self._port, timeout=self._timeout_seconds
                ) as server:
                    if self._username:
                        server.login(self._username, self._password)
                    server.send_message(msg)
            else:
                with smtplib.SMTP(
                    self._host, self._port, timeout=self._timeout_seconds
                ) as server:
                    if self._use_tls:
                        server.starttls()
                    if self._username:
                        server.login(self._username, self._password)
                    server.send_message(msg)
        except (OSError, smtplib.SMTPException) as exc:
            raise EmailDeliveryError(
                f"SMTP delivery failed: {type(exc).__name__}"
            ) from exc

        return EmailSendResult(provider_message_id=msg_id)


class ConsoleEmailProvider:
    mode: Literal["resend", "smtp", "console"] = "console"

    def __init__(
        self,
        *,
        from_address: str,
        outbox_path: Path | None = None,
    ) -> None:
        self._from_address = from_address.strip()
        self._outbox_path = outbox_path

    def send_email(
        self,
        *,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
    ) -> EmailSendResult:
        message_id = f"console_{uuid4().hex[:16]}"
        logger.info(
            json.dumps(
                {
                    "email_delivery": "console",
                    "message_id": message_id,
                    "to": to_email,
                    "subject": subject,
                }
            )
        )
        if self._outbox_path is not None:
            self._outbox_path.mkdir(parents=True, exist_ok=True)
            out_file = self._outbox_path / f"{message_id}.json"
            out_file.write_text(
                json.dumps(
                    {
                        "message_id": message_id,
                        "from": self._from_address,
                        "to": to_email,
                        "subject": subject,
                        "text_body": text_body,
                        "html_body": html_body,
                    },
                    indent=2,
                ),
                encoding="utf-8",
            )
        return EmailSendResult(provider_message_id=message_id)


def get_email_provider(settings: Settings) -> EmailProvider:
    resolved = settings.resolved_email_provider
    if resolved == "resend":
        return ResendEmailProvider(
            api_key=settings.resend_api_key.get_secret_value(),
            from_address=settings.email_from,
            reply_to=settings.email_reply_to,
        )
    if resolved == "smtp":
        return SmtpEmailProvider(
            host=settings.smtp_host,
            port=settings.smtp_port,
            from_address=settings.email_from,
            reply_to=settings.email_reply_to,
            username=settings.smtp_user,
            password=settings.smtp_password.get_secret_value(),
            use_tls=settings.smtp_use_tls,
            use_ssl=settings.smtp_use_ssl,
        )
    return ConsoleEmailProvider(
        from_address=settings.email_from,
        outbox_path=settings.email_outbox_path,
    )
