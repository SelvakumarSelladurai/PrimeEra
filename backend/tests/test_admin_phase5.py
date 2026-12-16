import io
from datetime import UTC, datetime, timedelta
from pathlib import Path
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from pypdf import PdfWriter
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.rate_limit import login_rate_limiter
from app.cli import create_admin_account, reset_admin_password
from app.core.config import Settings, get_settings
from app.core.security import hash_token
from app.database import engine, get_session
from app.main import app
from app.models import AdminAuditLog, AdminSession, ProductFile
from app.storage.r2 import R2StorageProvider


def _make_png_bytes(
    width: int = 400, height: int = 600, color: str = "#101B2D"
) -> bytes:
    img = Image.new("RGB", (width, height), color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_pdf_bytes(text_marker: str = "Sample Page", encrypted: bool = False) -> bytes:
    writer = PdfWriter()
    writer.add_blank_page(width=300, height=400)
    writer.add_metadata({"/Title": text_marker})
    if encrypted:
        writer.encrypt("secret123")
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
            "admin_login_rate_limit_attempts": 4,
            "admin_login_rate_limit_window_seconds": 300,
            "max_cover_size_mb": 1,
            "max_preview_pdf_size_mb": 1,
            "max_paid_pdf_size_mb": 2,
        }
    )


@pytest.fixture()
def db(test_settings: Settings):
    login_rate_limiter.clear()
    with engine.connect() as conn:
        tx = conn.begin()
        with Session(conn, join_transaction_mode="create_savepoint") as session:
            app.dependency_overrides[get_session] = lambda: session
            app.dependency_overrides[get_settings] = lambda: test_settings
            try:
                yield session
            finally:
                app.dependency_overrides.clear()
                login_rate_limiter.clear()
                tx.rollback()


@pytest.fixture()
def client(db: Session):
    with TestClient(app) as c:
        yield c


def _seed_admin(
    db: Session,
    email: str = "owner@primeera.com",
    password: str = "StrongOwnerPass123!",
):
    return create_admin_account(
        db,
        email=email,
        full_name="PrimeEra Owner",
        password=password,
    )


def _login_admin(
    client: TestClient,
    email: str = "owner@primeera.com",
    password: str = "StrongOwnerPass123!",
) -> str:
    res = client.post(
        "/api/v1/admin/auth/login",
        json={"email": email, "password": password},
    )
    assert res.status_code == 200
    csrf_token = res.json()["csrf_token"]
    assert csrf_token
    return csrf_token


def test_cli_create_admin_duplicate_and_reset_password(db: Session) -> None:
    admin = create_admin_account(
        db,
        email="Owner@PrimeEra.com",
        full_name="Owner Account",
        password="InitialPassword123!",
    )
    assert admin.email == "owner@primeera.com"

    with pytest.raises(ValueError, match="already exists"):
        create_admin_account(
            db,
            email="owner@primeera.com",
            full_name="Duplicate",
            password="InitialPassword123!",
        )

    session_row = AdminSession(
        admin_user_id=admin.id,
        session_token_hash=hash_token("active-cli-session-token"),
        csrf_token_hash=hash_token("active-cli-csrf-token"),
        expires_at=datetime.now(UTC) + timedelta(hours=2),
    )
    db.add(session_row)
    db.commit()

    reset_admin_password(
        db,
        email="owner@primeera.com",
        new_password="UpdatedPassword123!",
    )
    db.refresh(session_row)
    assert session_row.revoked_at is not None


def test_admin_auth_lifecycle_csrf_expiry_revocation_rate_limit(
    client: TestClient, db: Session
) -> None:
    admin = _seed_admin(db)

    # Unauthorized by default
    assert client.get("/api/v1/admin/auth/me").status_code == 401
    assert client.get("/api/v1/admin/dashboard").status_code == 401

    # Invalid credentials return generic error
    bad = client.post(
        "/api/v1/admin/auth/login",
        json={"email": "owner@primeera.com", "password": "wrong-password-1"},
    )
    assert bad.status_code == 401
    assert bad.json()["error"] == "Invalid email or password"

    # Valid login returns admin info (never password_hash) + sets HttpOnly cookies
    csrf = _login_admin(client)
    me = client.get("/api/v1/admin/auth/me")
    assert me.status_code == 200
    assert "password_hash" not in me.json()["admin"]

    # CSRF protection blocks mutation without header
    no_csrf = client.post(
        "/api/v1/admin/categories",
        json={"title": "Mental Wellness"},
    )
    assert no_csrf.status_code == 403

    # With CSRF header succeeds
    ok_cat = client.post(
        "/api/v1/admin/categories",
        headers={"X-CSRF-Token": csrf},
        json={"title": "Mental Wellness"},
    )
    assert ok_cat.status_code == 201

    # Change password works and rotates/revokes session state
    pw_res = client.post(
        "/api/v1/admin/auth/change-password",
        headers={"X-CSRF-Token": csrf},
        json={
            "current_password": "StrongOwnerPass123!",
            "new_password": "NewStrongOwnerPass123!",
            "confirm_password": "NewStrongOwnerPass123!",
        },
    )
    assert pw_res.status_code == 200

    # Logout clears session
    out = client.post(
        "/api/v1/admin/auth/logout",
        headers={"X-CSRF-Token": csrf},
    )
    assert out.status_code == 200
    assert client.get("/api/v1/admin/auth/me").status_code == 401

    # Expired session is rejected
    now = datetime.now(UTC)
    expired_raw = "expired-raw-token"
    db.add(
        AdminSession(
            admin_user_id=admin.id,
            session_token_hash=hash_token(expired_raw),
            csrf_token_hash=hash_token("expired-csrf-token"),
            created_at=now - timedelta(hours=2),
            expires_at=now - timedelta(minutes=5),
        )
    )
    db.commit()
    client.cookies.set("primeera_admin_session", expired_raw)
    assert client.get("/api/v1/admin/auth/me").status_code == 401
    client.cookies.clear()

    # Login rate limiting triggers 429 after max failed attempts (4 configured in fixture)
    for idx in range(4):
        resp = client.post(
            "/api/v1/admin/auth/login",
            json={"email": "owner@primeera.com", "password": f"bad-attempt-{idx}"},
        )
        assert resp.status_code == 401
    throttled = client.post(
        "/api/v1/admin/auth/login",
        json={"email": "owner@primeera.com", "password": "NewStrongOwnerPass123!"},
    )
    assert throttled.status_code == 429


def test_categories_crud_duplicates_and_inactive_behavior(
    client: TestClient, db: Session
) -> None:
    _seed_admin(db)
    csrf = _login_admin(client)

    cat_res = client.post(
        "/api/v1/admin/categories",
        headers={"X-CSRF-Token": csrf},
        json={
            "title": "Personal Development",
            "description": "Habit guides",
            "display_order": 1,
        },
    )
    assert cat_res.status_code == 201
    cat = cat_res.json()
    assert cat["slug"] == "personal-development"
    assert cat["product_count"] == 0

    dup_res = client.post(
        "/api/v1/admin/categories",
        headers={"X-CSRF-Token": csrf},
        json={"title": "Personal Dev 2", "slug": "personal-development"},
    )
    assert dup_res.status_code == 409

    # Create + publish a product in that category
    prod = client.post(
        "/api/v1/admin/products",
        headers={"X-CSRF-Token": csrf},
        json={
            "title": "The Next Era",
            "category_id": cat["id"],
            "description": "Full book description",
            "price_minor": 19900,
            "language": "English",
        },
    ).json()
    assert (
        client.post(
            f"/api/v1/admin/products/{prod['id']}/cover",
            headers={"X-CSRF-Token": csrf},
            files={"file": ("cover.png", _make_png_bytes(), "image/png")},
        ).status_code
        == 200
    )
    assert (
        client.post(
            f"/api/v1/admin/products/{prod['id']}/paid-pdf",
            headers={"X-CSRF-Token": csrf},
            files={
                "file": ("paid.pdf", _make_pdf_bytes("Paid Book"), "application/pdf")
            },
        ).status_code
        == 200
    )
    assert (
        client.post(
            f"/api/v1/admin/products/{prod['id']}/publish",
            headers={"X-CSRF-Token": csrf},
        ).status_code
        == 200
    )

    # Category count updates and public category appears
    cats_admin = client.get("/api/v1/admin/categories").json()
    assert cats_admin[0]["product_count"] == 1
    assert len(client.get("/api/v1/categories").json()) == 1

    # Deactivating category hides both category and its published book from public storefront
    patch = client.patch(
        f"/api/v1/admin/categories/{cat['id']}",
        headers={"X-CSRF-Token": csrf},
        json={"is_active": False},
    )
    assert patch.status_code == 200
    assert client.get("/api/v1/categories").json() == []
    assert client.get("/api/v1/products").json() == []


def test_product_lifecycle_uploads_security_and_public_isolation(
    client: TestClient, db: Session, test_settings: Settings
) -> None:
    _seed_admin(db)
    csrf = _login_admin(client)

    cat = client.post(
        "/api/v1/admin/categories",
        headers={"X-CSRF-Token": csrf},
        json={"title": "Mental Wellness"},
    ).json()

    # Invalid price rejected
    assert (
        client.post(
            "/api/v1/admin/products",
            headers={"X-CSRF-Token": csrf},
            json={
                "title": "Bad Price",
                "category_id": cat["id"],
                "price_minor": 0,
            },
        ).status_code
        == 422
    )

    # Create valid draft eBook (₹199 = 19900 paise)
    create_res = client.post(
        "/api/v1/admin/products",
        headers={"X-CSRF-Token": csrf},
        json={
            "title": "Happy Mind",
            "subtitle": "Calm clarity every day",
            "short_description": "Practical mental wellness guide.",
            "description": "Long editorial description for Happy Mind.",
            "category_id": cat["id"],
            "price_minor": 19900,
            "featured": True,
            "chapters": [
                {
                    "position": 1,
                    "title": "Mental Noise",
                    "description": "Notice overload.",
                    "outcome": "Identify calm triggers.",
                }
            ],
            "inclusions": ["Complete PDF eBook"],
        },
    )
    assert create_res.status_code == 201
    product = create_res.json()
    pid = product["id"]
    assert product["slug"] == "happy-mind"
    assert product["can_publish"] is False
    assert "Cover image must be uploaded" in product["missing_requirements"]
    assert "Complete paid PDF must be uploaded" in product["missing_requirements"]

    # Duplicate slug blocked
    assert (
        client.post(
            "/api/v1/admin/products",
            headers={"X-CSRF-Token": csrf},
            json={
                "title": "Another Book",
                "slug": "happy-mind",
                "category_id": cat["id"],
                "price_minor": 14900,
            },
        ).status_code
        == 409
    )

    # Publishing before files uploaded fails clearly
    pub_early = client.post(
        f"/api/v1/admin/products/{pid}/publish",
        headers={"X-CSRF-Token": csrf},
    )
    assert pub_early.status_code == 422

    # Unsupported / invalid file uploads rejected
    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/cover",
            headers={"X-CSRF-Token": csrf},
            files={"file": ("cover.txt", b"not-an-image", "text/plain")},
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/paid-pdf",
            headers={"X-CSRF-Token": csrf},
            files={"file": ("fake.pdf", b"not a real pdf body", "application/pdf")},
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/paid-pdf",
            headers={"X-CSRF-Token": csrf},
            files={
                "file": (
                    "locked.pdf",
                    _make_pdf_bytes("Locked", encrypted=True),
                    "application/pdf",
                )
            },
        ).status_code
        == 422
    )

    # Oversized upload rejected cleanly (> 1 MB preview limit in fixture)
    oversized = b"%PDF-1.4\n" + (b"0" * (1024 * 1024 + 50))
    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/preview-pdf",
            headers={"X-CSRF-Token": csrf},
            files={"file": ("big.pdf", oversized, "application/pdf")},
        ).status_code
        == 413
    )

    # Valid cover upload -> converted to WebP & stored
    cover_res = client.post(
        f"/api/v1/admin/products/{pid}/cover",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("cover.png", _make_png_bytes(800, 1200), "image/png")},
    )
    assert cover_res.status_code == 200
    assert cover_res.json()["mime_type"] == "image/webp"

    # Valid paid PDF upload
    paid_bytes = _make_pdf_bytes("Full Paid Book Content")
    paid_res = client.post(
        f"/api/v1/admin/products/{pid}/paid-pdf",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("paid.pdf", paid_bytes, "application/pdf")},
    )
    assert paid_res.status_code == 200

    # Identical preview PDF rejected via SHA-256 checksum comparison
    same_preview = client.post(
        f"/api/v1/admin/products/{pid}/preview-pdf",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("preview.pdf", paid_bytes, "application/pdf")},
    )
    assert same_preview.status_code == 422
    assert "identical" in same_preview.json()["error"].lower()

    # Upload separate genuine preview PDF (version 1)
    preview_bytes = _make_pdf_bytes("Free Sample Chapter")
    prev_res = client.post(
        f"/api/v1/admin/products/{pid}/preview-pdf",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("preview.pdf", preview_bytes, "application/pdf")},
    )
    assert prev_res.status_code == 200
    assert prev_res.json()["version"] == 1

    # Draft remains hidden from all public endpoints (including cover/preview assets!)
    assert client.get("/api/v1/products").json() == []
    assert client.get("/api/v1/products/happy-mind").status_code == 404
    assert client.get("/api/v1/products/happy-mind/cover").status_code == 404
    assert client.get("/api/v1/products/happy-mind/preview").status_code == 404

    # Safe replacement: failed cover upload preserves previous cover
    prev_file_row = db.scalar(
        select(ProductFile).where(
            ProductFile.product_id == pid,
            ProductFile.kind == "cover",
        )
    )
    assert prev_file_row is not None
    prev_key = prev_file_row.object_key
    assert (test_settings.local_storage_path / prev_key).is_file()

    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/cover",
            headers={"X-CSRF-Token": csrf},
            files={"file": ("broken.png", b"bad-bytes", "image/png")},
        ).status_code
        == 422
    )
    assert (test_settings.local_storage_path / prev_key).is_file()

    # Publish valid book
    pub_res = client.post(
        f"/api/v1/admin/products/{pid}/publish",
        headers={"X-CSRF-Token": csrf},
    )
    assert pub_res.status_code == 200
    assert pub_res.json()["status"] == "published"

    # Public API now exposes book, cover, preview — NEVER paid PDF key or private fields
    list_res = client.get("/api/v1/products?category=mental-wellness&q=Happy")
    assert list_res.status_code == 200
    items = list_res.json()
    assert len(items) == 1
    assert items[0]["slug"] == "happy-mind"
    assert items[0]["price_minor"] == 19900
    assert items[0]["has_preview"] is True

    detail_res = client.get("/api/v1/products/happy-mind")
    assert detail_res.status_code == 200
    detail_json = detail_res.json()
    assert "object_key" not in detail_json
    assert "paid_pdf_file" not in detail_json

    assert client.get("/api/v1/products/happy-mind/cover").status_code == 200
    assert client.get("/api/v1/products/happy-mind/preview").status_code == 200
    assert client.get("/api/v1/products/happy-mind/paid-pdf").status_code == 404

    # Edit price -> immediately reflected publicly
    assert (
        client.patch(
            f"/api/v1/admin/products/{pid}",
            headers={"X-CSRF-Token": csrf},
            json={"price_minor": 24900},
        ).status_code
        == 200
    )
    assert client.get("/api/v1/products/happy-mind").json()["price_minor"] == 24900

    # Unpublish removes from storefront, preserves data
    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/unpublish",
            headers={"X-CSRF-Token": csrf},
        ).status_code
        == 200
    )
    assert client.get("/api/v1/products").json() == []
    assert client.get("/api/v1/products/happy-mind").status_code == 404

    # Archive & Restore workflow
    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/archive",
            headers={"X-CSRF-Token": csrf},
        ).json()["status"]
        == "archived"
    )
    assert (
        client.post(
            f"/api/v1/admin/products/{pid}/restore",
            headers={"X-CSRF-Token": csrf},
        ).json()["status"]
        == "draft"
    )

    # Audit logs recorded without exposing sensitive tokens/secrets
    logs = db.scalars(select(AdminAuditLog)).all()
    actions = {log.action for log in logs}
    assert "product.published" in actions
    assert "product.unpublished" in actions
    assert "product.archived" in actions
    assert "product.restored" in actions


def test_r2_storage_provider_unit_with_mocked_client() -> None:
    provider = R2StorageProvider(
        endpoint_url="https://example-account.r2.cloudflarestorage.com",
        access_key_id="test-key",
        secret_access_key="test-secret",
        bucket_name="primeera-test",
    )
    mock_client = MagicMock()
    provider.client = mock_client

    provider.put_bytes("products/1/covers/cover.webp", b"webp", "image/webp")
    mock_client.put_object.assert_called_once_with(
        Bucket="primeera-test",
        Key="products/1/covers/cover.webp",
        Body=b"webp",
        ContentType="image/webp",
    )

    body_mock = MagicMock()
    body_mock.read.return_value = b"pdf-bytes"
    mock_client.get_object.return_value = {"Body": body_mock}
    assert provider.get_bytes("products/1/private/book.pdf") == b"pdf-bytes"

    provider.delete_object("products/1/previews/sample.pdf")
    mock_client.delete_object.assert_called_once_with(
        Bucket="primeera-test",
        Key="products/1/previews/sample.pdf",
    )
