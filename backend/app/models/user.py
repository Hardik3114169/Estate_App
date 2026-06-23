from sqlalchemy import Column, Integer, String, ForeignKey, Boolean
from app.database import Base

class User(Base):

    __tablename__ = "users"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    name = Column(String)

    email = Column(
        String,
        unique=True
    )

    password = Column(String)

    role = Column(String)

    agency_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    phone = Column(String, nullable=True)

    is_active = Column(Boolean, default=True)

    created_by_agency_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    status = Column(String, default="Available")