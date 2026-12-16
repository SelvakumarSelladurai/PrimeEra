from datetime import UTC, datetime, timedelta
from typing import Literal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.config import Settings
from ..core.security import generate_token, hash_token
from ..models import DownloadToken, EmailDelivery, Order, Payment, Product
from .provider import EmailDeliveryError, EmailProvider
from .templates import render_purchase_email

EmailKind = Literal["purchase_receipt", "download_reissue"]


def _build_download_url(settings: Settings, raw_token: str) -> str:
    base = settings.public_base_url.rstrip("/")
    return f"{base}/downloads/{raw_token}"


def deliver_order_email(
    *,
    db: Session,
    settings: Settings,
    provider: EmailProvider,
    order: Order,
    product: Product,
    raw_token: str,
    expires_at: datetime,
    kind: EmailKind,
    payment_id: str | None = None,
) -> EmailDelivery:
    now = datetime.now(UTC)
    delivery = EmailDelivery(
        order_id=order.id,
        kind=kind,
        status="pending",
        attempts=1,
        next_attempt_at=None,
    )
    db.add(delivery)
    db.flush()

    rendered = render_purchase_email(
        kind=kind,
        buyer_name=order.full_name,
        product_title=product.title,
        edition=product.edition,
        format_name=product.format,
        amount_minor=order.amount_minor,
        order_id=str(order.id),
        payment_id=payment_id,
        download_url=_build_download_url(settings, raw_token),
        expires_at=expires_at,
        max_downloads=settings.download_max_attempts,
    )

    try:
        result = provider.send_email(
            to_email=order.email,
            subject=rendered.subject,
            html_body=rendered.html_body,
            text_body=rendered.text_body,
        )
        delivery.status = "sent"
        delivery.provider_message_id = result.provider_message_id
        delivery.next_attempt_at = None
    except EmailDeliveryError:
        delivery.status = "failed"
        if delivery.attempts < settings.email_max_retries:
            delivery.next_attempt_at = now + timedelta(
                seconds=settings.email_retry_base_seconds
            )
        else:
            delivery.next_attempt_at = None

    db.commit()
    db.refresh(delivery)
    return delivery


def retry_failed_emails(
    *,
    db: Session,
    settings: Settings,
    provider: EmailProvider,
    limit: int = 50,
) -> dict[str, int]:
    now = datetime.now(UTC)
    rows = db.execute(
        select(EmailDelivery, Order, Product)
        .join(Order, EmailDelivery.order_id == Order.id)
        .join(Product, Order.product_id == Product.id)
        .where(
            EmailDelivery.status.in_(("pending", "failed")),
            EmailDelivery.attempts < settings.email_max_retries,
            (EmailDelivery.next_attempt_at.is_(None))
            | (EmailDelivery.next_attempt_at <= now),
            Order.status == "paid",
        )
        .order_by(EmailDelivery.created_at.asc())
        .limit(limit)
        .with_for_update(of=EmailDelivery, skip_locked=True)
    ).all()

    sent_count = 0
    failed_count = 0

    for delivery, order, product in rows:
        raw_token = generate_token()
        expires_at = now + timedelta(hours=settings.download_token_ttl_hours)
        db.add(
            DownloadToken(
                order_id=order.id,
                token_hash=hash_token(raw_token),
                expires_at=expires_at,
            )
        )
        db.flush()

        payment = db.scalar(
            select(Payment)
            .where(Payment.order_id == order.id, Payment.status == "captured")
            .order_by(Payment.created_at.desc())
        )
        kind: EmailKind = (
            "download_reissue"
            if delivery.kind == "download_reissue"
            else "purchase_receipt"
        )
        rendered = render_purchase_email(
            kind=kind,
            buyer_name=order.full_name,
            product_title=product.title,
            edition=product.edition,
            format_name=product.format,
            amount_minor=order.amount_minor,
            order_id=str(order.id),
            payment_id=payment.gateway_payment_id if payment else None,
            download_url=_build_download_url(settings, raw_token),
            expires_at=expires_at,
            max_downloads=settings.download_max_attempts,
        )

        delivery.attempts += 1
        try:
            result = provider.send_email(
                to_email=order.email,
                subject=rendered.subject,
                html_body=rendered.html_body,
                text_body=rendered.text_body,
            )
            delivery.status = "sent"
            delivery.provider_message_id = result.provider_message_id
            delivery.next_attempt_at = None
            sent_count += 1
        except EmailDeliveryError:
            delivery.status = "failed"
            if delivery.attempts < settings.email_max_retries:
                backoff_seconds = settings.email_retry_base_seconds * (
                    2 ** max(0, delivery.attempts - 1)
                )
                delivery.next_attempt_at = now + timedelta(seconds=backoff_seconds)
            else:
                delivery.next_attempt_at = None
            failed_count += 1

    db.commit()
    return {
        "processed": len(rows),
        "sent": sent_count,
        "failed": failed_count,
    }


def latest_email_map_for_orders(
    db: Session, order_ids: list[UUID]
) -> dict[UUID, EmailDelivery]:
    if not order_ids:
        return {}
    rows = db.scalars(
        select(EmailDelivery)
        .where(EmailDelivery.order_id.in_(order_ids))
        .order_by(EmailDelivery.created_at.desc())
    ).all()
    latest: dict[UUID, EmailDelivery] = {}
    for item in rows:
        if item.order_id not in latest:
            latest[item.order_id] = item
    return latest
