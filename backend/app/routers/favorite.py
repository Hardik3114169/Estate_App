from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user

from app.models.favorite import Favorite
from app.models.property import Property

router = APIRouter(
    prefix="/favorites",
    tags=["Favorites"]
)


@router.post("/{property_id}")
def add_favorite(
    property_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    property = (
        db.query(Property)
        .filter(Property.id == property_id)
        .first()
    )

    if not property:
        raise HTTPException(
            status_code=404,
            detail="Property not found"
        )

    favorite = Favorite(
        user_id=current_user["user_id"],
        property_id=property_id
    )

    db.add(favorite)
    db.commit()

    return {
        "message": "Added to favorites"
    }


@router.get("/")
def get_favorites(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    favorites = (
        db.query(Favorite)
        .filter(
            Favorite.user_id ==
            current_user["user_id"]
        )
        .all()
    )

    return favorites