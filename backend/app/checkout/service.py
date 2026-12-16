import hashlib
import json
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID, uuid4

from fastapi import HTTPException
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..auth.rate_limit import LoginRateLimiter
from ..core.config import Settings
from ..core.security import generate_token, hash_token
from ..email import deliver_order_email
from ..email.provider import EmailProvider
from ..models import (
    Category,
    DownloadLog,
    DownloadToken,
    Order,
    Payment,
    Product,
    ProductFile,
    WebhookEvent,
)
from ..storage.base import StorageProvider
from .gateway import PaymentGateway, PaymentGatewayError
from .schemas import (
    CreateOrderIn,
    CreateOrderOut,
    DownloadInfoOut,
    OrderConfirmationOut,
    OrderProductOut,
    ResendBuyerDownloadIn,
    ResendBuyerDownloadOut,
    VerifyPaymentIn,
    WebhookAckOut,
)

email_resend_rate_limiter = LoginRateLimiter()


def _cover_url_for_product(db: Session, product: Product) -> str | None:
    cover = db.scalar(
        select(ProductFile).where(
            ProductFile.product_id == product.id,
            ProductFile.kind == "cover",
        )
    )
    if not cover:
        return None
    return f"/api/v1/products/{product.slug}/cover?v={cover.version}"


def _build_order_product_out(db: Session, product: Product) -> OrderProductOut:
    return OrderProductOut(
        slug=product.slug,
        title=product.title,
        subtitle=product.subtitle,
        author_name=product.author_name,
        format=product.format,
        edition=product.edition,
        price_minor=product.price_minor,
        currency="INR",
        cover_url=_cover_url_for_product(db, product),
    )


def _issue_download_token(
    db: Session, settings: Settings, order_id: UUID
) -> tuple[str, DownloadToken]:
    now = datetime.now(UTC)
    raw_token = generate_token()
    token_row = DownloadToken(
        order_id=order_id,
        token_hash=hash_token(raw_token),
        expires_at=now + timedelta(hours=settings.download_token_ttl_hours),
    )
    db.add(token_row)
    db.flush()
    return raw_token, token_row


def _capture_payment_locked(
    *,
    db: Session,
    settings: Settings,
    order: Order,
    gateway_payment_id: str,
    amount_minor: int,
    currency: str,
    issue_token_for_response: bool,
) -> tuple[Payment, str | None, DownloadToken | None, bool]:
    if amount_minor != order.amount_minor or currency != order.currency:
        raise HTTPException(
            status_code=400,
            detail="Payment amount or currency does not match order",
        )
    if order.status in ("refunded", "cancelled"):
        raise HTTPException(
            status_code=409,
            detail=f"Order cannot be captured in status {order.status}",
        )

    existing_captured = db.scalar(
        select(Payment).where(
            Payment.order_id == order.id,
            Payment.status == "captured",
        )
    )
    if existing_captured:
        if existing_captured.gateway_payment_id != gateway_payment_id:
            raise HTTPException(
                status_code=409,
                detail="Order is already paid with a different payment",
            )
        order.status = "paid"
        if not issue_token_for_response:
            return existing_captured, None, None, False

        now = datetime.now(UTC)
        used_count = int(
            db.scalar(
                select(func.count(DownloadLog.id))
                .join(DownloadToken, DownloadLog.token_id == DownloadToken.id)
                .where(
                    DownloadToken.order_id == order.id,
                    DownloadLog.allowed.is_(True),
                )
            )
            or 0
        )
        if used_count > 0:
            return existing_captured, None, None, False

        db.execute(
            update(DownloadToken)
            .where(
                DownloadToken.order_id == order.id,
                DownloadToken.revoked_at.is_(None),
            )
            .values(revoked_at=now)
        )
        raw_token, token_row = _issue_download_token(db, settings, order.id)
        return existing_captured, raw_token, token_row, False

    payment = db.scalar(
        select(Payment).where(Payment.gateway_payment_id == gateway_payment_id)
    )
    if payment:
        if payment.order_id != order.id:
            raise HTTPException(
                status_code=409,
                detail="Payment reference belongs to a different order",
            )
        payment.status = "captured"
        payment.amount_minor = order.amount_minor
        payment.currency = order.currency
    else:
        payment = Payment(
            order_id=order.id,
            gateway_payment_id=gateway_payment_id,
            status="captured",
            amount_minor=order.amount_minor,
            currency=order.currency,
        )
        db.add(payment)

    order.status = "paid"
    db.flush()

    raw_token, token_row = _issue_download_token(db, settings, order.id)
    return payment, raw_token, token_row, True


def _build_confirmation_response(
    *,
    db: Session,
    settings: Settings,
    order: Order,
    product: Product,
    gateway_payment_id: str | None,
    raw_token: str | None,
    token_row: DownloadToken | None,
    email_delivery_status: str | None = None,
) -> OrderConfirmationOut:
    return OrderConfirmationOut(
        order_id=order.id,
        status=order.status,  # type: ignore[arg-type]
        amount_minor=order.amount_minor,
        currency="INR",
        buyer_name=order.full_name,
        buyer_email=order.email,
        gateway_order_id=order.gateway_order_id,
        gateway_payment_id=gateway_payment_id,
        product=_build_order_product_out(db, product),
        download_token=raw_token,
        download_page_url=f"/downloads/{raw_token}" if raw_token else None,
        download_file_url=(
            f"/api/v1/downloads/{raw_token}/file" if raw_token else None
        ),
        download_expires_at=token_row.expires_at if token_row else None,
        max_downloads=settings.download_max_attempts if raw_token else None,
        email_delivery_status=email_delivery_status,  # type: ignore[arg-type]
    )


def create_checkout_order(
    *,
    db: Session,
    settings: Settings,
    gateway: PaymentGateway,
    storage: StorageProvider,
    payload: CreateOrderIn,
) -> CreateOrderOut:
    clean_name = payload.full_name.strip()
    if len(clean_name) < 2:
        raise HTTPException(
            status_code=422,
            detail="Please enter your full name",
        )
    clean_email = str(payload.email).strip().lower()

    row = db.execute(
        select(Product)
        .join(Category, Product.category_id == Category.id)
        .where(
            Product.slug == payload.product_slug,
            Product.status == "published",
            Category.is_active.is_(True),
        )
    ).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Book not found")

    paid_file = db.scalar(
        select(ProductFile).where(
            ProductFile.product_id == row.id,
            ProductFile.kind == "paid_pdf",
        )
    )
    if not paid_file or not storage.exists(paid_file.object_key):
        raise HTTPException(
            status_code=409,
            detail="This eBook is temporarily unavailable for purchase",
        )

    order = Order(
        product_id=row.id,
        full_name=clean_name,
        email=clean_email,
        amount_minor=row.price_minor,
        currency=row.currency,
        status="pending",
    )
    db.add(order)
    db.flush()

    try:
        gw_order = gateway.create_order(
            amount_minor=row.price_minor,
            currency=row.currency,
            receipt=f"ord_{order.id.hex[:24]}",
            notes={
                "order_id": str(order.id),
                "product_slug": row.slug,
                "buyer_email": clean_email,
            },
        )
    except PaymentGatewayError as exc:
        db.rollback()
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    order.gateway_order_id = gw_order.gateway_order_id
    db.commit()
    db.refresh(order)

    return CreateOrderOut(
        order_id=order.id,
        gateway_order_id=gw_order.gateway_order_id,
        amount_minor=order.amount_minor,
        currency="INR",
        mode=gateway.mode,
        key_id=gateway.key_id or None,
        buyer_name=order.full_name,
        buyer_email=order.email,
        product=_build_order_product_out(db, row),
    )


def verify_checkout_payment(
    *,
    db: Session,
    settings: Settings,
    gateway: PaymentGateway,
    email_provider: EmailProvider,
    payload: VerifyPaymentIn,
) -> OrderConfirmationOut:
    order = db.scalar(
        select(Order).where(Order.id == payload.order_id).with_for_update()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if not order.gateway_order_id or order.gateway_order_id != payload.gateway_order_id:
        raise HTTPException(status_code=400, detail="Order reference mismatch")

    if not gateway.verify_checkout_signature(
        gateway_order_id=payload.gateway_order_id,
        gateway_payment_id=payload.gateway_payment_id,
        signature=payload.gateway_signature,
    ):
        raise HTTPException(
            status_code=400,
            detail="Payment signature verification failed",
        )

    payment, raw_token, token_row, newly_captured = _capture_payment_locked(
        db=db,
        settings=settings,
        order=order,
        gateway_payment_id=payload.gateway_payment_id,
        amount_minor=order.amount_minor,
        currency=order.currency,
        issue_token_for_response=True,
    )
    product = db.get(Product, order.product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Purchased product not found")

    db.commit()

    email_status: str | None = None
    if newly_captured and raw_token and token_row:
        delivery = deliver_order_email(
            db=db,
            settings=settings,
            provider=email_provider,
            order=order,
            product=product,
            raw_token=raw_token,
            expires_at=token_row.expires_at,
            kind="purchase_receipt",
            payment_id=payment.gateway_payment_id,
        )
        email_status = delivery.status

    return _build_confirmation_response(
        db=db,
        settings=settings,
        order=order,
        product=product,
        gateway_payment_id=payment.gateway_payment_id,
        raw_token=raw_token,
        token_row=token_row,
        email_delivery_status=email_status,
    )


def simulate_stub_payment(
    *,
    db: Session,
    settings: Settings,
    gateway: PaymentGateway,
    email_provider: EmailProvider,
    order_id: UUID,
    outcome: str,
) -> OrderConfirmationOut:
    if settings.app_env == "production" or gateway.mode != "stub":
        raise HTTPException(
            status_code=403,
            detail="Payment simulation is only available in local stub mode",
        )

    order = db.scalar(select(Order).where(Order.id == order_id).with_for_update())
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    product = db.get(Product, order.product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if outcome == "failed":
        if order.status == "paid":
            raise HTTPException(status_code=409, detail="Order is already paid")
        failed_payment_id = f"pay_stub_fail_{uuid4().hex[:14]}"
        order.status = "failed"
        db.add(
            Payment(
                order_id=order.id,
                gateway_payment_id=failed_payment_id,
                status="failed",
                amount_minor=order.amount_minor,
                currency=order.currency,
            )
        )
        db.commit()
        return _build_confirmation_response(
            db=db,
            settings=settings,
            order=order,
            product=product,
            gateway_payment_id=failed_payment_id,
            raw_token=None,
            token_row=None,
        )

    payment, raw_token, token_row, newly_captured = _capture_payment_locked(
        db=db,
        settings=settings,
        order=order,
        gateway_payment_id=f"pay_stub_{uuid4().hex[:14]}",
        amount_minor=order.amount_minor,
        currency=order.currency,
        issue_token_for_response=True,
    )
    db.commit()

    email_status: str | None = None
    if newly_captured and raw_token and token_row:
        delivery = deliver_order_email(
            db=db,
            settings=settings,
            provider=email_provider,
            order=order,
            product=product,
            raw_token=raw_token,
            expires_at=token_row.expires_at,
            kind="purchase_receipt",
            payment_id=payment.gateway_payment_id,
        )
        email_status = delivery.status

    return _build_confirmation_response(
        db=db,
        settings=settings,
        order=order,
        product=product,
        gateway_payment_id=payment.gateway_payment_id,
        raw_token=raw_token,
        token_row=token_row,
        email_delivery_status=email_status,
    )


def _extract_webhook_entities(
    body: dict[str, Any],
) -> tuple[str | None, str | None, int | None, str | None]:
    payload_obj = body.get("payload")
    if not isinstance(payload_obj, dict):
        return None, None, None, None

    payment_entity = (
        payload_obj.get("payment", {}).get("entity", {})
        if isinstance(payload_obj.get("payment"), dict)
        else {}
    )
    order_entity = (
        payload_obj.get("order", {}).get("entity", {})
        if isinstance(payload_obj.get("order"), dict)
        else {}
    )
    refund_entity = (
        payload_obj.get("refund", {}).get("entity", {})
        if isinstance(payload_obj.get("refund"), dict)
        else {}
    )

    gateway_order_id = payment_entity.get("order_id") or order_entity.get("id")
    gateway_payment_id = payment_entity.get("id") or refund_entity.get("payment_id")
    raw_amount = payment_entity.get("amount") or order_entity.get("amount")
    amount_minor = int(raw_amount) if isinstance(raw_amount, int) else None
    currency = payment_entity.get("currency") or order_entity.get("currency")
    return (
        str(gateway_order_id) if gateway_order_id else None,
        str(gateway_payment_id) if gateway_payment_id else None,
        amount_minor,
        str(currency) if currency else None,
    )


def process_razorpay_webhook(
    *,
    db: Session,
    settings: Settings,
    gateway: PaymentGateway,
    email_provider: EmailProvider,
    raw_body: bytes,
    signature: str,
    header_event_id: str | None,
) -> WebhookAckOut:
    if not gateway.verify_webhook_signature(raw_body=raw_body, signature=signature):
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    try:
        parsed = json.loads(raw_body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=400, detail="Invalid JSON payload") from exc

    if not isinstance(parsed, dict) or not isinstance(parsed.get("event"), str):
        raise HTTPException(status_code=400, detail="Invalid webhook event payload")

    event_type = parsed["event"]
    event_id = (header_event_id or "").strip() or hashlib.sha256(raw_body).hexdigest()

    existing_event = db.scalar(
        select(WebhookEvent).where(WebhookEvent.event_id == event_id)
    )
    if existing_event and existing_event.processed_at is not None:
        return WebhookAckOut(status="already_processed")

    if not existing_event:
        existing_event = WebhookEvent(event_id=event_id, event_type=event_type)
        db.add(existing_event)
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            return WebhookAckOut(status="already_processed")

    gateway_order_id, gateway_payment_id, amount_minor, currency = (
        _extract_webhook_entities(parsed)
    )

    now = datetime.now(UTC)
    handled = False
    pending_email: tuple[Order, Product, str, DownloadToken, str] | None = None

    if event_type in ("payment.captured", "order.paid") and gateway_order_id:
        order = db.scalar(
            select(Order)
            .where(Order.gateway_order_id == gateway_order_id)
            .with_for_update()
        )
        if order and gateway_payment_id:
            payment, raw_token, token_row, newly_captured = _capture_payment_locked(
                db=db,
                settings=settings,
                order=order,
                gateway_payment_id=gateway_payment_id,
                amount_minor=(
                    amount_minor if amount_minor is not None else order.amount_minor
                ),
                currency=currency or order.currency,
                issue_token_for_response=False,
            )
            if newly_captured and raw_token and token_row:
                product = db.get(Product, order.product_id)
                if product:
                    pending_email = (
                        order,
                        product,
                        raw_token,
                        token_row,
                        payment.gateway_payment_id,
                    )
            handled = True
    elif event_type == "payment.failed" and gateway_order_id:
        order = db.scalar(
            select(Order)
            .where(Order.gateway_order_id == gateway_order_id)
            .with_for_update()
        )
        if order and order.status == "pending":
            order.status = "failed"
            if gateway_payment_id:
                existing_payment = db.scalar(
                    select(Payment).where(
                        Payment.gateway_payment_id == gateway_payment_id
                    )
                )
                if not existing_payment:
                    db.add(
                        Payment(
                            order_id=order.id,
                            gateway_payment_id=gateway_payment_id,
                            status="failed",
                            amount_minor=order.amount_minor,
                            currency=order.currency,
                        )
                    )
            handled = True
    elif event_type in ("refund.processed", "payment.refunded"):
        order: Order | None = None
        if gateway_order_id:
            order = db.scalar(
                select(Order)
                .where(Order.gateway_order_id == gateway_order_id)
                .with_for_update()
            )
        elif gateway_payment_id:
            pay_row = db.scalar(
                select(Payment).where(Payment.gateway_payment_id == gateway_payment_id)
            )
            if pay_row:
                order = db.scalar(
                    select(Order).where(Order.id == pay_row.order_id).with_for_update()
                )
        if order:
            order.status = "refunded"
            if gateway_payment_id:
                pay_row = db.scalar(
                    select(Payment).where(
                        Payment.gateway_payment_id == gateway_payment_id
                    )
                )
                if pay_row:
                    pay_row.status = "refunded"
            db.execute(
                update(DownloadToken)
                .where(
                    DownloadToken.order_id == order.id,
                    DownloadToken.revoked_at.is_(None),
                )
                .values(revoked_at=now)
            )
            handled = True

    existing_event.processed_at = now
    db.commit()

    if pending_email is not None:
        p_order, p_product, p_token, p_token_row, p_payment_id = pending_email
        deliver_order_email(
            db=db,
            settings=settings,
            provider=email_provider,
            order=p_order,
            product=p_product,
            raw_token=p_token,
            expires_at=p_token_row.expires_at,
            kind="purchase_receipt",
            payment_id=p_payment_id,
        )

    return WebhookAckOut(status="processed" if handled else "ignored")


def _resolve_valid_download_token(
    db: Session, settings: Settings, raw_token: str
) -> tuple[DownloadToken, Order, Product, int]:
    token_hash = hash_token(raw_token.strip())
    token_row = db.scalar(
        select(DownloadToken).where(DownloadToken.token_hash == token_hash)
    )
    if not token_row:
        raise HTTPException(status_code=404, detail="Download link not found")
    if token_row.revoked_at is not None:
        raise HTTPException(
            status_code=410, detail="This download link has been revoked"
        )
    if token_row.expires_at <= datetime.now(UTC):
        raise HTTPException(status_code=410, detail="This download link has expired")

    order = db.get(Order, token_row.order_id)
    if not order or order.status != "paid":
        raise HTTPException(
            status_code=403,
            detail="Order is not eligible for download",
        )
    product = db.get(Product, order.product_id)
    if not product:
        raise HTTPException(status_code=404, detail="eBook not found")

    downloads_used = int(
        db.scalar(
            select(func.count(DownloadLog.id)).where(
                DownloadLog.token_id == token_row.id,
                DownloadLog.allowed.is_(True),
            )
        )
        or 0
    )
    return token_row, order, product, downloads_used


def get_download_info(
    *, db: Session, settings: Settings, raw_token: str
) -> DownloadInfoOut:
    token_row, order, product, downloads_used = _resolve_valid_download_token(
        db, settings, raw_token
    )
    remaining = max(0, settings.download_max_attempts - downloads_used)
    return DownloadInfoOut(
        order_id=order.id,
        product_slug=product.slug,
        product_title=product.title,
        product_subtitle=product.subtitle,
        author_name=product.author_name,
        edition=product.edition,
        format=product.format,
        buyer_name=order.full_name,
        buyer_email=order.email,
        expires_at=token_row.expires_at,
        downloads_used=downloads_used,
        max_downloads=settings.download_max_attempts,
        remaining_downloads=remaining,
        download_file_url=f"/api/v1/downloads/{raw_token.strip()}/file",
    )


def serve_download_file(
    *,
    db: Session,
    settings: Settings,
    storage: StorageProvider,
    raw_token: str,
) -> tuple[bytes, str]:
    token_row, _order, product, downloads_used = _resolve_valid_download_token(
        db, settings, raw_token
    )
    if downloads_used >= settings.download_max_attempts:
        db.add(DownloadLog(token_id=token_row.id, allowed=False))
        db.commit()
        raise HTTPException(
            status_code=429,
            detail="Maximum download limit reached for this link",
        )

    paid_file = db.scalar(
        select(ProductFile).where(
            ProductFile.product_id == product.id,
            ProductFile.kind == "paid_pdf",
        )
    )
    if not paid_file:
        raise HTTPException(status_code=404, detail="eBook PDF not found")

    try:
        data = storage.get_bytes(paid_file.object_key)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="eBook PDF asset missing") from exc

    db.add(DownloadLog(token_id=token_row.id, allowed=True))
    db.commit()
    return data, f"{product.slug}.pdf"


def resend_buyer_download_email(
    *,
    db: Session,
    settings: Settings,
    email_provider: EmailProvider,
    payload: ResendBuyerDownloadIn,
    client_ip: str,
) -> ResendBuyerDownloadOut:
    clean_email = str(payload.email).strip().lower()
    email_key = f"email:{clean_email}"
    ip_key = f"ip:{client_ip}"
    ip_limit = settings.email_resend_rate_limit_attempts * 2
    if email_resend_rate_limiter.is_limited(
        email_key,
        settings.email_resend_rate_limit_attempts,
        settings.email_resend_rate_limit_window_seconds,
    ) or email_resend_rate_limiter.is_limited(
        ip_key,
        ip_limit,
        settings.email_resend_rate_limit_window_seconds,
    ):
        raise HTTPException(
            status_code=429,
            detail="Too many resend requests. Please wait a few minutes and try again.",
        )
    email_resend_rate_limiter.record_failure(
        email_key,
        settings.email_resend_rate_limit_window_seconds,
    )
    email_resend_rate_limiter.record_failure(
        ip_key,
        settings.email_resend_rate_limit_window_seconds,
    )

    stmt = (
        select(Order, Product)
        .join(Product, Order.product_id == Product.id)
        .where(
            Order.email == clean_email,
            Order.status == "paid",
        )
    )
    if payload.product_slug:
        stmt = stmt.where(Product.slug == payload.product_slug)

    row = db.execute(stmt.order_by(Order.created_at.desc()).limit(1)).first()
    if row:
        order, product = row
        now = datetime.now(UTC)
        db.execute(
            update(DownloadToken)
            .where(
                DownloadToken.order_id == order.id,
                DownloadToken.revoked_at.is_(None),
            )
            .values(revoked_at=now)
        )
        raw_token, token_row = _issue_download_token(db, settings, order.id)
        payment = db.scalar(
            select(Payment)
            .where(Payment.order_id == order.id, Payment.status == "captured")
            .order_by(Payment.created_at.desc())
        )
        db.commit()
        deliver_order_email(
            db=db,
            settings=settings,
            provider=email_provider,
            order=order,
            product=product,
            raw_token=raw_token,
            expires_at=token_row.expires_at,
            kind="download_reissue",
            payment_id=payment.gateway_payment_id if payment else None,
        )

    return ResendBuyerDownloadOut(
        message="If a paid order matches that email, a fresh download link has been sent."
    )
