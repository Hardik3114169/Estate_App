from fastapi import APIRouter
from fastapi import Depends

from sqlalchemy.orm import Session

from app.database import get_db

from app.dependencies.auth import get_current_user

from app.models.property import Property
from app.models.favorite import Favorite
from app.models.inquiry import Inquiry
from app.models.visit import Visit
from app.models.user import User

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)

@router.get("/")
def dashboard(
    db: Session = Depends(get_db)
):
    return {
        "users":
            db.query(User).count(),

        "properties":
            db.query(Property).count(),

        "inquiries":
            db.query(Inquiry).count()
    }


@router.get("/seller")
def seller_dashboard(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    return {

        "total_properties":
        db.query(Property)
        .filter(
            Property.owner_id ==
            current_user["user_id"]
        )
        .count(),

        "approved_properties":
        db.query(Property)
        .filter(
            Property.owner_id ==
            current_user["user_id"],
            Property.is_approved == True
        )
        .count(),

        "pending_properties":
        db.query(Property)
        .filter(
            Property.owner_id ==
            current_user["user_id"],
            Property.is_approved == False
        )
        .count()
    }


@router.get("/admin")
def admin_dashboard(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    if current_user["role"] != "admin":
        raise Exception(
            "Only admin allowed"
        )

    return {

        "total_users":
        db.query(User).count(),

        "total_properties":
        db.query(Property).count(),

        "pending_properties":
        db.query(Property)
        .filter(
            Property.is_approved == False
        )
        .count(),

        "total_inquiries":
        db.query(Inquiry).count(),

        "total_visits":
        db.query(Visit).count()
    }