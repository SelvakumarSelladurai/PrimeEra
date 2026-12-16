from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Response
from pydantic import BaseModel, PositiveInt
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from .core.config import Settings, get_settings
from .database import get_session
from .models import Category, Chapter, Product, ProductFile
from .storage.service import get_storage_provider

router = APIRouter(prefix="/api/v1", tags=["Catalog"])
DB = Annotated[Session, Depends(get_session)]
AppSettings = Annotated[Settings, Depends(get_settings)]
SLUG = r"^[a-z0-9]+(-[a-z0-9]+)*$"


class AudienceItemOut(BaseModel):
    title: str
    description: str
    icon: str | None = "compass"


class Summary(BaseModel):
    slug: str
    title: str
    subtitle: str
    short_description: str
    category: str
    category_title: str
    author_name: str
    price_minor: PositiveInt
    currency: Literal["INR"]
    language: str
    edition: str
    format: str
    page_count: int | None
    cover_color: str
    featured: bool
    cover_url: str | None = None
    has_preview: bool = False


class ChapterOut(BaseModel):
    position: PositiveInt
    title: str
    description: str
    outcome: str


class Detail(Summary):
    description: str
    preview_pdf_url: str | None = None
    inclusions: list[str]
    target_audience: list[AudienceItemOut]
    learning_outcomes: list[str]
    seo_title: str | None
    seo_description: str | None
    published_at: datetime | None
    chapters: list[ChapterOut]


class PublicCategoryOut(BaseModel):
    slug: str
    title: str
    description: str
    published_book_count: int


published_base = (
    select(
        Product.id,
        Product.slug,
        Product.title,
        Product.subtitle,
        Product.short_description,
        Category.slug.label("category"),
        Category.title.label("category_title"),
        Product.author_name,
        Product.price_minor,
        Product.currency,
        Product.language,
        Product.edition,
        Product.format,
        Product.page_count,
        Product.cover_color,
        Product.featured,
    )
    .join(Category, Product.category_id == Category.id)
    .where(Product.status == "published", Category.is_active.is_(True))
)


def _public_file_meta(
    db: Session, product_ids: list[UUID]
) -> dict[UUID, dict[str, int]]:
    if not product_ids:
        return {}
    rows = db.execute(
        select(ProductFile.product_id, ProductFile.kind, ProductFile.version).where(
            ProductFile.product_id.in_(product_ids),
            ProductFile.kind.in_(("cover", "preview")),
        )
    ).all()
    meta: dict[UUID, dict[str, int]] = {}
    for pid, kind, version in rows:
        meta.setdefault(pid, {})[kind] = version
    return meta


@router.get("/products")
def list_books(
    db: DB,
    category: Annotated[str | None, Query(pattern=SLUG, max_length=120)] = None,
    q: Annotated[str | None, Query(max_length=100)] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 24,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[Summary]:
    """Browse published titles. Prices are in paise. Private files are never exposed."""
    stmt = published_base
    if category:
        stmt = stmt.where(Category.slug == category)
    if q and q.strip():
        term = q.strip()
        stmt = stmt.where(
            or_(
                Product.title.icontains(term, autoescape=True),
                Product.subtitle.icontains(term, autoescape=True),
                Product.short_description.icontains(term, autoescape=True),
                Category.title.icontains(term, autoescape=True),
            )
        )
    rows = (
        db.execute(
            stmt.order_by(
                Product.featured.desc(),
                Product.display_order.asc(),
                Product.slug.asc(),
            )
            .limit(limit)
            .offset(offset)
        )
        .mappings()
        .all()
    )
    file_meta = _public_file_meta(db, [row["id"] for row in rows])
    items: list[Summary] = []
    for row in rows:
        meta = file_meta.get(row["id"], {})
        cover_ver = meta.get("cover")
        items.append(
            Summary(
                slug=row["slug"],
                title=row["title"],
                subtitle=row["subtitle"],
                short_description=row["short_description"],
                category=row["category"],
                category_title=row["category_title"],
                author_name=row["author_name"],
                price_minor=row["price_minor"],
                currency=row["currency"],
                language=row["language"],
                edition=row["edition"],
                format=row["format"],
                page_count=row["page_count"],
                cover_color=row["cover_color"],
                featured=row["featured"],
                cover_url=(
                    f"/api/v1/products/{row['slug']}/cover?v={cover_ver}"
                    if cover_ver
                    else None
                ),
                has_preview="preview" in meta,
            )
        )
    return items


@router.get("/products/{slug}")
def get_book(
    db: DB, slug: Annotated[str, Path(pattern=SLUG, max_length=120)]
) -> Detail:
    """Return a published book detail without storage keys or paid content."""
    book = (
        db.execute(
            published_base.add_columns(
                Product.description,
                Product.inclusions,
                Product.target_audience,
                Product.learning_outcomes,
                Product.seo_title,
                Product.seo_description,
                Product.published_at,
            ).where(Product.slug == slug)
        )
        .mappings()
        .one_or_none()
    )
    if not book:
        raise HTTPException(404)

    chapters = db.scalars(
        select(Chapter)
        .where(Chapter.product_id == book["id"])
        .order_by(Chapter.position)
    ).all()
    meta = _public_file_meta(db, [book["id"]]).get(book["id"], {})
    cover_ver = meta.get("cover")
    preview_ver = meta.get("preview")

    return Detail(
        slug=book["slug"],
        title=book["title"],
        subtitle=book["subtitle"],
        short_description=book["short_description"],
        category=book["category"],
        category_title=book["category_title"],
        author_name=book["author_name"],
        price_minor=book["price_minor"],
        currency=book["currency"],
        language=book["language"],
        edition=book["edition"],
        format=book["format"],
        page_count=book["page_count"],
        cover_color=book["cover_color"],
        featured=book["featured"],
        cover_url=(
            f"/api/v1/products/{book['slug']}/cover?v={cover_ver}"
            if cover_ver
            else None
        ),
        has_preview="preview" in meta,
        preview_pdf_url=(
            f"/api/v1/products/{book['slug']}/preview?v={preview_ver}"
            if preview_ver
            else None
        ),
        description=book["description"],
        inclusions=list(book["inclusions"] or []),
        target_audience=[
            AudienceItemOut.model_validate(item)
            for item in (book["target_audience"] or [])
        ],
        learning_outcomes=list(book["learning_outcomes"] or []),
        seo_title=book["seo_title"],
        seo_description=book["seo_description"],
        published_at=book["published_at"],
        chapters=[ChapterOut.model_validate(c, from_attributes=True) for c in chapters],
    )


@router.get("/products/{slug}/cover")
def get_public_cover(
    db: DB,
    settings: AppSettings,
    slug: Annotated[str, Path(pattern=SLUG, max_length=120)],
) -> Response:
    file_row = db.scalar(
        select(ProductFile)
        .join(Product, ProductFile.product_id == Product.id)
        .join(Category, Product.category_id == Category.id)
        .where(
            Product.slug == slug,
            Product.status == "published",
            Category.is_active.is_(True),
            ProductFile.kind == "cover",
        )
    )
    if not file_row:
        raise HTTPException(status_code=404, detail="Cover not found")
    storage = get_storage_provider(settings)
    try:
        data = storage.get_bytes(file_row.object_key)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="Cover asset missing") from exc
    return Response(
        content=data,
        media_type=file_row.mime_type,
        headers={"Cache-Control": "public, max-age=300"},
    )


@router.get("/products/{slug}/preview")
def get_public_preview(
    db: DB,
    settings: AppSettings,
    slug: Annotated[str, Path(pattern=SLUG, max_length=120)],
) -> Response:
    file_row = db.scalar(
        select(ProductFile)
        .join(Product, ProductFile.product_id == Product.id)
        .join(Category, Product.category_id == Category.id)
        .where(
            Product.slug == slug,
            Product.status == "published",
            Category.is_active.is_(True),
            ProductFile.kind == "preview",
        )
    )
    if not file_row:
        raise HTTPException(status_code=404, detail="Preview PDF not found")
    storage = get_storage_provider(settings)
    try:
        data = storage.get_bytes(file_row.object_key)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="Preview asset missing") from exc
    return Response(
        content=data,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="{slug}-preview.pdf"',
            "Cache-Control": "public, max-age=300",
        },
    )


@router.get("/categories")
def list_public_categories(db: DB) -> list[PublicCategoryOut]:
    rows = db.execute(
        select(
            Category.slug,
            Category.title,
            Category.description,
            func.count(Product.id).label("published_book_count"),
        )
        .outerjoin(
            Product,
            (Product.category_id == Category.id) & (Product.status == "published"),
        )
        .where(Category.is_active.is_(True))
        .group_by(Category.id)
        .order_by(Category.display_order.asc(), Category.title.asc())
    ).all()
    return [
        PublicCategoryOut(
            slug=slug,
            title=title,
            description=description,
            published_book_count=int(count),
        )
        for slug, title, description, count in rows
    ]
