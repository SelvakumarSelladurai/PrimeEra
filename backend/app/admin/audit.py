from uuid import UUID

from sqlalchemy.orm import Session

from ..models import AdminAuditLog


def record_audit_log(
    db: Session,
    *,
    admin_user_id: UUID | None,
    action: str,
    entity_type: str,
    entity_id: str | None = None,
    summary: str,
) -> AdminAuditLog:
    entry = AdminAuditLog(
        admin_user_id=admin_user_id,
        action=action[:80],
        entity_type=entity_type[:60],
        entity_id=entity_id[:64] if entity_id else None,
        summary=summary[:500],
    )
    db.add(entry)
    return entry
