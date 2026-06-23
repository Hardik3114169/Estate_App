from sqlalchemy.orm import Session
from app.models.audit_log import AuditLog

def log_action(db: Session, action: str, user_id: int, details: str, entity_type: str = None, entity_id: int = None):
    log = AuditLog(
        action=action,
        user_id=user_id,
        details=details,
        entity_type=entity_type,
        entity_id=entity_id
    )
    db.add(log)
    db.commit()

