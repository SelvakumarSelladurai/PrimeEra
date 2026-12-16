from datetime import datetime
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    type_annotation_map = {datetime: DateTime(timezone=True)}
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )


class Named:
    slug: Mapped[str] = mapped_column(String(120), unique=True)
    title: Mapped[str] = mapped_column(String(200))


class Category(Named, Base):
    __tablename__ = "categories"
    description: Mapped[str] = mapped_column(Text, server_default="")
    display_order: Mapped[int] = mapped_column(Integer, server_default="0")
    is_active: Mapped[bool] = mapped_column(Boolean, server_default="true")
    __table_args__ = (
        CheckConstraint("slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'"),
        Index("ix_categories_active_order", "is_active", "display_order", "title"),
    )


class Product(Named, Base):
    __tablename__ = "products"
    category_id: Mapped[UUID] = mapped_column(ForeignKey("categories.id"), index=True)
    subtitle: Mapped[str]
    short_description: Mapped[str] = mapped_column(Text, server_default="")
    description: Mapped[str]
    author_name: Mapped[str] = mapped_column(String(160), server_default="")
    language: Mapped[str] = mapped_column(String(50))
    edition: Mapped[str] = mapped_column(
        String(80), server_default="First Digital Edition"
    )
    format: Mapped[str] = mapped_column(String(20), server_default="PDF")
    page_count: Mapped[int | None]
    cover_color: Mapped[str] = mapped_column(String(20), server_default="#101B2D")
    price_minor: Mapped[int]
    currency: Mapped[str] = mapped_column(String(3), server_default="INR")
    status: Mapped[str] = mapped_column(server_default="draft")
    featured: Mapped[bool] = mapped_column(server_default="false")
    display_order: Mapped[int] = mapped_column(Integer, server_default="0")
    inclusions: Mapped[list[str]] = mapped_column(
        JSONB, default=list, server_default=text("'[]'::jsonb")
    )
    target_audience: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONB, default=list, server_default=text("'[]'::jsonb")
    )
    learning_outcomes: Mapped[list[str]] = mapped_column(
        JSONB, default=list, server_default=text("'[]'::jsonb")
    )
    seo_title: Mapped[str | None] = mapped_column(String(200))
    seo_description: Mapped[str | None] = mapped_column(String(500))
    published_at: Mapped[datetime | None]
    __table_args__ = (
        CheckConstraint("slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'"),
        CheckConstraint("price_minor > 0 AND currency = 'INR'"),
        CheckConstraint("status in ('draft','published','archived')"),
        CheckConstraint("page_count IS NULL OR page_count > 0"),
        Index("ix_products_listing", "status", "featured", "slug"),
    )


class ProductFile(Base):
    __tablename__ = "product_files"
    product_id: Mapped[UUID] = mapped_column(ForeignKey("products.id"))
    kind: Mapped[str]
    object_key: Mapped[str] = mapped_column(unique=True)
    original_filename: Mapped[str] = mapped_column(String(255), server_default="")
    mime_type: Mapped[str] = mapped_column(
        String(120), server_default="application/octet-stream"
    )
    size_bytes: Mapped[int] = mapped_column(BigInteger, server_default="0")
    checksum_sha256: Mapped[str] = mapped_column(String(64), server_default="")
    version: Mapped[int] = mapped_column(Integer, server_default="1")
    __table_args__ = (
        UniqueConstraint("product_id", "kind"),
        CheckConstraint("kind in ('cover','preview','paid_pdf')"),
        CheckConstraint("size_bytes >= 0"),
        CheckConstraint("version >= 1"),
    )


class Chapter(Base):
    __tablename__ = "product_chapters"
    product_id: Mapped[UUID] = mapped_column(ForeignKey("products.id"))
    position: Mapped[int]
    title: Mapped[str]
    description: Mapped[str]
    outcome: Mapped[str]
    __table_args__ = (
        UniqueConstraint("product_id", "position"),
        CheckConstraint("position > 0"),
    )


class AdminUser(Base):
    __tablename__ = "admin_users"
    full_name: Mapped[str] = mapped_column(String(160))
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    is_active: Mapped[bool] = mapped_column(Boolean, server_default="true")
    last_login_at: Mapped[datetime | None]


class AdminSession(Base):
    __tablename__ = "admin_sessions"
    admin_user_id: Mapped[UUID] = mapped_column(
        ForeignKey("admin_users.id", ondelete="CASCADE"), index=True
    )
    session_token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    csrf_token_hash: Mapped[str] = mapped_column(String(64))
    expires_at: Mapped[datetime] = mapped_column(index=True)
    revoked_at: Mapped[datetime | None]
    last_activity_at: Mapped[datetime] = mapped_column(server_default=func.now())
    __table_args__ = (CheckConstraint("expires_at > created_at"),)


class AdminAuditLog(Base):
    __tablename__ = "admin_audit_logs"
    admin_user_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("admin_users.id", ondelete="SET NULL"), index=True
    )
    action: Mapped[str] = mapped_column(String(80), index=True)
    entity_type: Mapped[str] = mapped_column(String(60))
    entity_id: Mapped[str | None] = mapped_column(String(64))
    summary: Mapped[str] = mapped_column(String(500))


class Amount:
    amount_minor: Mapped[int]
    currency: Mapped[str] = mapped_column(String(3), server_default="INR")


class Order(Amount, Base):
    __tablename__ = "orders"
    product_id: Mapped[UUID] = mapped_column(ForeignKey("products.id"), index=True)
    full_name: Mapped[str] = mapped_column(String(160))
    email: Mapped[str] = mapped_column(String(320), index=True)
    gateway_order_id: Mapped[str | None] = mapped_column(unique=True)
    status: Mapped[str] = mapped_column(server_default="pending")
    __table_args__ = (
        CheckConstraint("amount_minor > 0 AND currency = 'INR'"),
        CheckConstraint("status in ('pending','paid','failed','refunded','cancelled')"),
    )


class Payment(Amount, Base):
    __tablename__ = "payments"
    order_id: Mapped[UUID] = mapped_column(ForeignKey("orders.id"), index=True)
    gateway_payment_id: Mapped[str] = mapped_column(unique=True)
    status: Mapped[str]
    __table_args__ = (
        CheckConstraint("amount_minor > 0 AND currency = 'INR'"),
        CheckConstraint(
            "status in ('created','authorized','captured','failed','refunded')"
        ),
        Index(
            "uq_captured_per_order",
            "order_id",
            unique=True,
            postgresql_where=text("status = 'captured'"),
        ),
    )


class DownloadToken(Base):
    __tablename__ = "download_tokens"
    order_id: Mapped[UUID] = mapped_column(ForeignKey("orders.id"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(index=True)
    revoked_at: Mapped[datetime | None]
    __table_args__ = (CheckConstraint("expires_at > created_at"),)


class DownloadLog(Base):
    __tablename__ = "download_logs"
    token_id: Mapped[UUID] = mapped_column(ForeignKey("download_tokens.id"), index=True)
    allowed: Mapped[bool]


class WebhookEvent(Base):
    __tablename__ = "webhook_events"
    event_id: Mapped[str] = mapped_column(unique=True)
    event_type: Mapped[str]
    processed_at: Mapped[datetime | None]


class EmailDelivery(Base):
    __tablename__ = "email_deliveries"
    order_id: Mapped[UUID] = mapped_column(ForeignKey("orders.id"), index=True)
    kind: Mapped[str]
    provider_message_id: Mapped[str | None] = mapped_column(unique=True)
    status: Mapped[str] = mapped_column(server_default="pending")
    attempts: Mapped[int] = mapped_column(server_default="0")
    next_attempt_at: Mapped[datetime | None]
    __table_args__ = (
        CheckConstraint("status in ('pending','sent','failed')"),
        CheckConstraint("attempts >= 0"),
        Index("ix_email_retry", "status", "next_attempt_at"),
    )
