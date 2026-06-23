from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Float, Text
from sqlalchemy.sql import func
from app.database import Base

class SaleDeal(Base):
    __tablename__ = "sale_deals"

    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id", ondelete="CASCADE"))
    agency_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    agent_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    buyer_name = Column(String(255))
    buyer_email = Column(String(255))
    buyer_phone = Column(String(50))
    buyer_address = Column(Text, nullable=True)

    sale_price = Column(Float)
    agreed_price = Column(Float, nullable=True)

    commission_type = Column(String(50))  # 'Fixed' or 'Percentage'
    commission_percentage = Column(Float, nullable=True)
    commission_amount = Column(Float)

    agency_share = Column(Float)  # Revenue share amount
    agent_share = Column(Float)   # Revenue share amount
    agency_share_percentage = Column(Float, default=60.0)
    agent_share_percentage = Column(Float, default=40.0)

    deal_status = Column(String(50), default="Lead")

    booking_amount = Column(Float, default=0.0)
    remaining_amount = Column(Float, nullable=True)

    sale_date = Column(DateTime, default=func.now())
    closing_date = Column(DateTime, nullable=True)

    payment_status = Column(String(50), default="Pending")

    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

