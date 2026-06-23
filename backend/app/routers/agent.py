from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from pydantic import BaseModel, EmailStr
from datetime import datetime

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.models.property import Property
from app.models.lead import Lead, LeadHistory
from app.models.visit import Visit
from app.models.deal import SaleDeal
from app.utils.audit import log_action
from app.utils.notification import create_notification

router = APIRouter(
    prefix="/agent",
    tags=["Agent"]
)

# Schemas
class LeadStatusUpdate(BaseModel):
    status: str

class VisitCreate(BaseModel):
    property_id: int
    buyer_id: int
    visit_date: datetime

class VisitStatusUpdate(BaseModel):
    status: str

class DealCreate(BaseModel):
    property_id: int
    buyer_name: str
    buyer_email: str
    buyer_phone: str
    buyer_address: Optional[str] = None
    sale_price: float
    agreed_price: Optional[float] = None
    commission_type: str = "Percentage" # 'Fixed' or 'Percentage'
    commission_percentage: Optional[float] = None
    commission_amount: Optional[float] = None
    agency_share_percentage: float = 60.0
    agent_share_percentage: float = 40.0
    deal_status: str = "Lead"
    booking_amount: float = 0.0
    payment_status: str = "Pending"
    notes: Optional[str] = None

class DealStatusUpdate(BaseModel):
    status: str


# Helpers
def enforce_agent_role(user):
    if user["role"] != "agent":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agents are allowed to access this resource"
        )


# Endpoints
@router.get("/properties")
def get_properties(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_agent_role(current_user)
    
    properties = db.query(Property).filter(
        Property.assigned_agent_id == current_user["user_id"]
    ).all()
    
    return [
        {
            "id": prop.id,
            "title": prop.title,
            "price": prop.price,
            "status": prop.status,
            "is_available": prop.is_available,
            "city": prop.city,
            "locality": prop.locality
        }
        for prop in properties
    ]


@router.get("/leads")
def get_leads(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_agent_role(current_user)
    
    leads = db.query(Lead).filter(
        Lead.agent_id == current_user["user_id"]
    ).all()
    
    result = []
    for lead in leads:
        prop = db.query(Property).filter(Property.id == lead.property_id).first()
        buyer = db.query(User).filter(User.id == lead.buyer_id).first()
        
        result.append({
            "id": lead.id,
            "property_id": lead.property_id,
            "property_title": prop.title if prop else "Unknown Property",
            "buyer_id": lead.buyer_id,
            "buyer_name": buyer.name if buyer else "Inquirer",
            "buyer_email": buyer.email if buyer else "N/A",
            "message": lead.message,
            "stage": lead.stage,
            "created_at": lead.created_at
        })
        
    return result


@router.put("/leads/{id}/status")
def update_lead_status(
    id: int,
    status_update: LeadStatusUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_agent_role(current_user)
    
    lead = db.query(Lead).filter(
        Lead.id == id,
        Lead.agent_id == current_user["user_id"]
    ).first()
    
    if not lead:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lead not found or does not belong to you"
        )
        
    old_stage = lead.stage
    new_stage = status_update.status
    
    # Save lead history
    history = LeadHistory(
        lead_id=lead.id,
        old_stage=old_stage,
        new_stage=new_stage,
        changed_by=current_user["user_id"]
    )
    db.add(history)
    
    # Update lead status
    lead.stage = new_stage
    db.commit()
    
    # Log audit
    log_action(
        db=db,
        action="Lead Status Changed",
        user_id=current_user["user_id"],
        details=f"Lead ID {lead.id} stage changed from '{old_stage}' to '{new_stage}'"
    )
    
    return {
        "message": "Lead status updated successfully",
        "lead_id": lead.id,
        "old_stage": old_stage,
        "new_stage": new_stage
    }


@router.get("/visits")
def get_visits(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_agent_role(current_user)
    
    visits = db.query(Visit).filter(
        Visit.agent_id == current_user["user_id"]
    ).all()
    
    result = []
    for visit in visits:
        prop = db.query(Property).filter(Property.id == visit.property_id).first()
        buyer = db.query(User).filter(User.id == visit.buyer_id).first()
        
        result.append({
            "id": visit.id,
            "property_id": visit.property_id,
            "property_title": prop.title if prop else "Unknown Property",
            "buyer_id": visit.buyer_id,
            "buyer_name": buyer.name if buyer else "Buyer",
            "buyer_email": buyer.email if buyer else "N/A",
            "visit_date": visit.visit_date,
            "status": visit.status
        })
        
    return result


@router.post("/visits")
def schedule_visit(
    visit_data: VisitCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_agent_role(current_user)
    
    prop = db.query(Property).filter(
        Property.id == visit_data.property_id,
        Property.assigned_agent_id == current_user["user_id"]
    ).first()
    
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Property not found or not assigned to you"
        )
        
    new_visit = Visit(
        property_id=visit_data.property_id,
        buyer_id=visit_data.buyer_id,
        visit_date=visit_data.visit_date,
        status="Scheduled",
        agent_id=current_user["user_id"],
        agency_id=current_user["agency_id"]
    )
    
    db.add(new_visit)
    db.commit()
    db.refresh(new_visit)
    
    # Audit log
    log_action(
        db=db,
        action="Visit Scheduled",
        user_id=current_user["user_id"],
        details=f"Visit scheduled for Property ID {prop.id} with Buyer ID {visit_data.buyer_id}"
    )
    
    # Send Notification to Agent & Buyer/Agency
    create_notification(db, current_user["user_id"], f"New physical visit scheduled for '{prop.title}' on {visit_data.visit_date}")
    if current_user["agency_id"]:
        create_notification(db, current_user["agency_id"], f"Physical visit scheduled by agent for '{prop.title}'")
        
    return new_visit


@router.put("/visits/{id}/status")
def update_visit_status(
    id: int,
    status_update: VisitStatusUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_agent_role(current_user)
    
    visit = db.query(Visit).filter(
        Visit.id == id,
        Visit.agent_id == current_user["user_id"]
    ).first()
    
    if not visit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Visit not found or does not belong to you"
        )
        
    old_status = visit.status
    visit.status = status_update.status
    db.commit()
    
    # Audit log
    log_action(
        db=db,
        action="Visit Status Updated",
        user_id=current_user["user_id"],
        details=f"Visit ID {visit.id} status updated from '{old_status}' to '{status_update.status}'"
    )
    
    return {
        "message": "Visit status updated successfully",
        "visit_id": visit.id,
        "status": visit.status
    }


@router.get("/deals")
def get_deals(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_agent_role(current_user)
    
    deals = db.query(SaleDeal).filter(
        SaleDeal.agent_id == current_user["user_id"]
    ).all()
    
    result = []
    for deal in deals:
        prop = db.query(Property).filter(Property.id == deal.property_id).first()
        
        result.append({
            "id": deal.id,
            "property_id": deal.property_id,
            "property_title": prop.title if prop else "Unknown Property",
            "buyer_name": deal.buyer_name,
            "buyer_email": deal.buyer_email,
            "buyer_phone": deal.buyer_phone,
            "buyer_address": deal.buyer_address,
            "sale_price": deal.sale_price,
            "agreed_price": deal.agreed_price,
            "commission_type": deal.commission_type,
            "commission_percentage": deal.commission_percentage,
            "commission_amount": deal.commission_amount,
            "agency_share": deal.agency_share,
            "agent_share": deal.agent_share,
            "agency_share_percentage": deal.agency_share_percentage,
            "agent_share_percentage": deal.agent_share_percentage,
            "deal_status": deal.deal_status,
            "booking_amount": deal.booking_amount,
            "remaining_amount": deal.remaining_amount,
            "sale_date": deal.sale_date,
            "closing_date": deal.closing_date,
            "payment_status": deal.payment_status,
            "notes": deal.notes
        })
        
    return result


@router.post("/deals")
def create_deal(
    deal_data: DealCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_agent_role(current_user)
    
    # Check property belongs/assigned to the agent
    prop = db.query(Property).filter(
        Property.id == deal_data.property_id,
        Property.assigned_agent_id == current_user["user_id"]
    ).first()
    
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Property not found or not assigned to you"
        )
        
    # Commission & Share Calculations
    commission_amount = 0.0
    if deal_data.commission_type == "Percentage":
        pct = deal_data.commission_percentage or 0.0
        commission_amount = deal_data.sale_price * (pct / 100.0)
    else: # Fixed
        commission_amount = deal_data.commission_amount or 0.0
        
    agency_share = commission_amount * (deal_data.agency_share_percentage / 100.0)
    agent_share = commission_amount * (deal_data.agent_share_percentage / 100.0)
    remaining_amount = deal_data.sale_price - deal_data.booking_amount

    new_deal = SaleDeal(
        property_id=deal_data.property_id,
        agent_id=current_user["user_id"],
        agency_id=current_user["agency_id"],
        buyer_name=deal_data.buyer_name,
        buyer_email=deal_data.buyer_email,
        buyer_phone=deal_data.buyer_phone,
        buyer_address=deal_data.buyer_address,
        sale_price=deal_data.sale_price,
        agreed_price=deal_data.agreed_price or deal_data.sale_price,
        commission_type=deal_data.commission_type,
        commission_percentage=deal_data.commission_percentage,
        commission_amount=commission_amount,
        agency_share=agency_share,
        agent_share=agent_share,
        agency_share_percentage=deal_data.agency_share_percentage,
        agent_share_percentage=deal_data.agent_share_percentage,
        deal_status=deal_data.deal_status,
        booking_amount=deal_data.booking_amount,
        remaining_amount=remaining_amount,
        sale_date=datetime.utcnow(),
        closing_date=datetime.utcnow() if deal_data.deal_status == "Completed" else None,
        payment_status=deal_data.payment_status,
        notes=deal_data.notes
    )
    
    db.add(new_deal)
    db.commit()
    db.refresh(new_deal)
    
    # Audit log
    log_action(
        db=db,
        action="Deal Created",
        user_id=current_user["user_id"],
        details=f"Deal ID {new_deal.id} created for property '{prop.title}' in stage '{new_deal.deal_status}' by Agent ID {current_user['user_id']}"
    )
    
    # Generate Notifications
    create_notification(db, current_user["user_id"], f"New deal generated in stage '{new_deal.deal_status}' for property '{prop.title}'")
    if current_user["agency_id"]:
        create_notification(db, current_user["agency_id"], f"Agent created new deal in stage '{new_deal.deal_status}' for property '{prop.title}'")
    
    # Trigger Auto Property Sold Workflow if deal is immediately completed
    if new_deal.deal_status == "Completed":
        trigger_sold_workflow(db, new_deal, prop, current_user["user_id"])
        
    return new_deal


@router.put("/deals/{id}/status")
def update_deal_status(
    id: int,
    status_update: DealStatusUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_agent_role(current_user)
    
    deal = db.query(SaleDeal).filter(
        SaleDeal.id == id,
        SaleDeal.agent_id == current_user["user_id"]
    ).first()
    
    if not deal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deal not found or does not belong to you"
        )
        
    old_status = deal.deal_status
    new_status = status_update.status
    
    deal.deal_status = new_status
    deal.updated_at = datetime.utcnow()
    
    if new_status == "Completed":
        deal.closing_date = datetime.utcnow()
        deal.payment_status = "Completed"
        
    db.commit()
    
    # Audit log
    log_action(
        db=db,
        action="Deal Status Updated",
        user_id=current_user["user_id"],
        details=f"Deal ID {deal.id} status changed from '{old_status}' to '{new_status}' by User ID {current_user['user_id']}"
    )
    
    # Notify status change
    prop = db.query(Property).filter(Property.id == deal.property_id).first()
    prop_title = prop.title if prop else "Unknown Property"
    create_notification(db, current_user["user_id"], f"Deal status for '{prop_title}' updated from '{old_status}' to '{new_status}'")
    if current_user["agency_id"]:
        create_notification(db, current_user["agency_id"], f"Deal status for '{prop_title}' updated to '{new_status}' by agent")
        
    if new_status == "Completed":
        trigger_sold_workflow(db, deal, prop, current_user["user_id"])
        
    return {
        "message": "Deal status updated successfully",
        "deal_id": deal.id,
        "old_status": old_status,
        "new_status": new_status
    }


def trigger_sold_workflow(db: Session, deal: SaleDeal, prop: Property, actor_id: int):
    # 1. Update property status
    if prop:
        prop.status = "sold"
        prop.is_available = False
        db.commit()
        
        # Audit log for sold property
        log_action(
            db=db,
            action="Property Sold",
            user_id=actor_id,
            details=f"Property '{prop.title}' (ID {prop.id}) marked as sold due to Deal ID {deal.id} completion",
            entity_type="property",
            entity_id=prop.id
        )

        # 1b. Automatically track Incentive for the agent
        if deal.agent_id:
            from app.models.incentive import Incentive
            inc_record = Incentive(
                agent_id=deal.agent_id,
                amount=deal.agent_share,
                reason=f"Commission for completed deal on Property ID {prop.id}"
            )
            db.add(inc_record)
            db.commit()

        
        # 2. Trigger Notifications
        # Property Sold Notification
        create_notification(db, actor_id, f"Property '{prop.title}' has been successfully sold!")
        if deal.agency_id:
            create_notification(db, deal.agency_id, f"Property '{prop.title}' has been successfully sold by agent.")
            
        # Commission Generated Notification
        create_notification(db, actor_id, f"Commission of ₹{deal.commission_amount:,.2f} generated for property '{prop.title}'")
        if deal.agency_id:
            create_notification(db, deal.agency_id, f"Commission of ₹{deal.commission_amount:,.2f} generated for property '{prop.title}'")
            
        # Revenue Credited Notification
        create_notification(db, actor_id, f"Revenue Credited: Agent Share of ₹{deal.agent_share:,.2f} has been credited for '{prop.title}'")
        if deal.agency_id:
            create_notification(db, deal.agency_id, f"Revenue Credited: Agency Share of ₹{deal.agency_share:,.2f} has been credited for '{prop.title}'")


@router.get("/dashboard")
def get_dashboard(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_agent_role(current_user)
    
    uid = current_user["user_id"]
    
    assigned_properties = db.query(Property).filter(
        Property.assigned_agent_id == uid
    ).count()
    
    active_leads = db.query(Lead).filter(
        Lead.agent_id == uid,
        Lead.stage.notin_(["Won", "Lost"])
    ).count()
    
    scheduled_visits = db.query(Visit).filter(
        Visit.agent_id == uid,
        Visit.status == "Scheduled"
    ).count()
    
    properties_sold = db.query(SaleDeal).filter(
        SaleDeal.agent_id == uid,
        SaleDeal.deal_status == "Completed"
    ).count()
    
    total_sales_value = db.query(func.sum(SaleDeal.sale_price)).filter(
        SaleDeal.agent_id == uid,
        SaleDeal.deal_status == "Completed"
    ).scalar() or 0.0
    
    commission_earned = db.query(func.sum(SaleDeal.agent_share)).filter(
        SaleDeal.agent_id == uid,
        SaleDeal.deal_status == "Completed"
    ).scalar() or 0.0
    
    # Calculate conversion rate: properties_sold / assigned_properties
    conversion_rate = 0
    if assigned_properties > 0:
        conversion_rate = int(round((properties_sold / assigned_properties) * 100))
        
    return {
        "assigned_properties": assigned_properties,
        "active_leads": active_leads,
        "properties_sold": properties_sold,
        "total_sales_value": total_sales_value,
        "commission_earned": commission_earned,
        "conversion_rate": conversion_rate
    }

# Status tracking router
agents_router = APIRouter(
    prefix="/agents",
    tags=["Agents"]
)

class StatusUpdate(BaseModel):
    status: str

@agents_router.put("/status")
def update_agent_status(
    status_update: StatusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] != "agent":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agents are allowed to update availability status"
        )

    if status_update.status not in ["Available", "Busy", "On Leave", "Inactive"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid availability status. Must be one of: Available, Busy, On Leave, Inactive"
        )

    agent = db.query(User).filter(User.id == current_user["user_id"]).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    old_status = agent.status
    agent.status = status_update.status
    db.commit()
    db.refresh(agent)

    # Audit Trail
    log_action(
        db=db,
        action="Status Updated",
        user_id=current_user["user_id"],
        details=f"Agent availability status updated from '{old_status}' to '{agent.status}'",
        entity_type="agent",
        entity_id=agent.id
    )

    return {"message": "Status updated successfully", "status": agent.status}

