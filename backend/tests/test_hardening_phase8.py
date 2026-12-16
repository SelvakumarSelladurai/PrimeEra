import io
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from pydantic import SecretStr
from pypdf import PdfWriter
from sqlalchemy.orm import Session

from app.cli import create_admin_account
from app.core.config import Settings, get_settings
from app.database import engine, get_session
from app.main import app


def _make_png_bytes() -> bytes:
    img = Image.new("RGB", (400, 600), "#101B2D")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_pdf_bytes() -> bytes:
    writer = PdfWriter()
    writer.add_blank_page(width=300, height=400)
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


@pytest.fixture()
def dist_dir(tmp_path: Path) -> Path:
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True, exist_ok=True)
    (dist / "index.html").write_text(
        "<!doctype html><html><body><div id='root'></div></body></html>",
        encoding="utf-8",
    )
    (dist / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")
    (dist / "assets" / "app.js").write_text("console.log('ok');", encoding="utf-8")
    return dist


@pytest.fixture()
def prod_web_settings(tmp_path: Path, dist_dir: Path) -> Settings:
    base = get_settings()
    storage_dir = tmp_path / "private_storage"
    storage_dir.mkdir(parents=True, exist_ok=True)
    return base.model_copy(
        update={
            "app_env": "test",
            "local_storage_path": storage_dir,
            "serve_frontend": True,
            "frontend_dist_dir": dist_dir,
            "enable_hsts": True,
            "admin_cookie_secure": False,
            "payment_provider": "stub",
            "email_provider": "console",
        }
    )


@pytest.fixture()
def db(prod_web_settings: Settings):
    with engine.connect() as conn:
        tx = conn.begin()
        with Session(conn, join_transaction_mode="create_savepoint") as session:
            app.dependency_overrides[get_session] = lambda: session
            app.dependency_overrides[get_settings] = lambda: prod_web_settings
            try:
                yield session
            finally:
                app.dependency_overrides.clear()
                tx.rollback()


@pytest.fixture()
def client(db: Session):
    with TestClient(app) as c:
        yield c


def test_production_settings_requires_frontend_bundle_when_enabled(
    tmp_path: Path,
) -> None:
    base = get_settings()
    missing_dist = tmp_path / "missing_dist"
    with pytest.raises(ValueError, match="FRONTEND_DIST_DIR"):
        Settings.model_validate(
            {
                **base.model_dump(),
                "postgres_password": base.postgres_password.get_secret_value(),
                "r2_secret_access_key": base.r2_secret_access_key.get_secret_value(),
                "app_env": "production",
                "admin_cookie_secure": True,
                "payment_provider": "razorpay",
                "razorpay_key_id": "rzp_live_123",
                "razorpay_key_secret": SecretStr("rzp_sec_123").get_secret_value(),
                "razorpay_webhook_secret": SecretStr("rzp_wh_123").get_secret_value(),
                "email_provider": "resend",
                "resend_api_key": SecretStr("re_live_123").get_secret_value(),
                "serve_frontend": True,
                "frontend_dist_dir": missing_dist,
            }
        )


def test_server_level_http_404_security_headers_and_catalog_routes(
    client: TestClient, db: Session
) -> None:
    create_admin_account(
        db,
        email="phase8-owner@primeera.com",
        full_name="PrimeEra Owner",
        password="StrongOwnerPass123!",
    )
    login = client.post(
        "/api/v1/admin/auth/login",
        json={
            "email": "phase8-owner@primeera.com",
            "password": "StrongOwnerPass123!",
        },
    )
    assert login.status_code == 200
    csrf = login.json()["csrf_token"]

    cat = client.post(
        "/api/v1/admin/categories",
        headers={"X-CSRF-Token": csrf},
        json={"title": "Wellness", "slug": "phase8-wellness", "is_active": True},
    ).json()

    prod = client.post(
        "/api/v1/admin/products",
        headers={"X-CSRF-Token": csrf},
        json={
            "title": "Calm Days",
            "slug": "phase8-calm-days",
            "description": "Calm handbook",
            "category_id": cat["id"],
            "price_minor": 19900,
            "language": "English",
        },
    ).json()
    pid = prod["id"]

    client.post(
        f"/api/v1/admin/products/{pid}/cover",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("cover.png", _make_png_bytes(), "image/png")},
    )
    client.post(
        f"/api/v1/admin/products/{pid}/paid-pdf",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("paid.pdf", _make_pdf_bytes(), "application/pdf")},
    )

    # Draft book route returns real HTTP 404 before publishing
    draft_res = client.get("/books/phase8-calm-days")
    assert draft_res.status_code == 404
    assert draft_res.headers["x-robots-tag"] == "noindex, nofollow"
    assert (
        "Content-Security-Policy" in draft_res.headers
        or "content-security-policy" in draft_res.headers
    )

    # Publish book -> /books/<slug> and /category/<slug> return HTTP 200
    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/publish",
            headers={"X-CSRF-Token": csrf},
        ).status_code
        == 200
    )

    pub_res = client.get("/books/phase8-calm-days")
    assert pub_res.status_code == 200
    assert pub_res.headers["x-frame-options"] == "DENY"
    assert pub_res.headers["x-content-type-options"] == "nosniff"
    assert pub_res.headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert "max-age=31536000" in pub_res.headers["strict-transport-security"]
    assert "https://checkout.razorpay.com" in pub_res.headers["content-security-policy"]

    assert client.get("/category/phase8-wellness").status_code == 200
    assert client.get("/privacy").status_code == 200
    assert client.get("/terms").status_code == 200
    assert client.get("/refund-policy").status_code == 200
    assert client.get("/resend-download").status_code == 200
    assert client.get("/downloads/valid-token-value-123456").status_code == 200

    admin_res = client.get("/admin/orders")
    assert admin_res.status_code == 200
    assert admin_res.headers["x-robots-tag"] == "noindex, nofollow"
    assert admin_res.headers["cache-control"] == "no-store"

    # Unknown routes and unknown API routes return real HTTP 404
    missing_res = client.get("/missing")
    assert missing_res.status_code == 404
    assert missing_res.headers["x-robots-tag"] == "noindex, nofollow"
    assert "<div id='root'>" in missing_res.text

    missing_cat = client.get("/category/unknown-cat-slug")
    assert missing_cat.status_code == 404

    api_missing = client.get("/api/v1/does-not-exist")
    assert api_missing.status_code == 404
    assert api_missing.json()["error"] == "Not found"

    # Static assets served with expected caching; traversal blocked
    asset_res = client.get("/assets/app.js")
    assert asset_res.status_code == 200
    assert "immutable" in asset_res.headers["cache-control"]
    assert client.get("/robots.txt").status_code == 200
    assert client.get("/assets/../index.html").status_code == 404

    # Runtime settings status exposes masked gateway/delivery summary without secrets
    status_res = client.get("/api/v1/admin/settings/status")
    assert status_res.status_code == 200
    status_body = status_res.json()
    assert status_body["payment_provider"] == "stub"
    assert status_body["email_provider"] == "console"
    assert status_body["storage_provider"] == "local"
    assert status_body["webhook_path"] == "/api/v1/webhooks/razorpay"
    assert "razorpay_key_secret" not in status_body
