from datetime import UTC, datetime, timedelta
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import asc, desc, func, or_, select, update
from sqlalchemy.orm import Session

from ..core.config import Settings
from ..core.security import SLUG_REGEX, generate_token, hash_token, slugify_text
from ..email import deliver_order_email
from ..email.provider import EmailProvider
from ..email.service import latest_email_map_for_orders
from ..models import (
    AdminAuditLog,
    AdminUser,
    Category,
    Chapter,
    DownloadLog,
    DownloadToken,
    Order,
    Payment,
    Product,
    ProductFile,
)
from .audit import record_audit_log
from .schemas import (
    ActivityListResponse,
    AdminOrderListResponse,
    AdminOrderOut,
    AdminResendEmailOut,
    AuditLogOut,
    CategoryCreate,
    CategoryOut,
    CategoryUpdate,
    ChapterIn,
    ChapterOut,
    DashboardResponse,
    DashboardSummaryOut,
    ProductCreate,
    ProductDetailOut,
    ProductFileMetaOut,
    ProductListResponse,
    ProductSummaryOut,
    ProductUpdate,
    ReissueDownloadOut,
    RuntimeSettingsStatusOut,
    TargetAudienceItemIn,
)


def _resolve_slug(raw_slug: str | None, fallback_title: str) -> str:
    candidate = raw_slug.strip().lower() if raw_slug else slugify_text(fallback_title)
    if not candidate or not SLUG_REGEX.match(candidate):
        raise HTTPException(
            status_code=422,
            detail="Could not derive a valid URL slug; please enter lowercase letters, numbers, and hyphens",
        )
    return candidate


def _file_map_for_products(
    db: Session, product_ids: list[UUID]
) -> dict[UUID, dict[str, ProductFile]]:
    if not product_ids:
        return {}
    rows = db.scalars(
        select(ProductFile).where(ProductFile.product_id.in_(product_ids))
    ).all()
    grouped: dict[UUID, dict[str, ProductFile]] = {}
    for row in rows:
        grouped.setdefault(row.product_id, {})[row.kind] = row
    return grouped


def _chapter_counts_for_products(
    db: Session, product_ids: list[UUID]
) -> dict[UUID, int]:
    if not product_ids:
        return {}
    rows = db.execute(
        select(Chapter.product_id, func.count(Chapter.id))
        .where(Chapter.product_id.in_(product_ids))
        .group_by(Chapter.product_id)
    ).all()
    return {pid: int(count) for pid, count in rows}


def _evaluate_publishing_readiness(
    product: Product, category: Category, files: dict[str, ProductFile]
) -> list[str]:
    missing: list[str] = []
    if not product.title.strip():
        missing.append("Title is required")
    if not SLUG_REGEX.match(product.slug):
        missing.append("Valid URL slug is required")
    if not category.is_active:
        missing.append("Selected category must be active")
    if not product.description.strip():
        missing.append("Full description is required")
    if product.price_minor <= 0:
        missing.append("Positive selling price is required")
    if not product.language.strip():
        missing.append("Language is required")
    if "cover" not in files:
        missing.append("Cover image must be uploaded")
    if "paid_pdf" not in files:
        missing.append("Complete paid PDF must be uploaded")
    return missing


def _build_product_summary(
    product: Product,
    category: Category,
    files: dict[str, ProductFile],
    chapter_count: int,
) -> ProductSummaryOut:
    cover = files.get("cover")
    return ProductSummaryOut(
        id=product.id,
        title=product.title,
        slug=product.slug,
        subtitle=product.subtitle,
        category_id=category.id,
        category_title=category.title,
        category_slug=category.slug,
        category_is_active=category.is_active,
        price_minor=product.price_minor,
        currency=product.currency,
        status=product.status,
        featured=product.featured,
        cover_color=product.cover_color,
        cover_url=(
            f"/api/v1/admin/products/{product.id}/cover?v={cover.version}"
            if cover
            else None
        ),
        has_cover="cover" in files,
        has_paid_pdf="paid_pdf" in files,
        has_preview_pdf="preview" in files,
        chapter_count=chapter_count,
        published_at=product.published_at,
        created_at=product.created_at,
        updated_at=product.updated_at,
    )


def get_product_detail(db: Session, product_id: UUID) -> ProductDetailOut:
    row = db.execute(
        select(Product, Category)
        .join(Category, Product.category_id == Category.id)
        .where(Product.id == product_id)
    ).one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Product not found")
    product, category = row
    files = _file_map_for_products(db, [product.id]).get(product.id, {})
    chapters = db.scalars(
        select(Chapter)
        .where(Chapter.product_id == product.id)
        .order_by(Chapter.position)
    ).all()
    missing = _evaluate_publishing_readiness(product, category, files)
    summary = _build_product_summary(product, category, files, len(chapters))

    cover = files.get("cover")
    paid = files.get("paid_pdf")
    preview = files.get("preview")

    return ProductDetailOut(
        **summary.model_dump(),
        short_description=product.short_description,
        description=product.description,
        author_name=product.author_name,
        language=product.language,
        edition=product.edition,
        format=product.format,
        page_count=product.page_count,
        display_order=product.display_order,
        inclusions=list(product.inclusions or []),
        target_audience=[
            TargetAudienceItemIn.model_validate(item)
            for item in (product.target_audience or [])
        ],
        learning_outcomes=list(product.learning_outcomes or []),
        seo_title=product.seo_title,
        seo_description=product.seo_description,
        preview_pdf_url=(
            f"/api/v1/admin/products/{product.id}/preview-pdf?v={preview.version}"
            if preview
            else None
        ),
        cover_file=ProductFileMetaOut.model_validate(cover, from_attributes=True)
        if cover
        else None,
        paid_pdf_file=ProductFileMetaOut.model_validate(paid, from_attributes=True)
        if paid
        else None,
        preview_pdf_file=ProductFileMetaOut.model_validate(
            preview, from_attributes=True
        )
        if preview
        else None,
        chapters=[ChapterOut.model_validate(c, from_attributes=True) for c in chapters],
        missing_requirements=missing,
        can_publish=len(missing) == 0,
    )


def list_categories_with_counts(db: Session) -> list[CategoryOut]:
    rows = db.execute(
        select(Category, func.count(Product.id).label("product_count"))
        .outerjoin(Product, Product.category_id == Category.id)
        .group_by(Category.id)
        .order_by(Category.display_order.asc(), Category.title.asc())
    ).all()
    return [
        CategoryOut(
            id=cat.id,
            title=cat.title,
            slug=cat.slug,
            description=cat.description,
            display_order=cat.display_order,
            is_active=cat.is_active,
            product_count=int(count),
            created_at=cat.created_at,
            updated_at=cat.updated_at,
        )
        for cat, count in rows
    ]


def create_category(
    db: Session, payload: CategoryCreate, admin_user_id: UUID
) -> CategoryOut:
    slug = _resolve_slug(payload.slug, payload.title)
    if db.scalar(select(Category.id).where(Category.slug == slug)):
        raise HTTPException(
            status_code=409, detail="A category with this slug already exists"
        )

    category = Category(
        title=payload.title.strip(),
        slug=slug,
        description=payload.description.strip(),
        display_order=payload.display_order,
        is_active=payload.is_active,
    )
    db.add(category)
    db.flush()
    record_audit_log(
        db,
        admin_user_id=admin_user_id,
        action="category.created",
        entity_type="category",
        entity_id=str(category.id),
        summary=f"Created category '{category.title}' ({category.slug})",
    )
    db.commit()
    db.refresh(category)
    return CategoryOut(
        **{
            k: getattr(category, k)
            for k in (
                "id",
                "title",
                "slug",
                "description",
                "display_order",
                "is_active",
                "created_at",
                "updated_at",
            )
        },
        product_count=0,
    )


def update_category(
    db: Session, category_id: UUID, payload: CategoryUpdate, admin_user_id: UUID
) -> CategoryOut:
    category = db.get(Category, category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    if payload.slug is not None:
        if payload.slug != category.slug:
            exists = db.scalar(
                select(Category.id).where(
                    Category.slug == payload.slug, Category.id != category.id
                )
            )
            if exists:
                raise HTTPException(
                    status_code=409,
                    detail="A category with this slug already exists",
                )
            category.slug = payload.slug
    if payload.title is not None:
        category.title = payload.title.strip()
    if payload.description is not None:
        category.description = payload.description.strip()
    if payload.display_order is not None:
        category.display_order = payload.display_order
    if payload.is_active is not None:
        category.is_active = payload.is_active

    record_audit_log(
        db,
        admin_user_id=admin_user_id,
        action="category.updated",
        entity_type="category",
        entity_id=str(category.id),
        summary=f"Updated category '{category.title}' (active={category.is_active})",
    )
    db.commit()

    count = db.scalar(
        select(func.count(Product.id)).where(Product.category_id == category.id)
    )
    db.refresh(category)
    return CategoryOut(
        **{
            k: getattr(category, k)
            for k in (
                "id",
                "title",
                "slug",
                "description",
                "display_order",
                "is_active",
                "created_at",
                "updated_at",
            )
        },
        product_count=int(count or 0),
    )


def _replace_chapters(db: Session, product_id: UUID, chapters: list[ChapterIn]) -> None:
    existing = db.scalars(select(Chapter).where(Chapter.product_id == product_id)).all()
    for row in existing:
        db.delete(row)
    db.flush()

    for idx, ch in enumerate(chapters, start=1):
        db.add(
            Chapter(
                product_id=product_id,
                position=idx,
                title=ch.title.strip(),
                description=ch.description.strip(),
                outcome=ch.outcome.strip(),
            )
        )


def _clean_string_list(values: list[str]) -> list[str]:
    return [v.strip() for v in values if v.strip()]


def create_product(
    db: Session, payload: ProductCreate, admin_user_id: UUID
) -> ProductDetailOut:
    category = db.get(Category, payload.category_id)
    if not category:
        raise HTTPException(status_code=422, detail="Selected category does not exist")

    slug = _resolve_slug(payload.slug, payload.title)
    if db.scalar(select(Product.id).where(Product.slug == slug)):
        raise HTTPException(
            status_code=409, detail="An eBook with this URL slug already exists"
        )

    product = Product(
        title=payload.title.strip(),
        slug=slug,
        subtitle=payload.subtitle.strip(),
        short_description=payload.short_description.strip(),
        description=payload.description.strip(),
        category_id=category.id,
        author_name=payload.author_name.strip(),
        language=payload.language.strip(),
        edition=payload.edition.strip() or "First Digital Edition",
        format=payload.format,
        page_count=payload.page_count,
        cover_color=payload.cover_color,
        price_minor=payload.price_minor,
        currency=payload.currency,
        status="draft",
        featured=payload.featured,
        display_order=payload.display_order,
        inclusions=_clean_string_list(payload.inclusions),
        target_audience=[item.model_dump() for item in payload.target_audience],
        learning_outcomes=_clean_string_list(payload.learning_outcomes),
        seo_title=payload.seo_title.strip() if payload.seo_title else None,
        seo_description=(
            payload.seo_description.strip() if payload.seo_description else None
        ),
    )
    db.add(product)
    db.flush()

    if payload.chapters:
        _replace_chapters(db, product.id, payload.chapters)

    record_audit_log(
        db,
        admin_user_id=admin_user_id,
        action="product.created",
        entity_type="product",
        entity_id=str(product.id),
        summary=f"Created draft eBook '{product.title}' ({product.slug})",
    )
    db.commit()
    return get_product_detail(db, product.id)


def update_product(
    db: Session, product_id: UUID, payload: ProductUpdate, admin_user_id: UUID
) -> ProductDetailOut:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if payload.category_id is not None:
        category = db.get(Category, payload.category_id)
        if not category:
            raise HTTPException(
                status_code=422, detail="Selected category does not exist"
            )
        product.category_id = category.id
    else:
        category = db.get(Category, product.category_id)

    if payload.slug is not None and payload.slug != product.slug:
        conflict = db.scalar(
            select(Product.id).where(
                Product.slug == payload.slug, Product.id != product.id
            )
        )
        if conflict:
            raise HTTPException(
                status_code=409,
                detail="An eBook with this URL slug already exists",
            )
        product.slug = payload.slug

    if payload.title is not None:
        product.title = payload.title.strip()
    if payload.subtitle is not None:
        product.subtitle = payload.subtitle.strip()
    if payload.short_description is not None:
        product.short_description = payload.short_description.strip()
    if payload.description is not None:
        product.description = payload.description.strip()
    if payload.author_name is not None:
        product.author_name = payload.author_name.strip()
    if payload.language is not None:
        product.language = payload.language.strip()
    if payload.edition is not None:
        product.edition = payload.edition.strip() or "First Digital Edition"
    if payload.format is not None:
        product.format = payload.format
    if "page_count" in payload.model_fields_set:
        product.page_count = payload.page_count
    if payload.cover_color is not None:
        product.cover_color = payload.cover_color
    if payload.price_minor is not None:
        product.price_minor = payload.price_minor
    if payload.currency is not None:
        product.currency = payload.currency
    if payload.featured is not None:
        product.featured = payload.featured
    if payload.display_order is not None:
        product.display_order = payload.display_order
    if payload.inclusions is not None:
        product.inclusions = _clean_string_list(payload.inclusions)
    if payload.target_audience is not None:
        product.target_audience = [
            item.model_dump() for item in payload.target_audience
        ]
    if payload.learning_outcomes is not None:
        product.learning_outcomes = _clean_string_list(payload.learning_outcomes)
    if "seo_title" in payload.model_fields_set:
        product.seo_title = payload.seo_title.strip() if payload.seo_title else None
    if "seo_description" in payload.model_fields_set:
        product.seo_description = (
            payload.seo_description.strip() if payload.seo_description else None
        )

    if payload.chapters is not None:
        _replace_chapters(db, product.id, payload.chapters)

    if product.status == "published" and category is not None:
        files = _file_map_for_products(db, [product.id]).get(product.id, {})
        missing = _evaluate_publishing_readiness(product, category, files)
        if missing:
            db.rollback()
            raise HTTPException(
                status_code=422,
                detail="Published eBook is missing required fields: "
                + "; ".join(missing),
            )

    record_audit_log(
        db,
        admin_user_id=admin_user_id,
        action="product.updated",
        entity_type="product",
        entity_id=str(product.id),
        summary=f"Updated eBook '{product.title}' ({product.slug})",
    )
    db.commit()
    return get_product_detail(db, product.id)


def publish_product(
    db: Session, product_id: UUID, admin_user_id: UUID
) -> ProductDetailOut:
    row = db.execute(
        select(Product, Category)
        .join(Category, Product.category_id == Category.id)
        .where(Product.id == product_id)
    ).one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Product not found")
    product, category = row

    if product.status == "archived":
        raise HTTPException(
            status_code=422,
            detail="Restore archived eBook to draft before publishing",
        )

    files = _file_map_for_products(db, [product.id]).get(product.id, {})
    missing = _evaluate_publishing_readiness(product, category, files)
    if missing:
        raise HTTPException(
            status_code=422,
            detail="Cannot publish until all requirements are met: "
            + "; ".join(missing),
        )

    product.status = "published"
    if product.published_at is None:
        product.published_at = datetime.now(UTC)

    record_audit_log(
        db,
        admin_user_id=admin_user_id,
        action="product.published",
        entity_type="product",
        entity_id=str(product.id),
        summary=f"Published eBook '{product.title}' ({product.slug})",
    )
    db.commit()
    return get_product_detail(db, product.id)


def unpublish_product(
    db: Session, product_id: UUID, admin_user_id: UUID
) -> ProductDetailOut:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if product.status == "archived":
        raise HTTPException(
            status_code=422, detail="Archived eBook cannot be unpublished"
        )

    product.status = "draft"
    record_audit_log(
        db,
        admin_user_id=admin_user_id,
        action="product.unpublished",
        entity_type="product",
        entity_id=str(product.id),
        summary=f"Unpublished eBook '{product.title}' ({product.slug}) back to draft",
    )
    db.commit()
    return get_product_detail(db, product.id)


def archive_product(
    db: Session, product_id: UUID, admin_user_id: UUID
) -> ProductDetailOut:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    product.status = "archived"
    product.featured = False
    record_audit_log(
        db,
        admin_user_id=admin_user_id,
        action="product.archived",
        entity_type="product",
        entity_id=str(product.id),
        summary=f"Archived eBook '{product.title}' ({product.slug})",
    )
    db.commit()
    return get_product_detail(db, product.id)


def restore_product(
    db: Session, product_id: UUID, admin_user_id: UUID
) -> ProductDetailOut:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    product.status = "draft"
    record_audit_log(
        db,
        admin_user_id=admin_user_id,
        action="product.restored",
        entity_type="product",
        entity_id=str(product.id),
        summary=f"Restored archived eBook '{product.title}' ({product.slug}) to draft",
    )
    db.commit()
    return get_product_detail(db, product.id)


def list_products(
    db: Session,
    *,
    q: str | None = None,
    category_id: UUID | None = None,
    status: str | None = None,
    featured: bool | None = None,
    sort_by: str = "updated_at",
    sort_dir: str = "desc",
    limit: int = 20,
    offset: int = 0,
) -> ProductListResponse:
    stmt = select(Product, Category).join(Category, Product.category_id == Category.id)
    count_stmt = select(func.count(Product.id))

    filters = []
    if q and q.strip():
        term = q.strip()
        filters.append(
            or_(
                Product.title.icontains(term, autoescape=True),
                Product.slug.icontains(term, autoescape=True),
            )
        )
    if category_id is not None:
        filters.append(Product.category_id == category_id)
    if status is not None:
        filters.append(Product.status == status)
    if featured is not None:
        filters.append(Product.featured.is_(featured))

    for f in filters:
        stmt = stmt.where(f)
        count_stmt = count_stmt.where(f)

    total = int(db.scalar(count_stmt) or 0)

    sort_col = {
        "title": Product.title,
        "price_minor": Product.price_minor,
        "created_at": Product.created_at,
        "updated_at": Product.updated_at,
    }.get(sort_by, Product.updated_at)

    order_expr = asc(sort_col) if sort_dir == "asc" else desc(sort_col)
    rows = db.execute(
        stmt.order_by(order_expr, Product.id.asc()).limit(limit).offset(offset)
    ).all()

    product_ids = [p.id for p, _ in rows]
    file_map = _file_map_for_products(db, product_ids)
    chapter_map = _chapter_counts_for_products(db, product_ids)

    items = [
        _build_product_summary(
            product,
            category,
            file_map.get(product.id, {}),
            chapter_map.get(product.id, 0),
        )
        for product, category in rows
    ]
    return ProductListResponse(items=items, total=total, limit=limit, offset=offset)


def list_activity(
    db: Session, *, limit: int = 20, offset: int = 0
) -> ActivityListResponse:
    total = int(db.scalar(select(func.count(AdminAuditLog.id))) or 0)
    rows = db.execute(
        select(AdminAuditLog, AdminUser.email)
        .outerjoin(AdminUser, AdminAuditLog.admin_user_id == AdminUser.id)
        .order_by(AdminAuditLog.created_at.desc())
        .limit(limit)
        .offset(offset)
    ).all()

    items = [
        AuditLogOut(
            id=log.id,
            admin_user_id=log.admin_user_id,
            admin_email=email,
            action=log.action,
            entity_type=log.entity_type,
            entity_id=log.entity_id,
            summary=log.summary,
            created_at=log.created_at,
        )
        for log, email in rows
    ]
    return ActivityListResponse(items=items, total=total, limit=limit, offset=offset)


def get_dashboard(db: Session) -> DashboardResponse:
    total_books = int(db.scalar(select(func.count(Product.id))) or 0)
    published_books = int(
        db.scalar(select(func.count(Product.id)).where(Product.status == "published"))
        or 0
    )
    draft_books = int(
        db.scalar(select(func.count(Product.id)).where(Product.status == "draft")) or 0
    )
    archived_books = int(
        db.scalar(select(func.count(Product.id)).where(Product.status == "archived"))
        or 0
    )
    featured_books = int(
        db.scalar(
            select(func.count(Product.id)).where(
                Product.featured.is_(True), Product.status == "published"
            )
        )
        or 0
    )
    total_categories = int(db.scalar(select(func.count(Category.id))) or 0)
    paid_orders_count = int(
        db.scalar(select(func.count(Order.id)).where(Order.status == "paid")) or 0
    )
    paid_revenue_minor = int(
        db.scalar(
            select(func.coalesce(func.sum(Order.amount_minor), 0)).where(
                Order.status == "paid"
            )
        )
        or 0
    )

    recently_updated = list_products(
        db, sort_by="updated_at", sort_dir="desc", limit=5, offset=0
    ).items

    pub_rows = db.execute(
        select(Product, Category)
        .join(Category, Product.category_id == Category.id)
        .where(Product.status == "published")
        .order_by(Product.published_at.desc().nullslast(), Product.updated_at.desc())
        .limit(5)
    ).all()
    pub_ids = [p.id for p, _ in pub_rows]
    file_map = _file_map_for_products(db, pub_ids)
    chapter_map = _chapter_counts_for_products(db, pub_ids)
    recently_published = [
        _build_product_summary(p, c, file_map.get(p.id, {}), chapter_map.get(p.id, 0))
        for p, c in pub_rows
    ]

    recent_activity = list_activity(db, limit=8, offset=0).items

    return DashboardResponse(
        summary=DashboardSummaryOut(
            total_books=total_books,
            published_books=published_books,
            draft_books=draft_books,
            archived_books=archived_books,
            featured_books=featured_books,
            total_categories=total_categories,
            paid_orders_count=paid_orders_count,
            paid_revenue_minor=paid_revenue_minor,
        ),
        recently_updated=recently_updated,
        recently_published=recently_published,
        recent_activity=recent_activity,
    )


def list_orders(
    db: Session,
    *,
    q: str | None = None,
    status: str | None = None,
    limit: int = 20,
    offset: int = 0,
) -> AdminOrderListResponse:
    stmt = select(Order, Product.title, Product.slug).join(
        Product, Order.product_id == Product.id
    )
    count_stmt = select(func.count(Order.id)).join(
        Product, Order.product_id == Product.id
    )

    filters = []
    if q and q.strip():
        term = f"%{q.strip()}%"
        filters.append(
            or_(
                Order.email.ilike(term),
                Order.full_name.ilike(term),
                Order.gateway_order_id.ilike(term),
                Product.title.ilike(term),
            )
        )
    if status is not None:
        filters.append(Order.status == status)

    for f in filters:
        stmt = stmt.where(f)
        count_stmt = count_stmt.where(f)

    total = int(db.scalar(count_stmt) or 0)
    rows = db.execute(
        stmt.order_by(Order.created_at.desc(), Order.id.asc())
        .limit(limit)
        .offset(offset)
    ).all()

    order_ids = [order.id for order, _, _ in rows]
    payment_map: dict[UUID, str] = {}
    download_count_map: dict[UUID, int] = {}
    token_expiry_map: dict[UUID, datetime] = {}
    email_map = latest_email_map_for_orders(db, order_ids)

    if order_ids:
        payment_rows = db.execute(
            select(Payment.order_id, Payment.gateway_payment_id, Payment.status)
            .where(Payment.order_id.in_(order_ids))
            .order_by(Payment.created_at.desc())
        ).all()
        for oid, gp_id, p_status in payment_rows:
            if p_status == "captured" or oid not in payment_map:
                payment_map[oid] = gp_id

        dl_rows = db.execute(
            select(DownloadToken.order_id, func.count(DownloadLog.id))
            .join(DownloadLog, DownloadLog.token_id == DownloadToken.id)
            .where(
                DownloadToken.order_id.in_(order_ids),
                DownloadLog.allowed.is_(True),
            )
            .group_by(DownloadToken.order_id)
        ).all()
        download_count_map = {oid: int(cnt) for oid, cnt in dl_rows}

        now = datetime.now(UTC)
        tok_rows = db.execute(
            select(DownloadToken.order_id, func.max(DownloadToken.expires_at))
            .where(
                DownloadToken.order_id.in_(order_ids),
                DownloadToken.revoked_at.is_(None),
                DownloadToken.expires_at > now,
            )
            .group_by(DownloadToken.order_id)
        ).all()
        token_expiry_map = {oid: exp for oid, exp in tok_rows if exp is not None}

    items = [
        AdminOrderOut(
            id=order.id,
            product_id=order.product_id,
            product_title=product_title,
            product_slug=product_slug,
            full_name=order.full_name,
            email=order.email,
            amount_minor=order.amount_minor,
            currency=order.currency,
            status=order.status,
            gateway_order_id=order.gateway_order_id,
            gateway_payment_id=payment_map.get(order.id),
            downloads_used=download_count_map.get(order.id, 0),
            active_token_expires_at=token_expiry_map.get(order.id),
            latest_email_status=(
                email_map[order.id].status if order.id in email_map else None
            ),
            latest_email_attempts=(
                email_map[order.id].attempts if order.id in email_map else 0
            ),
            latest_email_updated_at=(
                email_map[order.id].updated_at if order.id in email_map else None
            ),
            created_at=order.created_at,
            updated_at=order.updated_at,
        )
        for order, product_title, product_slug in rows
    ]
    return AdminOrderListResponse(items=items, total=total, limit=limit, offset=offset)


def reissue_order_download(
    db: Session,
    *,
    settings: Settings,
    order_id: UUID,
    admin_user_id: UUID,
) -> ReissueDownloadOut:
    order = db.scalar(select(Order).where(Order.id == order_id).with_for_update())
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status != "paid":
        raise HTTPException(
            status_code=409,
            detail="Download links can only be reissued for paid orders",
        )

    now = datetime.now(UTC)
    db.execute(
        update(DownloadToken)
        .where(
            DownloadToken.order_id == order.id,
            DownloadToken.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )

    raw_token = generate_token()
    expires_at = now + timedelta(hours=settings.download_token_ttl_hours)
    db.add(
        DownloadToken(
            order_id=order.id,
            token_hash=hash_token(raw_token),
            expires_at=expires_at,
        )
    )
    record_audit_log(
        db,
        admin_user_id=admin_user_id,
        action="order.download_reissued",
        entity_type="order",
        entity_id=str(order.id),
        summary=f"Reissued PDF download link for {order.email}",
    )
    db.commit()

    return ReissueDownloadOut(
        order_id=order.id,
        download_token=raw_token,
        download_page_url=f"/downloads/{raw_token}",
        download_file_url=f"/api/v1/downloads/{raw_token}/file",
        expires_at=expires_at,
        max_downloads=settings.download_max_attempts,
    )


def resend_order_email(
    db: Session,
    *,
    settings: Settings,
    email_provider: EmailProvider,
    order_id: UUID,
    admin_user_id: UUID,
) -> AdminResendEmailOut:
    order = db.scalar(select(Order).where(Order.id == order_id).with_for_update())
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status != "paid":
        raise HTTPException(
            status_code=409,
            detail="Receipt emails can only be resent for paid orders",
        )
    product = db.get(Product, order.product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    now = datetime.now(UTC)
    db.execute(
        update(DownloadToken)
        .where(
            DownloadToken.order_id == order.id,
            DownloadToken.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )

    raw_token = generate_token()
    expires_at = now + timedelta(hours=settings.download_token_ttl_hours)
    db.add(
        DownloadToken(
            order_id=order.id,
            token_hash=hash_token(raw_token),
            expires_at=expires_at,
        )
    )
    payment = db.scalar(
        select(Payment)
        .where(Payment.order_id == order.id, Payment.status == "captured")
        .order_by(Payment.created_at.desc())
    )
    record_audit_log(
        db,
        admin_user_id=admin_user_id,
        action="order.email_resent",
        entity_type="order",
        entity_id=str(order.id),
        summary=f"Resent receipt & download email to {order.email}",
    )
    db.commit()

    delivery = deliver_order_email(
        db=db,
        settings=settings,
        provider=email_provider,
        order=order,
        product=product,
        raw_token=raw_token,
        expires_at=expires_at,
        kind="download_reissue",
        payment_id=payment.gateway_payment_id if payment else None,
    )
    return AdminResendEmailOut(
        order_id=order.id,
        delivery_id=delivery.id,
        status=delivery.status,  # type: ignore[arg-type]
        attempts=delivery.attempts,
        provider_message_id=delivery.provider_message_id,
        expires_at=expires_at,
    )


def _mask_key_id(raw_key: str) -> str | None:
    clean = raw_key.strip()
    if not clean:
        return None
    if len(clean) <= 8:
        return "****"
    return f"{clean[:9]}****{clean[-4:]}"


def get_runtime_settings_status(settings: Settings) -> RuntimeSettingsStatusOut:
    return RuntimeSettingsStatusOut(
        app_env=settings.app_env,
        payment_provider=settings.resolved_payment_provider,
        razorpay_key_id_masked=_mask_key_id(settings.razorpay_key_id),
        razorpay_webhook_configured=bool(
            settings.razorpay_webhook_secret.get_secret_value().strip()
        ),
        webhook_path="/api/v1/webhooks/razorpay",
        email_provider=settings.resolved_email_provider,
        email_from=settings.email_from,
        storage_provider=settings.storage_provider,
        download_token_ttl_hours=settings.download_token_ttl_hours,
        download_max_attempts=settings.download_max_attempts,
        serve_frontend=settings.serve_frontend,
    )
