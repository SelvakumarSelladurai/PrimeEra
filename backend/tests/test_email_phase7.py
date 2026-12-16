import io
import json
from datetime import UTC, datetime, timedelta
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from pydantic import SecretStr
from pypdf import PdfWriter
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.checkout.gateway import STUB_WEBHOOK_SECRET, sign_webhook_payload
from app.checkout.service import email_resend_rate_limiter
from app.cli import create_admin_account
from app.core.config import Settings, get_settings
from app.database import engine, get_session
from app.email.provider import (
    EmailDeliveryError,
    ResendEmailProvider,
    SmtpEmailProvider,
)
from app.email.service import retry_failed_emails
from app.email.templates import render_purchase_email
from app.main import app
from app.models import AdminAuditLog, EmailDelivery


def _make_png_bytes() -> bytes:
    img = Image.new("RGB", (400, 600), "#101B2D")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_pdf_bytes(marker: str = "Phase 7 PDF") -> bytes:
    writer = PdfWriter()
    writer.add_blank_page(width=300, height=400)
    writer.add_metadata({"/Title": marker})
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


@pytest.fixture()
def test_settings(tmp_path: Path) -> Settings:
    base = get_settings()
    storage_dir = tmp_path / "private_storage"
    outbox_dir = tmp_path / "email_outbox"
    storage_dir.mkdir(parents=True, exist_ok=True)
    outbox_dir.mkdir(parents=True, exist_ok=True)
    return base.model_copy(
        update={
            "app_env": "test",
            "local_storage_path": storage_dir,
            "email_outbox_path": outbox_dir,
            "email_provider": "console",
            "resend_api_key": SecretStr(""),
            "smtp_host": "",
            "admin_cookie_secure": False,
            "payment_provider": "stub",
            "razorpay_key_id": "",
            "razorpay_key_secret": SecretStr(""),
            "razorpay_webhook_secret": SecretStr(""),
            "download_token_ttl_hours": 72,
            "download_max_attempts": 5,
            "email_max_retries": 3,
            "email_retry_base_seconds": 30,
            "email_resend_rate_limit_attempts": 3,
            "email_resend_rate_limit_window_seconds": 300,
        }
    )


@pytest.fixture()
def db(test_settings: Settings):
    email_resend_rate_limiter.clear()
    with engine.connect() as conn:
        tx = conn.begin()
        with Session(conn, join_transaction_mode="create_savepoint") as session:
            app.dependency_overrides[get_session] = lambda: session
            app.dependency_overrides[get_settings] = lambda: test_settings
            try:
                yield session
            finally:
                app.dependency_overrides.clear()
                email_resend_rate_limiter.clear()
                tx.rollback()


@pytest.fixture()
def client(db: Session):
    with TestClient(app) as c:
        yield c


def _seed_published_book(
    client: TestClient,
    db: Session,
    *,
    slug: str = "phase7-email-book",
    price_minor: int = 29900,
) -> tuple[str, dict]:
    create_admin_account(
        db,
        email="phase7-owner@primeera.com",
        full_name="PrimeEra Owner",
        password="StrongOwnerPass123!",
    )
    login = client.post(
        "/api/v1/admin/auth/login",
        json={
            "email": "phase7-owner@primeera.com",
            "password": "StrongOwnerPass123!",
        },
    )
    assert login.status_code == 200
    csrf = login.json()["csrf_token"]

    cat = client.post(
        "/api/v1/admin/categories",
        headers={"X-CSRF-Token": csrf},
        json={"title": f"Cat {slug}", "slug": f"cat-{slug}", "is_active": True},
    )
    assert cat.status_code == 201

    prod = client.post(
        "/api/v1/admin/products",
        headers={"X-CSRF-Token": csrf},
        json={
            "title": "Focused Clarity",
            "slug": slug,
            "subtitle": "Daily systems",
            "description": "Complete guide.",
            "category_id": cat.json()["id"],
            "author_name": "PrimeEra Editorial",
            "price_minor": price_minor,
            "language": "English",
        },
    )
    assert prod.status_code == 201
    pid = prod.json()["id"]

    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/cover",
            headers={"X-CSRF-Token": csrf},
            files={"file": ("cover.png", _make_png_bytes(), "image/png")},
        ).status_code
        == 200
    )
    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/paid-pdf",
            headers={"X-CSRF-Token": csrf},
            files={"file": ("paid.pdf", _make_pdf_bytes(), "application/pdf")},
        ).status_code
        == 200
    )
    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/publish",
            headers={"X-CSRF-Token": csrf},
        ).status_code
        == 200
    )
    return csrf, prod.json()


def test_email_settings_and_html_escaping() -> None:
    base = get_settings()
    assert (
        base.model_copy(
            update={
                "app_env": "development",
                "email_provider": "auto",
                "resend_api_key": SecretStr(""),
                "smtp_host": "",
            }
        ).resolved_email_provider
        == "console"
    )
    assert (
        base.model_copy(
            update={
                "app_env": "development",
                "email_provider": "auto",
                "resend_api_key": SecretStr("re_123"),
                "smtp_host": "",
            }
        ).resolved_email_provider
        == "resend"
    )
    assert (
        base.model_copy(
            update={
                "app_env": "development",
                "email_provider": "auto",
                "resend_api_key": SecretStr(""),
                "smtp_host": "smtp.example.com",
            }
        ).resolved_email_provider
        == "smtp"
    )

    with pytest.raises(ValueError, match="forbidden in production"):
        Settings.model_validate(
            {
                **base.model_dump(),
                "postgres_password": base.postgres_password.get_secret_value(),
                "r2_secret_access_key": base.r2_secret_access_key.get_secret_value(),
                "app_env": "production",
                "admin_cookie_secure": True,
                "payment_provider": "razorpay",
                "razorpay_key_id": "rzp_live_123",
                "razorpay_key_secret": "rzp_secret_123",
                "razorpay_webhook_secret": "rzp_wh_123",
                "email_provider": "console",
            }
        )

    rendered = render_purchase_email(
        kind="purchase_receipt",
        buyer_name='<script>alert("xss")</script>',
        product_title="Book & Guide",
        edition="Digital",
        format_name="PDF",
        amount_minor=29900,
        order_id="ord-1",
        payment_id="pay-1",
        download_url="http://127.0.0.1:5180/downloads/tok-123",
        expires_at=datetime.now(UTC) + timedelta(hours=72),
        max_downloads=10,
    )
    assert "<script>" not in rendered.html_body
    assert "&lt;script&gt;" in rendered.html_body
    assert "₹299" in rendered.text_body


def test_resend_and_smtp_providers_with_mocks() -> None:
    mock_resp = MagicMock()
    mock_resp.read.return_value = json.dumps({"id": "re_msg_001"}).encode("utf-8")
    mock_resp.__enter__.return_value = mock_resp

    resend = ResendEmailProvider(
        api_key="re_test_123",
        from_address="PrimeEra <noreply@primeera.in>",
    )
    with patch("app.email.provider.urllib_request.urlopen", return_value=mock_resp):
        res = resend.send_email(
            to_email="buyer@example.com",
            subject="Subject",
            html_body="<p>Hi</p>",
            text_body="Hi",
        )
    assert res.provider_message_id == "re_msg_001"

    smtp = SmtpEmailProvider(
        host="smtp.example.com",
        port=587,
        from_address="PrimeEra <noreply@primeera.in>",
        username="user",
        password="pw",
    )
    mock_smtp_instance = MagicMock()
    mock_smtp_cls = MagicMock()
    mock_smtp_cls.return_value.__enter__.return_value = mock_smtp_instance
    with patch("app.email.provider.smtplib.SMTP", mock_smtp_cls):
        smtp_res = smtp.send_email(
            to_email="buyer@example.com",
            subject="Subject",
            html_body="<p>Hi</p>",
            text_body="Hi",
        )
    assert smtp_res.provider_message_id.endswith("@primeera.local>")
    mock_smtp_instance.starttls.assert_called_once()
    mock_smtp_instance.login.assert_called_once_with("user", "pw")
    mock_smtp_instance.send_message.assert_called_once()


def test_checkout_email_delivery_admin_resend_and_buyer_resend(
    client: TestClient, db: Session, test_settings: Settings
) -> None:
    csrf, product = _seed_published_book(client, db)

    order_res = client.post(
        "/api/v1/checkout/orders",
        json={
            "product_slug": product["slug"],
            "full_name": "Asha Nair",
            "email": "asha@example.com",
        },
    )
    assert order_res.status_code == 201
    order_id = order_res.json()["order_id"]

    sim_res = client.post(
        f"/api/v1/checkout/orders/{order_id}/simulate",
        json={"outcome": "paid"},
    )
    assert sim_res.status_code == 200
    sim_body = sim_res.json()
    assert sim_body["email_delivery_status"] == "sent"
    first_token = sim_body["download_token"]

    outbox_files = list(test_settings.email_outbox_path.glob("console_*.json"))
    assert len(outbox_files) == 1
    mail_data = json.loads(outbox_files[0].read_text(encoding="utf-8"))
    assert mail_data["to"] == "asha@example.com"
    assert f"/downloads/{first_token}" in mail_data["text_body"]

    # Admin orders list includes email status
    orders_res = client.get("/api/v1/admin/orders?q=asha@example.com")
    assert orders_res.status_code == 200
    order_item = orders_res.json()["items"][0]
    assert order_item["latest_email_status"] == "sent"
    assert order_item["latest_email_attempts"] == 1

    # Admin resend email revokes old token and sends fresh link
    admin_resend = client.post(
        f"/api/v1/admin/orders/{order_id}/resend-email",
        headers={"X-CSRF-Token": csrf},
    )
    assert admin_resend.status_code == 200
    assert admin_resend.json()["status"] == "sent"
    assert client.get(f"/api/v1/downloads/{first_token}").status_code == 410

    outbox_files = sorted(test_settings.email_outbox_path.glob("console_*.json"))
    assert len(outbox_files) == 2

    audit = db.scalar(
        select(AdminAuditLog).where(
            AdminAuditLog.action == "order.email_resent",
            AdminAuditLog.entity_id == order_id,
        )
    )
    assert audit is not None

    # Buyer self-service resend is enumeration-safe and rate-limited
    unknown_resend = client.post(
        "/api/v1/checkout/resend-download",
        json={"email": "nobody@example.com"},
    )
    assert unknown_resend.status_code == 200

    known_resend = client.post(
        "/api/v1/checkout/resend-download",
        json={"email": "asha@example.com", "product_slug": product["slug"]},
    )
    assert known_resend.status_code == 200
    assert known_resend.json()["message"] == unknown_resend.json()["message"]

    outbox_files = list(test_settings.email_outbox_path.glob("console_*.json"))
    assert len(outbox_files) == 3

    # 2nd and 3rd requests for asha@example.com allowed (limit=3), 4th hits 429
    for _ in range(2):
        assert (
            client.post(
                "/api/v1/checkout/resend-download",
                json={"email": "asha@example.com"},
            ).status_code
            == 200
        )
    assert (
        client.post(
            "/api/v1/checkout/resend-download",
            json={"email": "asha@example.com"},
        ).status_code
        == 429
    )


def test_webhook_email_failure_does_not_block_capture_and_retry_recovers(
    client: TestClient, db: Session, test_settings: Settings
) -> None:
    _csrf, product = _seed_published_book(client, db, slug="phase7-retry-book")

    order_data = client.post(
        "/api/v1/checkout/orders",
        json={
            "product_slug": product["slug"],
            "full_name": "Retry Reader",
            "email": "retry@example.com",
        },
    ).json()
    order_id = order_data["order_id"]

    # Simulate email outage during webhook capture
    failing_provider = MagicMock()
    failing_provider.mode = "resend"
    failing_provider.send_email.side_effect = EmailDeliveryError("Temporary 503")

    wh_body = json.dumps(
        {
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "id": "pay_retry_001",
                        "order_id": order_data["gateway_order_id"],
                        "amount": 29900,
                        "currency": "INR",
                    }
                }
            },
        }
    ).encode("utf-8")
    wh_sig = sign_webhook_payload(secret=STUB_WEBHOOK_SECRET, raw_body=wh_body)

    with patch("app.checkout.router.get_email_provider", return_value=failing_provider):
        wh_res = client.post(
            "/api/v1/webhooks/razorpay",
            content=wh_body,
            headers={
                "X-Razorpay-Signature": wh_sig,
                "X-Razorpay-Event-Id": "evt_retry_001",
            },
        )
    assert wh_res.status_code == 200

    delivery = db.scalar(
        select(EmailDelivery).where(EmailDelivery.order_id == order_id)
    )
    assert delivery is not None
    assert delivery.status == "failed"
    assert delivery.attempts == 1
    assert delivery.next_attempt_at is not None

    # Make delivery due now and retry with working console provider
    delivery.next_attempt_at = datetime.now(UTC) - timedelta(seconds=5)
    db.commit()

    from app.email.provider import ConsoleEmailProvider

    summary = retry_failed_emails(
        db=db,
        settings=test_settings,
        provider=ConsoleEmailProvider(
            from_address=test_settings.email_from,
            outbox_path=test_settings.email_outbox_path,
        ),
    )
    assert summary == {"processed": 1, "sent": 1, "failed": 0}

    db.refresh(delivery)
    assert delivery.status == "sent"
    assert delivery.attempts == 2
    assert delivery.provider_message_id is not None
