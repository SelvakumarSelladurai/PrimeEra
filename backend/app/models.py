from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
    func,
    text,
)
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
    __table_args__ = (CheckConstraint("slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'"),)


class Product(Named, Base):
    __tablename__ = "products"
    category_id: Mapped[UUID] = mapped_column(ForeignKey("categories.id"), index=True)
    subtitle: Mapped[str]
    description: Mapped[str]
    language: Mapped[str] = mapped_column(String(50))
    price_minor: Mapped[int]
    currency: Mapped[str] = mapped_column(String(3), server_default="INR")
    status: Mapped[str] = mapped_column(server_default="draft")
    featured: Mapped[bool] = mapped_column(server_default="false")
    __table_args__ = (
        CheckConstraint("slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'"),
        CheckConstraint("price_minor > 0 AND currency = 'INR'"),
        CheckConstraint("status in ('draft','published','archived')"),
        Index("ix_products_listing", "status", "featured", "slug"),
    )


class ProductFile(Base):
    __tablename__ = "product_files"
    product_id: Mapped[UUID] = mapped_column(ForeignKey("products.id"))
    kind: Mapped[str]
    object_key: Mapped[str] = mapped_column(unique=True)
    __table_args__ = (
        UniqueConstraint("product_id", "kind"),
        CheckConstraint("kind in ('cover','preview','paid_pdf')"),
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
