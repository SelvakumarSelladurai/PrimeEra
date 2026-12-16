from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Path, Request, Response
from sqlalchemy.orm import Session

from ..core.config import Settings, get_settings
from ..database import get_session
from ..email import get_email_provider
from ..storage.service import get_storage_provider
from . import service
from .gateway import get_payment_gateway
from .schemas import (
    CreateOrderIn,
    CreateOrderOut,
    DownloadInfoOut,
    OrderConfirmationOut,
    ResendBuyerDownloadIn,
    ResendBuyerDownloadOut,
    SimulatePaymentIn,
    VerifyPaymentIn,
    WebhookAckOut,
)

router = APIRouter(prefix="/api/v1", tags=["Checkout & Downloads"])
DB = Annotated[Session, Depends(get_session)]
AppSettings = Annotated[Settings, Depends(get_settings)]


@router.post("/checkout/orders", status_code=201)
def create_order(
    payload: CreateOrderIn,
    db: DB,
    settings: AppSettings,
) -> CreateOrderOut:
    gateway = get_payment_gateway(settings)
    storage = get_storage_provider(settings)
    return service.create_checkout_order(
        db=db,
        settings=settings,
        gateway=gateway,
        storage=storage,
        payload=payload,
    )


@router.post("/checkout/verify")
def verify_payment(
    payload: VerifyPaymentIn,
    db: DB,
    settings: AppSettings,
) -> OrderConfirmationOut:
    gateway = get_payment_gateway(settings)
    email_provider = get_email_provider(settings)
    return service.verify_checkout_payment(
        db=db,
        settings=settings,
        gateway=gateway,
        email_provider=email_provider,
        payload=payload,
    )


@router.post("/checkout/orders/{order_id}/simulate")
def simulate_payment(
    order_id: UUID,
    payload: SimulatePaymentIn,
    db: DB,
    settings: AppSettings,
) -> OrderConfirmationOut:
    gateway = get_payment_gateway(settings)
    email_provider = get_email_provider(settings)
    return service.simulate_stub_payment(
        db=db,
        settings=settings,
        gateway=gateway,
        email_provider=email_provider,
        order_id=order_id,
        outcome=payload.outcome,
    )


@router.post("/checkout/resend-download")
def resend_download(
    request: Request,
    payload: ResendBuyerDownloadIn,
    db: DB,
    settings: AppSettings,
) -> ResendBuyerDownloadOut:
    email_provider = get_email_provider(settings)
    client_ip = request.client.host if request.client else "unknown"
    return service.resend_buyer_download_email(
        db=db,
        settings=settings,
        email_provider=email_provider,
        payload=payload,
        client_ip=client_ip,
    )


@router.post("/webhooks/razorpay")
async def razorpay_webhook(
    request: Request,
    db: DB,
    settings: AppSettings,
    x_razorpay_signature: Annotated[str | None, Header()] = None,
    x_razorpay_event_id: Annotated[str | None, Header()] = None,
) -> WebhookAckOut:
    raw_body = await request.body()
    gateway = get_payment_gateway(settings)
    email_provider = get_email_provider(settings)
    return service.process_razorpay_webhook(
        db=db,
        settings=settings,
        gateway=gateway,
        email_provider=email_provider,
        raw_body=raw_body,
        signature=x_razorpay_signature or "",
        header_event_id=x_razorpay_event_id,
    )


@router.get("/downloads/{token}")
def get_download_metadata(
    token: Annotated[str, Path(min_length=16, max_length=128)],
    db: DB,
    settings: AppSettings,
) -> DownloadInfoOut:
    return service.get_download_info(
        db=db,
        settings=settings,
        raw_token=token,
    )


@router.get("/downloads/{token}/file")
def download_paid_pdf(
    token: Annotated[str, Path(min_length=16, max_length=128)],
    db: DB,
    settings: AppSettings,
) -> Response:
    storage = get_storage_provider(settings)
    data, filename = service.serve_download_file(
        db=db,
        settings=settings,
        storage=storage,
        raw_token=token,
    )
    return Response(
        content=data,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )
