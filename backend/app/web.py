import mimetypes
import re
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import FileResponse, HTMLResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from .core.config import Settings, get_settings
from .database import get_session
from .models import Category, Product

mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("application/manifest+json", ".webmanifest")

router = APIRouter(include_in_schema=False)
DB = Annotated[Session, Depends(get_session)]
AppSettings = Annotated[Settings, Depends(get_settings)]

EXACT_SPA_PATHS = frozenset(
    {
        "",
        "books",
        "resend-download",
        "privacy",
        "terms",
        "refund-policy",
        "admin",
        "admin/login",
        "admin/products",
        "admin/products/new",
        "admin/categories",
        "admin/orders",
        "admin/settings",
    }
)
BOOK_ROUTE_RE = re.compile(r"^books/([a-z0-9]+(-[a-z0-9]+)*)$")
CATEGORY_ROUTE_RE = re.compile(r"^category/([a-z0-9]+(-[a-z0-9]+)*)$")
ADMIN_PRODUCT_ROUTE_RE = re.compile(
    r"^admin/products/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/(edit|preview)$"
)
DOWNLOAD_ROUTE_RE = re.compile(r"^downloads/[A-Za-z0-9_-]{16,128}$")


def _resolve_static_asset(dist_root: Path, rel_path: str) -> Path | None:
    if (
        not rel_path
        or rel_path == "index.html"
        or "\\" in rel_path
        or "\x00" in rel_path
        or ".." in rel_path.split("/")
    ):
        return None
    root = dist_root.resolve()
    candidate = (root / rel_path).resolve()
    if not candidate.is_relative_to(root) or not candidate.is_file():
        return None
    return candidate


def _is_known_spa_route(db: Session, rel_path: str) -> bool:
    if rel_path in EXACT_SPA_PATHS:
        return True
    if ADMIN_PRODUCT_ROUTE_RE.match(rel_path) or DOWNLOAD_ROUTE_RE.match(rel_path):
        return True

    book_match = BOOK_ROUTE_RE.match(rel_path)
    if book_match:
        slug = book_match.group(1)
        exists = db.scalar(
            select(Product.id)
            .join(Category, Product.category_id == Category.id)
            .where(
                Product.slug == slug,
                Product.status == "published",
                Category.is_active.is_(True),
            )
            .limit(1)
        )
        return exists is not None

    category_match = CATEGORY_ROUTE_RE.match(rel_path)
    if category_match:
        slug = category_match.group(1)
        exists = db.scalar(
            select(Category.id)
            .where(Category.slug == slug, Category.is_active.is_(True))
            .limit(1)
        )
        return exists is not None

    return False


def _render_spa_html(index_path: Path, *, status_code: int) -> HTMLResponse:
    html_text = index_path.read_text(encoding="utf-8")
    headers = {
        "Cache-Control": "no-store" if status_code == 404 else "no-cache",
    }
    if status_code == 404:
        headers["X-Robots-Tag"] = "noindex, nofollow"
    return HTMLResponse(content=html_text, status_code=status_code, headers=headers)


@router.get("/")
@router.get("/{full_path:path}")
def serve_frontend_spa(
    db: DB,
    settings: AppSettings,
    full_path: str = "",
) -> Response:
    if not settings.serve_frontend:
        raise HTTPException(status_code=404, detail="Not found")

    cleaned = full_path.strip("/")
    if cleaned == "api" or cleaned.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not found")

    dist_root = settings.frontend_dist_dir
    index_path = dist_root / "index.html"
    if not index_path.is_file():
        raise HTTPException(status_code=503, detail="Frontend bundle unavailable")

    asset = _resolve_static_asset(dist_root, cleaned)
    if asset is not None:
        media_type, _ = mimetypes.guess_type(str(asset))
        cache_control = (
            "public, max-age=31536000, immutable"
            if cleaned.startswith("assets/")
            else "public, max-age=3600"
        )
        return FileResponse(
            path=asset,
            media_type=media_type or "application/octet-stream",
            headers={"Cache-Control": cache_control},
        )

    is_known = _is_known_spa_route(db, cleaned)
    return _render_spa_html(index_path, status_code=200 if is_known else 404)
