from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from ..core.security import SLUG_REGEX


def _validate_optional_slug(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip().lower()
    if not cleaned:
        return None
    if not SLUG_REGEX.match(cleaned):
        raise ValueError("Slug must use lowercase letters, numbers, and single hyphens")
    return cleaned


class TargetAudienceItemIn(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    description: str = Field(min_length=1, max_length=500)
    icon: str | None = Field(default="compass", max_length=40)


class ChapterIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=2000)
    outcome: str = Field(min_length=1, max_length=500)


class ChapterOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    position: int
    title: str
    description: str
    outcome: str


class ProductFileMetaOut(BaseModel):
    kind: Literal["cover", "preview", "paid_pdf"]
    original_filename: str
    mime_type: str
    size_bytes: int
    version: int
    updated_at: datetime


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    slug: str
    description: str
    display_order: int
    is_active: bool
    product_count: int = 0
    created_at: datetime
    updated_at: datetime


class CategoryCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    slug: str | None = Field(default=None, max_length=120)
    description: str = Field(default="", max_length=1000)
    display_order: int = Field(default=0, ge=0, le=10000)
    is_active: bool = True

    @field_validator("slug")
    @classmethod
    def check_slug(cls, value: str | None) -> str | None:
        return _validate_optional_slug(value)


class CategoryUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    slug: str | None = Field(default=None, max_length=120)
    description: str | None = Field(default=None, max_length=1000)
    display_order: int | None = Field(default=None, ge=0, le=10000)
    is_active: bool | None = None

    @field_validator("slug")
    @classmethod
    def check_slug(cls, value: str | None) -> str | None:
        return _validate_optional_slug(value)


class ProductCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    slug: str | None = Field(default=None, max_length=120)
    subtitle: str = Field(default="", max_length=400)
    short_description: str = Field(default="", max_length=600)
    description: str = Field(default="", max_length=10000)
    category_id: UUID
    author_name: str = Field(default="", max_length=160)
    language: str = Field(default="English", min_length=1, max_length=50)
    edition: str = Field(default="First Digital Edition", max_length=80)
    format: Literal["PDF"] = "PDF"
    page_count: int | None = Field(default=None, gt=0, le=20000)
    cover_color: str = Field(default="#101B2D", pattern=r"^#[0-9a-fA-F]{6}$")
    price_minor: int = Field(gt=0, le=100_000_000)
    currency: Literal["INR"] = "INR"
    featured: bool = False
    display_order: int = Field(default=0, ge=0, le=10000)
    inclusions: list[str] = Field(default_factory=list, max_length=30)
    target_audience: list[TargetAudienceItemIn] = Field(
        default_factory=list, max_length=20
    )
    learning_outcomes: list[str] = Field(default_factory=list, max_length=30)
    seo_title: str | None = Field(default=None, max_length=200)
    seo_description: str | None = Field(default=None, max_length=500)
    chapters: list[ChapterIn] = Field(default_factory=list, max_length=100)

    @field_validator("slug")
    @classmethod
    def check_slug(cls, value: str | None) -> str | None:
        return _validate_optional_slug(value)


class ProductUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    slug: str | None = Field(default=None, max_length=120)
    subtitle: str | None = Field(default=None, max_length=400)
    short_description: str | None = Field(default=None, max_length=600)
    description: str | None = Field(default=None, max_length=10000)
    category_id: UUID | None = None
    author_name: str | None = Field(default=None, max_length=160)
    language: str | None = Field(default=None, min_length=1, max_length=50)
    edition: str | None = Field(default=None, max_length=80)
    format: Literal["PDF"] | None = None
    page_count: int | None = Field(default=None, gt=0, le=20000)
    cover_color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    price_minor: int | None = Field(default=None, gt=0, le=100_000_000)
    currency: Literal["INR"] | None = None
    featured: bool | None = None
    display_order: int | None = Field(default=None, ge=0, le=10000)
    inclusions: list[str] | None = Field(default=None, max_length=30)
    target_audience: list[TargetAudienceItemIn] | None = Field(
        default=None, max_length=20
    )
    learning_outcomes: list[str] | None = Field(default=None, max_length=30)
    seo_title: str | None = Field(default=None, max_length=200)
    seo_description: str | None = Field(default=None, max_length=500)
    chapters: list[ChapterIn] | None = Field(default=None, max_length=100)

    @field_validator("slug")
    @classmethod
    def check_slug(cls, value: str | None) -> str | None:
        return _validate_optional_slug(value)


class ProductSummaryOut(BaseModel):
    id: UUID
    title: str
    slug: str
    subtitle: str
    category_id: UUID
    category_title: str
    category_slug: str
    category_is_active: bool
    price_minor: int
    currency: str
    status: str
    featured: bool
    cover_color: str
    cover_url: str | None
    has_cover: bool
    has_paid_pdf: bool
    has_preview_pdf: bool
    chapter_count: int
    published_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ProductListResponse(BaseModel):
    items: list[ProductSummaryOut]
    total: int
    limit: int
    offset: int


class ProductDetailOut(ProductSummaryOut):
    short_description: str
    description: str
    author_name: str
    language: str
    edition: str
    format: str
    page_count: int | None
    display_order: int
    inclusions: list[str]
    target_audience: list[TargetAudienceItemIn]
    learning_outcomes: list[str]
    seo_title: str | None
    seo_description: str | None
    preview_pdf_url: str | None
    cover_file: ProductFileMetaOut | None
    paid_pdf_file: ProductFileMetaOut | None
    preview_pdf_file: ProductFileMetaOut | None
    chapters: list[ChapterOut]
    missing_requirements: list[str]
    can_publish: bool


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    admin_user_id: UUID | None
    admin_email: str | None = None
    action: str
    entity_type: str
    entity_id: str | None
    summary: str
    created_at: datetime


class ActivityListResponse(BaseModel):
    items: list[AuditLogOut]
    total: int
    limit: int
    offset: int


class DashboardSummaryOut(BaseModel):
    total_books: int
    published_books: int
    draft_books: int
    archived_books: int
    featured_books: int
    total_categories: int
    paid_orders_count: int = 0
    paid_revenue_minor: int = 0


class DashboardResponse(BaseModel):
    summary: DashboardSummaryOut
    recently_updated: list[ProductSummaryOut]
    recently_published: list[ProductSummaryOut]
    recent_activity: list[AuditLogOut]


class AdminOrderOut(BaseModel):
    id: UUID
    product_id: UUID
    product_title: str
    product_slug: str
    full_name: str
    email: str
    amount_minor: int
    currency: str
    status: str
    gateway_order_id: str | None
    gateway_payment_id: str | None
    downloads_used: int
    active_token_expires_at: datetime | None
    latest_email_status: str | None = None
    latest_email_attempts: int = 0
    latest_email_updated_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class AdminOrderListResponse(BaseModel):
    items: list[AdminOrderOut]
    total: int
    limit: int
    offset: int


class ReissueDownloadOut(BaseModel):
    order_id: UUID
    download_token: str
    download_page_url: str
    download_file_url: str
    expires_at: datetime
    max_downloads: int


class AdminResendEmailOut(BaseModel):
    order_id: UUID
    delivery_id: UUID
    status: Literal["pending", "sent", "failed"]
    attempts: int
    provider_message_id: str | None
    expires_at: datetime


class RuntimeSettingsStatusOut(BaseModel):
    app_env: str
    payment_provider: Literal["razorpay", "stub"]
    razorpay_key_id_masked: str | None
    razorpay_webhook_configured: bool
    webhook_path: str
    email_provider: Literal["resend", "smtp", "console"]
    email_from: str
    storage_provider: Literal["local", "r2"]
    download_token_ttl_hours: int
    download_max_attempts: int
    serve_frontend: bool
