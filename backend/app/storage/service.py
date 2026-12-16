from pathlib import PurePosixPath
from typing import Literal
from uuid import UUID, uuid4

from fastapi import HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..admin.audit import record_audit_log
from ..core.config import Settings
from ..models import Product, ProductFile
from .base import StorageProvider
from .local import LocalStorageProvider
from .r2 import R2StorageProvider
from .validation import (
    read_bounded_upload,
    validate_and_optimize_cover,
    validate_pdf_document,
)

FileKind = Literal["cover", "preview", "paid_pdf"]

KIND_FOLDER = {
    "cover": "covers",
    "preview": "previews",
    "paid_pdf": "private",
}


def get_storage_provider(settings: Settings) -> StorageProvider:
    if settings.storage_provider == "r2":
        return R2StorageProvider(
            endpoint_url=settings.resolved_r2_endpoint,
            access_key_id=settings.r2_access_key_id,
            secret_access_key=settings.r2_secret_access_key.get_secret_value(),
            bucket_name=settings.r2_bucket_name,
        )
    return LocalStorageProvider(settings.local_storage_path)


def _sanitize_filename(filename: str | None, fallback: str) -> str:
    if not filename:
        return fallback
    name = PurePosixPath(filename.replace("\\", "/")).name.strip()
    return (name or fallback)[:255]


def _max_bytes_for_kind(kind: FileKind, settings: Settings) -> int:
    mb = {
        "cover": settings.max_cover_size_mb,
        "preview": settings.max_preview_pdf_size_mb,
        "paid_pdf": settings.max_paid_pdf_size_mb,
    }[kind]
    return mb * 1024 * 1024


async def upload_product_file(
    *,
    db: Session,
    storage: StorageProvider,
    product: Product,
    kind: FileKind,
    upload: UploadFile,
    settings: Settings,
    admin_user_id: UUID,
) -> ProductFile:
    raw_bytes = await read_bounded_upload(upload, _max_bytes_for_kind(kind, settings))

    if kind == "cover":
        stored_bytes, mime_type, checksum = validate_and_optimize_cover(raw_bytes)
        extension = "webp"
    else:
        checksum, _page_count = validate_pdf_document(raw_bytes)
        stored_bytes = raw_bytes
        mime_type = "application/pdf"
        extension = "pdf"

        counterpart_kind: FileKind = "paid_pdf" if kind == "preview" else "preview"
        counterpart = db.scalar(
            select(ProductFile).where(
                ProductFile.product_id == product.id,
                ProductFile.kind == counterpart_kind,
            )
        )
        if counterpart and counterpart.checksum_sha256 == checksum:
            raise HTTPException(
                status_code=422,
                detail="Free preview PDF and paid PDF cannot be identical files",
            )

    object_key = f"products/{product.id}/{KIND_FOLDER[kind]}/{uuid4()}.{extension}"
    original_filename = _sanitize_filename(upload.filename, f"{kind}.{extension}")

    existing = db.scalar(
        select(ProductFile).where(
            ProductFile.product_id == product.id,
            ProductFile.kind == kind,
        )
    )
    old_key = existing.object_key if existing else None

    storage.put_bytes(object_key, stored_bytes, mime_type)

    try:
        if existing:
            existing.object_key = object_key
            existing.original_filename = original_filename
            existing.mime_type = mime_type
            existing.size_bytes = len(stored_bytes)
            existing.checksum_sha256 = checksum
            existing.version += 1
            file_row = existing
            action = f"product.{kind}_replaced"
        else:
            file_row = ProductFile(
                product_id=product.id,
                kind=kind,
                object_key=object_key,
                original_filename=original_filename,
                mime_type=mime_type,
                size_bytes=len(stored_bytes),
                checksum_sha256=checksum,
                version=1,
            )
            db.add(file_row)
            action = f"product.{kind}_uploaded"

        record_audit_log(
            db,
            admin_user_id=admin_user_id,
            action=action,
            entity_type="product",
            entity_id=str(product.id),
            summary=f"{kind} file v{file_row.version} saved for {product.slug}",
        )
        db.commit()
        db.refresh(file_row)
    except Exception:
        db.rollback()
        try:
            storage.delete_object(object_key)
        except Exception:
            pass
        raise

    if old_key and old_key != object_key:
        try:
            storage.delete_object(old_key)
        except Exception:
            pass

    return file_row


def delete_preview_file(
    *,
    db: Session,
    storage: StorageProvider,
    product: Product,
    admin_user_id: UUID,
) -> None:
    existing = db.scalar(
        select(ProductFile).where(
            ProductFile.product_id == product.id,
            ProductFile.kind == "preview",
        )
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Preview PDF not found")

    old_key = existing.object_key
    db.delete(existing)
    record_audit_log(
        db,
        admin_user_id=admin_user_id,
        action="product.preview_deleted",
        entity_type="product",
        entity_id=str(product.id),
        summary=f"Removed free preview PDF for {product.slug}",
    )
    db.commit()

    try:
        storage.delete_object(old_key)
    except Exception:
        pass
