from app import database
from app import database
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user

from app.models.inquiry import Inquiry
from app.models.property import Property

from app.schemas.inquiry import InquiryCreate

from app.utils.notification import create_notification

router = APIRouter(
    prefix="/inquiries",
    tags=["Inquiries"]
)

@router.get("/")
def get_inquiries(
    db: Session = Depends(get_db)
):
    return db.query(Inquiry).all()


@router.post("/")
def create_inquiry(
    inquiry: InquiryCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    property = (
        db.query(Property)
        .filter(
            Property.id ==
            inquiry.property_id
        )
        .first()
    )

    if not property:
        raise HTTPException(
            status_code=404,
            detail="Property not found"
        )

    # Auto-create Lead record
    from app.models.user import User
    from app.models.lead import Lead
    from app.utils.audit import log_action
    
    owner = db.query(User).filter(User.id == property.owner_id).first()
    agency_id = owner.id if owner and owner.role == "agency" else None
    
    new_lead = Lead(
        property_id=inquiry.property_id,
        buyer_id=current_user["user_id"],
        agent_id=property.assigned_agent_id,
        agency_id=agency_id,
        message=inquiry.message,
        stage="New"
    )
    db.add(new_lead)
    
    # Notify property owner (Seller or Agency)
    create_notification(
        db=db,
        user_id=property.owner_id,
        message=f"New inquiry received on your property '{property.title}'"
    )
    
    # Notify assigned Agent if present (New Lead Assigned notification)
    if property.assigned_agent_id:
        create_notification(
            db=db,
            user_id=property.assigned_agent_id,
            message=f"New Lead Assigned: You have been assigned a new lead on property '{property.title}'"
        )
        
    # Log Audit
    log_action(
        db=db,
        action="Lead Created",
        user_id=current_user["user_id"],
        details=f"Lead created automatically from Inquiry for property '{property.title}' (ID {property.id})"
    )

    new_inquiry = Inquiry(
        property_id=inquiry.property_id,
        buyer_id=current_user["user_id"],
        message=inquiry.message
    )

    db.add(new_inquiry)
    db.commit()
    db.refresh(new_inquiry)

    return new_inquiry




@router.get("/my")
def my_inquiries(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    return (
        db.query(Inquiry)
        .filter(
            Inquiry.buyer_id ==
            current_user["user_id"]
        )
        .all()
    )


@router.put("/{inquiry_id}")
def update_inquiry_status(
    inquiry_id: int,
    status: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    inquiry = (
        db.query(Inquiry)
        .filter(
            Inquiry.id == inquiry_id
        )
        .first()
    )

    if not inquiry:
        raise HTTPException(
            status_code=404,
            detail="Inquiry not found"
        )

    inquiry.status = status

    db.commit()

    return {
        "message": "Inquiry updated"
    }