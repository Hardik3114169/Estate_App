from app.database import Base
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    ForeignKey,
    Boolean
)


class Property(Base):
    __tablename__ = "properties"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String)
    description = Column(String)

    price = Column(Float)

    city = Column(String)
    locality = Column(String)

    property_type = Column(String)

    status = Column(String)

    owner_id = Column(
        Integer,
        ForeignKey("users.id")
    )

    is_approved = Column(
        Boolean,
        default=False
    )

    is_available = Column(
        Boolean,
        default=True
    )

    assigned_agent_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    area = Column(Float, nullable=True)
    bedrooms = Column(Integer, nullable=True)
    bathrooms = Column(Integer, nullable=True)
    location = Column(String, nullable=True)
    amenities = Column(String, nullable=True)

