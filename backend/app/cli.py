import argparse
import getpass
import re
import sys
from datetime import UTC, datetime

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .admin.audit import record_audit_log
from .core.config import get_settings
from .core.security import hash_password
from .database import SessionLocal
from .email import get_email_provider, retry_failed_emails
from .models import AdminSession, AdminUser

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def create_admin_account(
    db: Session,
    *,
    email: str,
    full_name: str,
    password: str,
) -> AdminUser:
    normalized_email = email.strip().lower()
    if not EMAIL_REGEX.match(normalized_email):
        raise ValueError("Invalid email address")
    clean_name = full_name.strip()
    if not clean_name:
        raise ValueError("Full name is required")
    if len(password) < 12:
        raise ValueError("Password must be at least 12 characters")

    existing = db.scalar(select(AdminUser).where(AdminUser.email == normalized_email))
    if existing:
        raise ValueError(f"Admin account already exists for {normalized_email}")

    user = AdminUser(
        full_name=clean_name,
        email=normalized_email,
        password_hash=hash_password(password),
        is_active=True,
    )
    db.add(user)
    db.flush()
    record_audit_log(
        db,
        admin_user_id=user.id,
        action="admin.created_cli",
        entity_type="admin_user",
        entity_id=str(user.id),
        summary=f"Created administrator account via CLI ({normalized_email})",
    )
    db.commit()
    db.refresh(user)
    return user


def reset_admin_password(
    db: Session,
    *,
    email: str,
    new_password: str,
) -> AdminUser:
    normalized_email = email.strip().lower()
    if len(new_password) < 12:
        raise ValueError("Password must be at least 12 characters")

    user = db.scalar(select(AdminUser).where(AdminUser.email == normalized_email))
    if not user:
        raise ValueError(f"No administrator account found for {normalized_email}")

    now = datetime.now(UTC)
    user.password_hash = hash_password(new_password)
    db.execute(
        update(AdminSession)
        .where(AdminSession.admin_user_id == user.id, AdminSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    record_audit_log(
        db,
        admin_user_id=user.id,
        action="admin.password_reset_cli",
        entity_type="admin_user",
        entity_id=str(user.id),
        summary=f"Reset administrator password via CLI ({normalized_email})",
    )
    db.commit()
    db.refresh(user)
    return user


def _prompt_password_with_confirmation() -> str:
    password = getpass.getpass("Password (min 12 chars): ")
    confirm = getpass.getpass("Confirm password: ")
    if password != confirm:
        raise ValueError("Passwords do not match")
    return password


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    subparsers = parser.add_subparsers(dest="command", required=True)

    create_cmd = subparsers.add_parser(
        "create-admin", help="Create an administrator account"
    )
    create_cmd.add_argument("--email", help="Administrator email address")
    create_cmd.add_argument("--name", help="Administrator full name")
    create_cmd.add_argument(
        "--password",
        help="Password (omit to enter securely via hidden prompt)",
    )

    reset_cmd = subparsers.add_parser(
        "reset-admin-password",
        help="Reset an administrator password and revoke active sessions",
    )
    reset_cmd.add_argument("--email", help="Administrator email address")
    reset_cmd.add_argument(
        "--password",
        help="New password (omit to enter securely via hidden prompt)",
    )

    retry_cmd = subparsers.add_parser(
        "retry-emails",
        help="Retry pending or failed purchase receipt and download emails",
    )
    retry_cmd.add_argument(
        "--limit",
        type=int,
        default=50,
        help="Maximum deliveries to process in one batch",
    )

    args = parser.parse_args(argv)

    try:
        with SessionLocal() as db:
            if args.command == "create-admin":
                email = args.email or input("Admin email: ")
                full_name = args.name or input("Full name: ")
                password = (
                    args.password
                    if args.password is not None
                    else _prompt_password_with_confirmation()
                )
                user = create_admin_account(
                    db, email=email, full_name=full_name, password=password
                )
                print(f"Created admin user {user.email} (id={user.id})")
            elif args.command == "reset-admin-password":
                email = args.email or input("Admin email: ")
                password = (
                    args.password
                    if args.password is not None
                    else _prompt_password_with_confirmation()
                )
                user = reset_admin_password(db, email=email, new_password=password)
                print(f"Password updated and active sessions revoked for {user.email}")
            elif args.command == "retry-emails":
                settings = get_settings()
                provider = get_email_provider(settings)
                summary = retry_failed_emails(
                    db=db,
                    settings=settings,
                    provider=provider,
                    limit=max(1, min(args.limit, 500)),
                )
                print(
                    f"Processed {summary['processed']} email(s): "
                    f"sent={summary['sent']}, failed={summary['failed']}"
                )
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
