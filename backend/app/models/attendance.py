from sqlalchemy import Column, Integer, Float, ForeignKey, DateTime
from sqlalchemy.sql import func
from app.database import Base

class AgentAttendance(Base):
    __tablename__ = "agent_attendances"

    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    check_in_time = Column(DateTime, server_default=func.now())
    check_out_time = Column(DateTime, nullable=True)
