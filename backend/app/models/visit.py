from sqlalchemy import Column, Integer, ForeignKey, DateTime, String
from app.database import Base

class Visit(Base):
    __tablename__ = "visits"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    property_id = Column(
        Integer,
        ForeignKey("properties.id")
    )

    buyer_id = Column(
        Integer,
        ForeignKey("users.id")
    )

    visit_date = Column(DateTime)

    status = Column(String, default="Scheduled")

    agent_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    agency_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )