from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, File, HTTPException, Query, Response, UploadFile
from sqlalchemy import select

from ..auth.dependencies import DB, AppSettings, CurrentAdmin, VerifiedAdmin
from ..email import get_email_provider
from ..models import Product, ProductFile
from ..storage.service import (
    delete_preview_file,
    get_storage_provider,
    upload_product_file,
)
from . import service
from .schemas import (
    ActivityListResponse,
    AdminOrderListResponse,
    AdminResendEmailOut,
    CategoryCreate,
    CategoryOut,
    CategoryUpdate,
    DashboardResponse,
    ProductCreate,
    ProductDetailOut,
    ProductFileMetaOut,
    ProductListResponse,
    ProductUpdate,
    ReissueDownloadOut,
    RuntimeSettingsStatusOut,
)

router = APIRouter(prefix="/api/v1/admin", tags=["Admin"])


@router.get("/dashboard")
def dashboard(db: DB, _ctx: CurrentAdmin) -> DashboardResponse:
    return service.get_dashboard(db)


@router.get("/activity")
def activity(
    db: DB,
    _ctx: CurrentAdmin,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> ActivityListResponse:
    return service.list_activity(db, limit=limit, offset=offset)


@router.get("/categories")
def list_categories(db: DB, _ctx: CurrentAdmin) -> list[CategoryOut]:
    return service.list_categories_with_counts(db)


@router.post("/categories", status_code=201)
def create_category(payload: CategoryCreate, db: DB, ctx: VerifiedAdmin) -> CategoryOut:
    return service.create_category(db, payload, ctx.user.id)


@router.patch("/categories/{category_id}")
def update_category(
    category_id: UUID, payload: CategoryUpdate, db: DB, ctx: VerifiedAdmin
) -> CategoryOut:
    return service.update_category(db, category_id, payload, ctx.user.id)


@router.get("/products")
def list_products(
    db: DB,
    _ctx: CurrentAdmin,
    q: Annotated[str | None, Query(max_length=120)] = None,
    category_id: UUID | None = None,
    status: Literal["draft", "published", "archived"] | None = None,
    featured: bool | None = None,
    sort_by: Literal["updated_at", "created_at", "title", "price_minor"] = "updated_at",
    sort_dir: Literal["asc", "desc"] = "desc",
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> ProductListResponse:
    return service.list_products(
        db,
        q=q,
        category_id=category_id,
        status=status,
        featured=featured,
        sort_by=sort_by,
        sort_dir=sort_dir,
        limit=limit,
        offset=offset,
    )


@router.post("/products", status_code=201)
def create_product(
    payload: ProductCreate, db: DB, ctx: VerifiedAdmin
) -> ProductDetailOut:
    return service.create_product(db, payload, ctx.user.id)


@router.get("/products/{product_id}")
def get_product(product_id: UUID, db: DB, _ctx: CurrentAdmin) -> ProductDetailOut:
    return service.get_product_detail(db, product_id)


@router.patch("/products/{product_id}")
def update_product(
    product_id: UUID, payload: ProductUpdate, db: DB, ctx: VerifiedAdmin
) -> ProductDetailOut:
    return service.update_product(db, product_id, payload, ctx.user.id)


@router.post("/products/{product_id}/publish")
def publish_product(product_id: UUID, db: DB, ctx: VerifiedAdmin) -> ProductDetailOut:
    return service.publish_product(db, product_id, ctx.user.id)


@router.post("/products/{product_id}/unpublish")
def unpublish_product(product_id: UUID, db: DB, ctx: VerifiedAdmin) -> ProductDetailOut:
    return service.unpublish_product(db, product_id, ctx.user.id)


@router.post("/products/{product_id}/archive")
def archive_product(product_id: UUID, db: DB, ctx: VerifiedAdmin) -> ProductDetailOut:
    return service.archive_product(db, product_id, ctx.user.id)


@router.post("/products/{product_id}/restore")
def restore_product(product_id: UUID, db: DB, ctx: VerifiedAdmin) -> ProductDetailOut:
    return service.restore_product(db, product_id, ctx.user.id)


@router.post("/products/{product_id}/cover")
async def upload_cover(
    product_id: UUID,
    file: Annotated[UploadFile, File()],
    db: DB,
    settings: AppSettings,
    ctx: VerifiedAdmin,
) -> ProductFileMetaOut:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    storage = get_storage_provider(settings)
    row = await upload_product_file(
        db=db,
        storage=storage,
        product=product,
        kind="cover",
        upload=file,
        settings=settings,
        admin_user_id=ctx.user.id,
    )
    return ProductFileMetaOut.model_validate(row, from_attributes=True)


@router.post("/products/{product_id}/paid-pdf")
async def upload_paid_pdf(
    product_id: UUID,
    file: Annotated[UploadFile, File()],
    db: DB,
    settings: AppSettings,
    ctx: VerifiedAdmin,
) -> ProductFileMetaOut:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    storage = get_storage_provider(settings)
    row = await upload_product_file(
        db=db,
        storage=storage,
        product=product,
        kind="paid_pdf",
        upload=file,
        settings=settings,
        admin_user_id=ctx.user.id,
    )
    return ProductFileMetaOut.model_validate(row, from_attributes=True)


@router.post("/products/{product_id}/preview-pdf")
async def upload_preview_pdf(
    product_id: UUID,
    file: Annotated[UploadFile, File()],
    db: DB,
    settings: AppSettings,
    ctx: VerifiedAdmin,
) -> ProductFileMetaOut:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    storage = get_storage_provider(settings)
    row = await upload_product_file(
        db=db,
        storage=storage,
        product=product,
        kind="preview",
        upload=file,
        settings=settings,
        admin_user_id=ctx.user.id,
    )
    return ProductFileMetaOut.model_validate(row, from_attributes=True)


@router.delete("/products/{product_id}/preview-pdf", status_code=204)
def remove_preview_pdf(
    product_id: UUID,
    db: DB,
    settings: AppSettings,
    ctx: VerifiedAdmin,
) -> Response:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    storage = get_storage_provider(settings)
    delete_preview_file(
        db=db, storage=storage, product=product, admin_user_id=ctx.user.id
    )
    return Response(status_code=204)


@router.get("/products/{product_id}/cover")
def get_admin_cover(
    product_id: UUID,
    db: DB,
    settings: AppSettings,
    _ctx: CurrentAdmin,
) -> Response:
    file_row = db.scalar(
        select(ProductFile).where(
            ProductFile.product_id == product_id, ProductFile.kind == "cover"
        )
    )
    if not file_row:
        raise HTTPException(status_code=404, detail="Cover image not found")
    storage = get_storage_provider(settings)
    try:
        data = storage.get_bytes(file_row.object_key)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="Cover asset missing") from exc
    return Response(
        content=data,
        media_type=file_row.mime_type,
        headers={"Cache-Control": "no-store"},
    )


@router.get("/products/{product_id}/preview-pdf")
def get_admin_preview_pdf(
    product_id: UUID,
    db: DB,
    settings: AppSettings,
    _ctx: CurrentAdmin,
) -> Response:
    file_row = db.scalar(
        select(ProductFile).where(
            ProductFile.product_id == product_id, ProductFile.kind == "preview"
        )
    )
    if not file_row:
        raise HTTPException(status_code=404, detail="Preview PDF not found")
    storage = get_storage_provider(settings)
    try:
        data = storage.get_bytes(file_row.object_key)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="Preview PDF missing") from exc
    return Response(
        content=data,
        media_type="application/pdf",
        headers={
            "Content-Disposition": 'inline; filename="preview.pdf"',
            "Cache-Control": "no-store",
        },
    )


@router.get("/orders")
def list_orders(
    db: DB,
    _ctx: CurrentAdmin,
    q: Annotated[str | None, Query(max_length=120)] = None,
    status: Literal["pending", "paid", "failed", "refunded", "cancelled"] | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> AdminOrderListResponse:
    return service.list_orders(db, q=q, status=status, limit=limit, offset=offset)


@router.post("/orders/{order_id}/reissue-download")
def reissue_order_download(
    order_id: UUID,
    db: DB,
    settings: AppSettings,
    ctx: VerifiedAdmin,
) -> ReissueDownloadOut:
    return service.reissue_order_download(
        db,
        settings=settings,
        order_id=order_id,
        admin_user_id=ctx.user.id,
    )


@router.post("/orders/{order_id}/resend-email")
def resend_order_email(
    order_id: UUID,
    db: DB,
    settings: AppSettings,
    ctx: VerifiedAdmin,
) -> AdminResendEmailOut:
    email_provider = get_email_provider(settings)
    return service.resend_order_email(
        db,
        settings=settings,
        email_provider=email_provider,
        order_id=order_id,
        admin_user_id=ctx.user.id,
    )


@router.get("/settings/status")
def runtime_settings_status(
    settings: AppSettings,
    _ctx: CurrentAdmin,
) -> RuntimeSettingsStatusOut:
    return service.get_runtime_settings_status(settings)
