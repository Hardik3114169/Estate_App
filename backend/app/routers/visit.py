from app.utils.notification import create_notification
from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.database import get_db

from app.dependencies.auth import get_current_user

from app.models.visit import Visit
from app.models.property import Property

from app.schemas.visit import VisitCreate

router = APIRouter(
    prefix="/visits",
    tags=["Visits"]
)


@router.post("/")
def schedule_visit(
    visit: VisitCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    property = (
        db.query(Property)
        .filter(
            Property.id ==
            visit.property_id
        )
        .first()
    )

    if not property:
        raise HTTPException(
            status_code=404,
            detail="Property not found"
        )

    create_notification(
        db=db,
        user_id=property.owner_id,
        message="Property visit scheduled successfully"
    )

    new_visit = Visit(
        property_id=visit.property_id,
        buyer_id=current_user["user_id"],
        visit_date=visit.visit_date
    )

    db.add(new_visit)
    db.commit()
    db.refresh(new_visit)

    return new_visit


@router.get("/my")
def my_visits(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    return (
        db.query(Visit)
        .filter(
            Visit.buyer_id ==
            current_user["user_id"]
        )
        .all()
    )