from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.config import Settings, get_settings
from ..core.security import constant_time_equals, hash_token
from ..database import get_session
from ..models import AdminSession, AdminUser

DB = Annotated[Session, Depends(get_session)]
AppSettings = Annotated[Settings, Depends(get_settings)]


@dataclass(frozen=True)
class AdminContext:
    user: AdminUser
    session: AdminSession


def get_current_admin_context(
    request: Request,
    db: DB,
    settings: AppSettings,
) -> AdminContext:
    raw_token = request.cookies.get(settings.admin_cookie_name)
    if not raw_token:
        raise HTTPException(status_code=401, detail="Authentication required")

    token_hash = hash_token(raw_token)
    row = db.execute(
        select(AdminSession, AdminUser)
        .join(AdminUser, AdminSession.admin_user_id == AdminUser.id)
        .where(AdminSession.session_token_hash == token_hash)
    ).one_or_none()

    if not row:
        raise HTTPException(status_code=401, detail="Invalid or expired session")

    session_obj, admin_user = row
    now = datetime.now(UTC)
    if (
        session_obj.revoked_at is not None
        or session_obj.expires_at <= now
        or not admin_user.is_active
    ):
        raise HTTPException(status_code=401, detail="Invalid or expired session")

    half_ttl = timedelta(minutes=settings.admin_session_ttl_minutes / 2)
    session_obj.last_activity_at = now
    if session_obj.expires_at - now < half_ttl:
        session_obj.expires_at = now + timedelta(
            minutes=settings.admin_session_ttl_minutes
        )
    db.commit()

    return AdminContext(user=admin_user, session=session_obj)


CurrentAdmin = Annotated[AdminContext, Depends(get_current_admin_context)]


def verify_csrf(request: Request, ctx: CurrentAdmin) -> AdminContext:
    header_token = request.headers.get("X-CSRF-Token")
    if not header_token:
        raise HTTPException(status_code=403, detail="Invalid or missing CSRF token")
    if not constant_time_equals(hash_token(header_token), ctx.session.csrf_token_hash):
        raise HTTPException(status_code=403, detail="Invalid or missing CSRF token")
    return ctx


VerifiedAdmin = Annotated[AdminContext, Depends(verify_csrf)]
