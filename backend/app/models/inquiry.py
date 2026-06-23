from sqlalchemy import Column, Integer, String, ForeignKey

from app.database import Base


class Inquiry(Base):
    __tablename__ = "inquiries"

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
        "user_id",
        Integer,
        ForeignKey("users.id")
    )

    message = Column(String)

    status = Column(
        String,
        default="pending"
    )