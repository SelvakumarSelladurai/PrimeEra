from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

from ..catalog import SLUG


class CreateOrderIn(BaseModel):
    product_slug: str = Field(pattern=SLUG, max_length=120)
    full_name: str = Field(min_length=2, max_length=160)
    email: EmailStr


class OrderProductOut(BaseModel):
    slug: str
    title: str
    subtitle: str
    author_name: str
    format: str
    edition: str
    price_minor: int
    currency: Literal["INR"]
    cover_url: str | None = None


class CreateOrderOut(BaseModel):
    order_id: UUID
    gateway_order_id: str
    amount_minor: int
    currency: Literal["INR"]
    mode: Literal["razorpay", "stub"]
    key_id: str | None = None
    buyer_name: str
    buyer_email: str
    product: OrderProductOut


class VerifyPaymentIn(BaseModel):
    order_id: UUID
    gateway_order_id: str = Field(min_length=3, max_length=120)
    gateway_payment_id: str = Field(min_length=3, max_length=120)
    gateway_signature: str = Field(min_length=8, max_length=256)


class SimulatePaymentIn(BaseModel):
    outcome: Literal["paid", "failed"] = "paid"


class OrderConfirmationOut(BaseModel):
    order_id: UUID
    status: Literal["pending", "paid", "failed", "refunded", "cancelled"]
    amount_minor: int
    currency: Literal["INR"]
    buyer_name: str
    buyer_email: str
    gateway_order_id: str | None = None
    gateway_payment_id: str | None = None
    product: OrderProductOut
    download_token: str | None = None
    download_page_url: str | None = None
    download_file_url: str | None = None
    download_expires_at: datetime | None = None
    max_downloads: int | None = None
    email_delivery_status: Literal["pending", "sent", "failed"] | None = None


class ResendBuyerDownloadIn(BaseModel):
    email: EmailStr
    product_slug: str | None = Field(default=None, pattern=SLUG, max_length=120)


class ResendBuyerDownloadOut(BaseModel):
    message: str


class DownloadInfoOut(BaseModel):
    order_id: UUID
    product_slug: str
    product_title: str
    product_subtitle: str
    author_name: str
    edition: str
    format: str
    buyer_name: str
    buyer_email: str
    expires_at: datetime
    downloads_used: int
    max_downloads: int
    remaining_downloads: int
    download_file_url: str


class WebhookAckOut(BaseModel):
    status: Literal["processed", "already_processed", "ignored"]
