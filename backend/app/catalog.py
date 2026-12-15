from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Query
from pydantic import BaseModel, PositiveInt
from sqlalchemy import select
from sqlalchemy.orm import Session

from .database import get_session
from .models import Category, Chapter, Product

router = APIRouter(prefix="/api/v1/products", tags=["Catalog"])
DB = Annotated[Session, Depends(get_session)]
SLUG = r"^[a-z0-9]+(-[a-z0-9]+)*$"


class Summary(BaseModel):
    slug: str
    title: str
    subtitle: str
    category: str
    category_title: str
    price_minor: PositiveInt
    currency: Literal["INR"]
    language: str
    featured: bool


class ChapterOut(BaseModel):
    position: PositiveInt
    title: str
    description: str
    outcome: str


class Detail(Summary):
    description: str
    chapters: list[ChapterOut]


published = (
    select(
        Product.slug,
        Product.title,
        Product.subtitle,
        Category.slug.label("category"),
        Category.title.label("category_title"),
        Product.price_minor,
        Product.currency,
        Product.language,
        Product.featured,
    )
    .join(Category)
    .where(Product.status == "published")
)


@router.get("")
def list_books(
    db: DB,
    category: Annotated[str | None, Query(pattern=SLUG, max_length=120)] = None,
    q: Annotated[str | None, Query(max_length=100)] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 24,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[Summary]:
    """Browse published titles. Prices are in paise."""
    stmt = published
    if category:
        stmt = stmt.where(Category.slug == category)
    if q and q.strip():
        stmt = stmt.where(Product.title.icontains(q.strip(), autoescape=True))
    rows = db.execute(
        stmt.order_by(Product.featured.desc(), Product.slug).limit(limit).offset(offset)
    )
    return [Summary.model_validate(row) for row in rows.mappings()]


@router.get("/{slug}")
def get_book(
    db: DB, slug: Annotated[str, Path(pattern=SLUG, max_length=120)]
) -> Detail:
    """Return a public chapter outline without storage keys or paid content."""
    book = (
        db.execute(
            published.add_columns(Product.id, Product.description).where(
                Product.slug == slug
            )
        )
        .mappings()
        .one_or_none()
    )
    if not book:
        raise HTTPException(404)
    chapters = db.scalars(
        select(Chapter).where(Chapter.product_id == book.id).order_by(Chapter.position)
    )
    return Detail(
        **book,
        chapters=[ChapterOut.model_validate(c, from_attributes=True) for c in chapters],
    )
