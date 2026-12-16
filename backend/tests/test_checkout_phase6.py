import io
import json
from datetime import UTC, datetime, timedelta
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from pydantic import SecretStr
from pypdf import PdfWriter
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.checkout.gateway import (
    STUB_WEBHOOK_SECRET,
    GatewayOrder,
    sign_checkout_payload,
    sign_webhook_payload,
)
from app.cli import create_admin_account
from app.core.config import Settings, get_settings
from app.core.security import hash_token
from app.database import engine, get_session
from app.main import app
from app.models import AdminAuditLog, DownloadLog, DownloadToken, Order, Payment


def _make_png_bytes() -> bytes:
    img = Image.new("RGB", (400, 600), "#101B2D")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_pdf_bytes(marker: str = "Paid eBook Content") -> bytes:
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
    storage_dir.mkdir(parents=True, exist_ok=True)
    return base.model_copy(
        update={
            "app_env": "test",
            "local_storage_path": storage_dir,
            "admin_cookie_secure": False,
            "payment_provider": "stub",
            "razorpay_key_id": "",
            "razorpay_key_secret": SecretStr(""),
            "razorpay_webhook_secret": SecretStr(""),
            "download_token_ttl_hours": 72,
            "download_max_attempts": 2,
        }
    )


@pytest.fixture()
def db(test_settings: Settings):
    with engine.connect() as conn:
        tx = conn.begin()
        with Session(conn, join_transaction_mode="create_savepoint") as session:
            app.dependency_overrides[get_session] = lambda: session
            app.dependency_overrides[get_settings] = lambda: test_settings
            try:
                yield session
            finally:
                app.dependency_overrides.clear()
                tx.rollback()


@pytest.fixture()
def client(db: Session):
    with TestClient(app) as c:
        yield c


def _seed_published_book(
    client: TestClient,
    db: Session,
    *,
    slug: str = "phase6-test-book",
    price_minor: int = 24900,
    publish: bool = True,
) -> tuple[str, dict, bytes]:
    create_admin_account(
        db,
        email="phase6-owner@primeera.com",
        full_name="PrimeEra Owner",
        password="StrongOwnerPass123!",
    )
    login = client.post(
        "/api/v1/admin/auth/login",
        json={
            "email": "phase6-owner@primeera.com",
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
            "title": "The Next Era Edition",
            "slug": slug,
            "subtitle": "Practical Clarity",
            "description": "Complete digital edition for personal clarity.",
            "category_id": cat.json()["id"],
            "author_name": "A. Author",
            "price_minor": price_minor,
            "language": "English",
        },
    )
    assert prod.status_code == 201
    product_data = prod.json()
    pid = product_data["id"]

    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/cover",
            headers={"X-CSRF-Token": csrf},
            files={"file": ("cover.png", _make_png_bytes(), "image/png")},
        ).status_code
        == 200
    )
    paid_bytes = _make_pdf_bytes("Paid eBook Full PDF")
    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/paid-pdf",
            headers={"X-CSRF-Token": csrf},
            files={"file": ("paid.pdf", paid_bytes, "application/pdf")},
        ).status_code
        == 200
    )

    if publish:
        pub = client.post(
            f"/api/v1/admin/products/{pid}/publish",
            headers={"X-CSRF-Token": csrf},
        )
        assert pub.status_code == 200

    return csrf, product_data, paid_bytes


def test_settings_payment_security_rules() -> None:
    base = get_settings()
    assert (
        base.model_copy(
            update={
                "app_env": "development",
                "payment_provider": "auto",
                "razorpay_key_id": "",
                "razorpay_key_secret": SecretStr(""),
            }
        ).resolved_payment_provider
        == "stub"
    )
    assert (
        base.model_copy(
            update={
                "app_env": "development",
                "payment_provider": "auto",
                "razorpay_key_id": "rzp_test_123",
                "razorpay_key_secret": SecretStr("secret_123"),
            }
        ).resolved_payment_provider
        == "razorpay"
    )

    with pytest.raises(ValueError, match="forbidden in production"):
        Settings.model_validate(
            {
                **base.model_dump(),
                "postgres_password": base.postgres_password.get_secret_value(),
                "r2_secret_access_key": base.r2_secret_access_key.get_secret_value(),
                "app_env": "production",
                "admin_cookie_secure": True,
                "payment_provider": "stub",
            }
        )

    with pytest.raises(ValueError, match="RAZORPAY_KEY_ID"):
        Settings.model_validate(
            {
                **base.model_dump(),
                "postgres_password": base.postgres_password.get_secret_value(),
                "r2_secret_access_key": base.r2_secret_access_key.get_secret_value(),
                "app_env": "development",
                "payment_provider": "razorpay",
                "razorpay_key_id": "",
                "razorpay_key_secret": "",
            }
        )


def test_stub_checkout_download_limits_and_admin_reissue(
    client: TestClient, db: Session
) -> None:
    csrf, product, paid_bytes = _seed_published_book(client, db)

    # Draft/unknown books cannot be ordered
    missing_res = client.post(
        "/api/v1/checkout/orders",
        json={
            "product_slug": "non-existent-book",
            "full_name": "Reader One",
            "email": "reader@example.com",
        },
    )
    assert missing_res.status_code == 404

    # Create order uses authoritative DB price
    order_res = client.post(
        "/api/v1/checkout/orders",
        json={
            "product_slug": product["slug"],
            "full_name": "  Reader One  ",
            "email": "Reader@Example.com",
        },
    )
    assert order_res.status_code == 201
    order_body = order_res.json()
    assert order_body["amount_minor"] == 24900
    assert order_body["currency"] == "INR"
    assert order_body["mode"] == "stub"
    assert order_body["buyer_email"] == "reader@example.com"
    assert order_body["gateway_order_id"].startswith("order_stub_")

    order_id = order_body["order_id"]

    # Simulate payment success
    sim_res = client.post(
        f"/api/v1/checkout/orders/{order_id}/simulate",
        json={"outcome": "paid"},
    )
    assert sim_res.status_code == 200
    sim_body = sim_res.json()
    assert sim_body["status"] == "paid"
    raw_token = sim_body["download_token"]
    assert raw_token
    assert sim_body["download_page_url"] == f"/downloads/{raw_token}"

    # Token is hashed in DB
    token_row = db.scalar(
        select(DownloadToken).where(DownloadToken.token_hash == hash_token(raw_token))
    )
    assert token_row is not None

    # Metadata check
    meta_res = client.get(f"/api/v1/downloads/{raw_token}")
    assert meta_res.status_code == 200
    assert meta_res.json()["remaining_downloads"] == 2
    assert meta_res.json()["product_title"] == "The Next Era Edition"

    # Download #1 and #2 succeed; #3 hits max_attempts=2
    dl1 = client.get(f"/api/v1/downloads/{raw_token}/file")
    assert dl1.status_code == 200
    assert dl1.content == paid_bytes
    assert dl1.headers["cache-control"] == "no-store"
    assert dl1.headers["x-content-type-options"] == "nosniff"
    assert f"{product['slug']}.pdf" in dl1.headers["content-disposition"]

    dl2 = client.get(f"/api/v1/downloads/{raw_token}/file")
    assert dl2.status_code == 200

    dl3 = client.get(f"/api/v1/downloads/{raw_token}/file")
    assert dl3.status_code == 429

    # Check DownloadLog recorded 2 allowed + 1 denied
    logs = db.scalars(
        select(DownloadLog).where(DownloadLog.token_id == token_row.id)
    ).all()
    assert len(logs) == 3
    assert sum(1 for item in logs if item.allowed) == 2

    # Admin dashboard & orders list reflect paid order
    dash = client.get("/api/v1/admin/dashboard")
    assert dash.status_code == 200
    assert dash.json()["summary"]["paid_orders_count"] >= 1
    assert dash.json()["summary"]["paid_revenue_minor"] >= 24900

    orders_res = client.get("/api/v1/admin/orders?q=reader@example.com&status=paid")
    assert orders_res.status_code == 200
    items = orders_res.json()["items"]
    assert len(items) == 1
    assert items[0]["id"] == order_id
    assert items[0]["downloads_used"] == 2

    # Admin reissues download link -> revokes old token and issues fresh one
    reissue_res = client.post(
        f"/api/v1/admin/orders/{order_id}/reissue-download",
        headers={"X-CSRF-Token": csrf},
    )
    assert reissue_res.status_code == 200
    fresh_token = reissue_res.json()["download_token"]
    assert fresh_token != raw_token

    assert client.get(f"/api/v1/downloads/{raw_token}").status_code == 410
    assert client.get(f"/api/v1/downloads/{fresh_token}/file").status_code == 200

    audit = db.scalar(
        select(AdminAuditLog).where(
            AdminAuditLog.action == "order.download_reissued",
            AdminAuditLog.entity_id == order_id,
        )
    )
    assert audit is not None


def test_razorpay_signature_verification_and_webhook_idempotency(
    client: TestClient, db: Session, test_settings: Settings
) -> None:
    rzp_settings = test_settings.model_copy(
        update={
            "payment_provider": "razorpay",
            "razorpay_key_id": "rzp_test_key_id",
            "razorpay_key_secret": SecretStr("rzp_test_secret_123456"),
            "razorpay_webhook_secret": SecretStr("rzp_wh_secret_123456"),
        }
    )
    app.dependency_overrides[get_settings] = lambda: rzp_settings

    _csrf, product, _paid_bytes = _seed_published_book(
        client, db, slug="phase6-rzp-book", price_minor=39900
    )

    with patch(
        "app.checkout.gateway.RazorpayGateway.create_order",
        return_value=GatewayOrder(
            gateway_order_id="order_RzpLiveMock001",
            amount_minor=39900,
            currency="INR",
            receipt="ord_mock",
        ),
    ):
        order_res = client.post(
            "/api/v1/checkout/orders",
            json={
                "product_slug": product["slug"],
                "full_name": "Rohan Kumar",
                "email": "rohan@example.com",
            },
        )
    assert order_res.status_code == 201
    order_data = order_res.json()
    assert order_data["mode"] == "razorpay"
    assert order_data["key_id"] == "rzp_test_key_id"
    order_id = order_data["order_id"]

    # Simulation must be blocked in razorpay mode
    assert (
        client.post(
            f"/api/v1/checkout/orders/{order_id}/simulate",
            json={"outcome": "paid"},
        ).status_code
        == 403
    )

    # Invalid signature fails
    bad_verify = client.post(
        "/api/v1/checkout/verify",
        json={
            "order_id": order_id,
            "gateway_order_id": "order_RzpLiveMock001",
            "gateway_payment_id": "pay_Rzp001",
            "gateway_signature": "deadbeef" * 8,
        },
    )
    assert bad_verify.status_code == 400

    # Valid signature captures order and issues token
    valid_sig = sign_checkout_payload(
        secret="rzp_test_secret_123456",
        gateway_order_id="order_RzpLiveMock001",
        gateway_payment_id="pay_Rzp001",
    )
    ok_verify = client.post(
        "/api/v1/checkout/verify",
        json={
            "order_id": order_id,
            "gateway_order_id": "order_RzpLiveMock001",
            "gateway_payment_id": "pay_Rzp001",
            "gateway_signature": valid_sig,
        },
    )
    assert ok_verify.status_code == 200
    ok_body = ok_verify.json()
    assert ok_body["status"] == "paid"
    first_token = ok_body["download_token"]
    assert first_token

    # Webhook duplicate capture is idempotent and invalid signature is rejected
    webhook_payload = json.dumps(
        {
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "id": "pay_Rzp001",
                        "order_id": "order_RzpLiveMock001",
                        "amount": 39900,
                        "currency": "INR",
                    }
                }
            },
        }
    ).encode("utf-8")
    assert (
        client.post(
            "/api/v1/webhooks/razorpay",
            content=webhook_payload,
            headers={"X-Razorpay-Signature": "invalid"},
        ).status_code
        == 400
    )

    wh_sig = sign_webhook_payload(
        secret="rzp_wh_secret_123456",
        raw_body=webhook_payload,
    )
    wh1 = client.post(
        "/api/v1/webhooks/razorpay",
        content=webhook_payload,
        headers={
            "X-Razorpay-Signature": wh_sig,
            "X-Razorpay-Event-Id": "evt_capture_001",
        },
    )
    assert wh1.status_code == 200
    assert wh1.json()["status"] == "processed"

    wh2 = client.post(
        "/api/v1/webhooks/razorpay",
        content=webhook_payload,
        headers={
            "X-Razorpay-Signature": wh_sig,
            "X-Razorpay-Event-Id": "evt_capture_001",
        },
    )
    assert wh2.status_code == 200
    assert wh2.json()["status"] == "already_processed"

    # Refund webhook marks order refunded and revokes active download token
    refund_payload = json.dumps(
        {
            "event": "refund.processed",
            "payload": {
                "payment": {
                    "entity": {
                        "id": "pay_Rzp001",
                        "order_id": "order_RzpLiveMock001",
                    }
                }
            },
        }
    ).encode("utf-8")
    refund_sig = sign_webhook_payload(
        secret="rzp_wh_secret_123456",
        raw_body=refund_payload,
    )
    refund_res = client.post(
        "/api/v1/webhooks/razorpay",
        content=refund_payload,
        headers={
            "X-Razorpay-Signature": refund_sig,
            "X-Razorpay-Event-Id": "evt_refund_001",
        },
    )
    assert refund_res.status_code == 200
    assert client.get(f"/api/v1/downloads/{first_token}").status_code == 410

    refreshed_order = db.get(Order, order_id)
    assert refreshed_order is not None
    assert refreshed_order.status == "refunded"
    refreshed_pay = db.scalar(select(Payment).where(Payment.order_id == order_id))
    assert refreshed_pay is not None
    assert refreshed_pay.status == "refunded"


def test_stub_failed_payment_and_expired_token(client: TestClient, db: Session) -> None:
    _csrf, product, _paid_bytes = _seed_published_book(
        client, db, slug="phase6-fail-book", price_minor=15000
    )

    order_res = client.post(
        "/api/v1/checkout/orders",
        json={
            "product_slug": product["slug"],
            "full_name": "Failed Buyer",
            "email": "fail@example.com",
        },
    )
    assert order_res.status_code == 201
    order_id = order_res.json()["order_id"]

    fail_res = client.post(
        f"/api/v1/checkout/orders/{order_id}/simulate",
        json={"outcome": "failed"},
    )
    assert fail_res.status_code == 200
    assert fail_res.json()["status"] == "failed"
    assert fail_res.json()["download_token"] is None

    # Webhook payment.captured on another pending order via stub webhook secret
    order2 = client.post(
        "/api/v1/checkout/orders",
        json={
            "product_slug": product["slug"],
            "full_name": "Webhook Buyer",
            "email": "webhook@example.com",
        },
    ).json()
    wh_body = json.dumps(
        {
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "id": "pay_wh_stub_001",
                        "order_id": order2["gateway_order_id"],
                        "amount": 15000,
                        "currency": "INR",
                    }
                }
            },
        }
    ).encode("utf-8")
    wh_sig = sign_webhook_payload(secret=STUB_WEBHOOK_SECRET, raw_body=wh_body)
    wh_res = client.post(
        "/api/v1/webhooks/razorpay",
        content=wh_body,
        headers={"X-Razorpay-Signature": wh_sig, "X-Razorpay-Event-Id": "evt_stub_1"},
    )
    assert wh_res.status_code == 200

    # Expire the token directly and confirm 410
    tok = db.scalar(
        select(DownloadToken).where(DownloadToken.order_id == order2["order_id"])
    )
    assert tok is not None
    raw_expired = "expired-check-token-value-12345"
    tok.token_hash = hash_token(raw_expired)
    tok.created_at = datetime.now(UTC) - timedelta(days=5)
    tok.expires_at = datetime.now(UTC) - timedelta(hours=1)
    db.commit()

    assert client.get(f"/api/v1/downloads/{raw_expired}").status_code == 410
