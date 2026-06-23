from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.sql import func
from app.database import Base

class PropertyPayment(Base):
    __tablename__ = "property_payments"

    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id", ondelete="CASCADE"), nullable=False)
    buyer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    payment_type = Column(String, nullable=False) # e.g. Booking Amount, Down Payment, Loan Amount, Remaining Amount, Installment 1, Installment 2, Installment 3
    amount = Column(Float, nullable=False)
    payment_date = Column(DateTime, server_default=func.now())

class InstallmentSchedule(Base):
    __tablename__ = "installment_schedules"

    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id", ondelete="CASCADE"), nullable=False)
    buyer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    installment_name = Column(String, nullable=False) # e.g. Installment 1, Installment 2, Installment 3
    due_date = Column(DateTime, nullable=False)
    amount = Column(Float, nullable=False)
    paid_status = Column(String, default="Unpaid") # Unpaid, Paid
