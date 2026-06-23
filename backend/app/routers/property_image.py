from fastapi import APIRouter
from fastapi import UploadFile
from fastapi import File
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.database import get_db

from app.models.property import Property
from app.models.property_image import PropertyImage

from app.dependencies.auth import get_current_user

import shutil
import uuid

router = APIRouter(
    prefix="/images",
    tags=["Property Images"]
)

@router.post("/{property_id}")
def upload_property_image(
    property_id: int,
    file: UploadFile = File(...),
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

    filename = (
        str(uuid.uuid4())
        + "_"
        + file.filename
    )

    filepath = (
        f"uploads/{filename}"
    )

    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(
            file.file,
            buffer
        )

    image = PropertyImage(
        image_url=filepath,
        property_id=property_id
    )

    db.add(image)
    db.commit()

    return {
        "message": "Image uploaded",
        "image_url": filepath
    }

@router.get("/{property_id}")
def get_property_images(
    property_id: int,
    db: Session = Depends(get_db)
):

    return (
        db.query(PropertyImage)
        .filter(
            PropertyImage.property_id
            == property_id
        )
        .all()
    )

@router.delete("/{image_id}")
def delete_image(
    image_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    image = (
        db.query(PropertyImage)
        .filter(
            PropertyImage.id == image_id
        )
        .first()
    )

    if not image:
        raise HTTPException(
            status_code=404,
            detail="Image not found"
        )

    db.delete(image)
    db.commit()

    return {
        "message": "Image deleted"
    }