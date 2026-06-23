from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.sql import func
from app.database import Base

class Loan(Base):
    __tablename__ = "loans"

    id = Column(Integer, primary_key=True, index=True)
    buyer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    property_id = Column(Integer, ForeignKey("properties.id", ondelete="CASCADE"), nullable=False)
    bank_name = Column(String, nullable=False)
    loan_amount = Column(Float, nullable=False)
    loan_status = Column(String, default="Pending") # Pending, Approved, Rejected, Disbursed
    created_at = Column(DateTime, server_default=func.now())
