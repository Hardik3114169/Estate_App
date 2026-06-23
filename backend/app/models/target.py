from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from app.database import Base

class AgentTarget(Base):
    __tablename__ = "agent_targets"

    id = Column(Integer, primary_key=True, index=True)
    agency_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    agent_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    target_type = Column(String, nullable=False) # e.g. properties_sold, revenue, lead_conversion
    target_value = Column(Float, nullable=False)
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)
