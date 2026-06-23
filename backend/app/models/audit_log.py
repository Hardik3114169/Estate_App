from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Text
from sqlalchemy.sql import func
from app.database import Base

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    action = Column(String)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    details = Column(Text)
    entity_type = Column(String, nullable=True)
    entity_id = Column(Integer, nullable=True)
    timestamp = Column(DateTime, server_default=func.now())

