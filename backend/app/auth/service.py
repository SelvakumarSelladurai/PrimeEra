from datetime import UTC, datetime, timedelta

from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from ..admin.audit import record_audit_log
from ..core.config import Settings
from ..core.security import (
    generate_token,
    hash_password,
    hash_token,
    needs_password_rehash,
    verify_password,
)
from ..models import AdminSession, AdminUser

_DUMMY_PASSWORD_HASH = hash_password("primeera-timing-dummy-password-value")


def normalize_email(email: str) -> str:
    return email.strip().lower()


def authenticate_admin(
    db: Session,
    *,
    email: str,
    password: str,
    settings: Settings,
) -> tuple[AdminUser, str, str]:
    normalized = normalize_email(email)
    admin = db.scalar(select(AdminUser).where(AdminUser.email == normalized))

    if not admin:
        verify_password(password, _DUMMY_PASSWORD_HASH)
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not verify_password(password, admin.password_hash) or not admin.is_active:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    now = datetime.now(UTC)
    if needs_password_rehash(admin.password_hash):
        admin.password_hash = hash_password(password)

    raw_session_token = generate_token()
    raw_csrf_token = generate_token()

    session = AdminSession(
        admin_user_id=admin.id,
        session_token_hash=hash_token(raw_session_token),
        csrf_token_hash=hash_token(raw_csrf_token),
        expires_at=now + timedelta(minutes=settings.admin_session_ttl_minutes),
        last_activity_at=now,
    )
    admin.last_login_at = now
    db.add(session)
    record_audit_log(
        db,
        admin_user_id=admin.id,
        action="admin.login",
        entity_type="admin_user",
        entity_id=str(admin.id),
        summary=f"Admin signed in ({admin.email})",
    )
    db.commit()
    db.refresh(admin)
    return admin, raw_session_token, raw_csrf_token


def revoke_session(db: Session, admin: AdminUser, session: AdminSession) -> None:
    session.revoked_at = datetime.now(UTC)
    record_audit_log(
        db,
        admin_user_id=admin.id,
        action="admin.logout",
        entity_type="admin_session",
        entity_id=str(session.id),
        summary=f"Admin signed out ({admin.email})",
    )
    db.commit()


def change_admin_password(
    db: Session,
    *,
    admin: AdminUser,
    current_session: AdminSession,
    current_password: str,
    new_password: str,
    confirm_password: str,
) -> None:
    if not verify_password(current_password, admin.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if new_password != confirm_password:
        raise HTTPException(status_code=422, detail="New passwords do not match")
    if current_password == new_password:
        raise HTTPException(
            status_code=422,
            detail="New password must differ from current password",
        )

    now = datetime.now(UTC)
    admin.password_hash = hash_password(new_password)
    db.execute(
        update(AdminSession)
        .where(
            AdminSession.admin_user_id == admin.id,
            AdminSession.id != current_session.id,
            AdminSession.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )
    record_audit_log(
        db,
        admin_user_id=admin.id,
        action="admin.password_changed",
        entity_type="admin_user",
        entity_id=str(admin.id),
        summary="Administrator updated account password",
    )
    db.commit()
