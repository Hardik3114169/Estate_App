from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List
from pydantic import BaseModel, EmailStr
from datetime import datetime

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.models.property import Property
from app.models.lead import Lead
from app.models.deal import SaleDeal
from app.models.audit_log import AuditLog
from app.utils.auth import hash_password
from app.utils.audit import log_action
from app.utils.notification import create_notification

router = APIRouter(
    prefix="/agency",
    tags=["Agency"]
)

# Schemas
class AgentCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: str

class AgentUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    password: Optional[str] = None

class PropertyAssign(BaseModel):
    property_id: int
    agent_id: Optional[int] = None

class AgencyDealUpdate(BaseModel):
    buyer_name: Optional[str] = None
    buyer_email: Optional[str] = None
    buyer_phone: Optional[str] = None
    buyer_address: Optional[str] = None
    sale_price: Optional[float] = None
    agreed_price: Optional[float] = None
    commission_type: Optional[str] = None
    commission_percentage: Optional[float] = None
    commission_amount: Optional[float] = None
    agency_share_percentage: Optional[float] = None
    agent_share_percentage: Optional[float] = None
    booking_amount: Optional[float] = None
    payment_status: Optional[str] = None
    notes: Optional[str] = None

class DealStatusUpdate(BaseModel):
    status: str


@router.post("/agents")
def create_agent(
    agent_data: AgentCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies are allowed to create agents"
        )
        
    existing_user = db.query(User).filter(User.email == agent_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already exists"
        )
        
    new_agent = User(
        name=agent_data.name,
        email=agent_data.email,
        password=hash_password(agent_data.password),
        phone=agent_data.phone,
        role="agent",
        is_active=True,
        agency_id=current_user["user_id"],
        created_by_agency_id=current_user["user_id"]
    )
    
    db.add(new_agent)
    db.commit()
    db.refresh(new_agent)
    
    # Audit trail
    log_action(
        db=db,
        action="Agent Created",
        user_id=current_user["user_id"],
        details=f"Agent '{new_agent.name}' (ID {new_agent.id}) registered by Agency ID {current_user['user_id']}"
    )
    
    return {
        "id": new_agent.id,
        "name": new_agent.name,
        "email": new_agent.email,
        "phone": new_agent.phone,
        "role": new_agent.role,
        "agency_id": new_agent.agency_id
    }


@router.get("/agents")
def get_agents(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies can view their agents"
        )
        
    query = db.query(User).filter(
        User.agency_id == current_user["user_id"],
        User.role == "agent"
    )
    if status:
        query = query.filter(User.status == status)
        
    agents = query.all()
    
    return [
        {
            "id": agent.id,
            "name": agent.name,
            "email": agent.email,
            "phone": agent.phone,
            "is_active": agent.is_active,
            "status": agent.status
        }
        for agent in agents
    ]



@router.put("/agents/{id}")
def update_agent(
    id: int,
    agent_update: AgentUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies are allowed to update agents"
        )
        
    agent = db.query(User).filter(
        User.id == id,
        User.agency_id == current_user["user_id"],
        User.role == "agent"
    ).first()
    
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agent not found under your agency"
        )
        
    if agent_update.name is not None:
        agent.name = agent_update.name
    if agent_update.email is not None:
        # Check uniqueness if email changing
        if agent_update.email != agent.email:
            existing = db.query(User).filter(User.email == agent_update.email).first()
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already in use"
                )
        agent.email = agent_update.email
    if agent_update.phone is not None:
        agent.phone = agent_update.phone
    if agent_update.password is not None:
        agent.password = hash_password(agent_update.password)
        
    db.commit()
    
    # Audit trail
    log_action(
        db=db,
        action="Agent Updated",
        user_id=current_user["user_id"],
        details=f"Agent ID {agent.id} details updated by Agency ID {current_user['user_id']}"
    )
    
    return agent


@router.delete("/agents/{id}")
def deactivate_agent(
    id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies are allowed to deactivate agents"
        )
        
    agent = db.query(User).filter(
        User.id == id,
        User.agency_id == current_user["user_id"],
        User.role == "agent"
    ).first()
    
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agent not found under your agency"
        )
        
    agent.is_active = False
    db.commit()
    
    # Audit trail
    log_action(
        db=db,
        action="Agent Deactivated",
        user_id=current_user["user_id"],
        details=f"Agent '{agent.name}' (ID {agent.id}) soft-deleted/deactivated by Agency ID {current_user['user_id']}"
    )
    
    return {"message": f"Agent {agent.name} deactivated successfully"}


@router.get("/properties")
def get_properties(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies can view agency properties"
        )
        
    properties = db.query(Property).filter(
        Property.owner_id == current_user["user_id"]
    ).all()
    
    result = []
    for prop in properties:
        agent = None
        if prop.assigned_agent_id:
            agent = db.query(User).filter(
                User.id == prop.assigned_agent_id,
                User.role == "agent",
                User.agency_id == current_user["user_id"]
            ).first()
            
        result.append({
            "id": prop.id,
            "title": prop.title,
            "description": prop.description,
            "price": prop.price,
            "city": prop.city,
            "locality": prop.locality,
            "property_type": prop.property_type,
            "status": prop.status,
            "is_approved": prop.is_approved,
            "is_available": prop.is_available,
            "assigned_agent_id": prop.assigned_agent_id,
            "agent_name": agent.name if agent else None,
            "agent_email": agent.email if agent else None
        })
        
    return result


@router.post("/properties/assign")
def assign_property(
    assignment: PropertyAssign,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies can perform property assignment"
        )
        
    # 1. Retrieve the property
    property = db.query(Property).filter(Property.id == assignment.property_id).first()
    if not property:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )
        
    # 2. Check property ownership (Must ONLY assign its own properties)
    # property.agency_id == current_agency.id -> here owner_id represents the agency user
    if property.owner_id != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot assign properties belonging to another seller or agency"
        )
        
    # 3. Check agent validation if assignment is requested
    agent = None
    if assignment.agent_id is not None:
        agent = db.query(User).filter(User.id == assignment.agent_id).first()
        if not agent:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Agent not found"
            )
            
        # Enforce agent.agency_id == current_agency.id
        if agent.role != "agent" or agent.agency_id != current_user["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_430_NOT_FOUND if hasattr(status, "HTTP_430_NOT_FOUND") else 403,
                detail="You can only assign properties to agents belonging to your agency"
            )
            
    property.assigned_agent_id = assignment.agent_id
    db.commit()
    
    # Audit log
    agent_name = agent.name if agent else "None"
    log_action(
        db=db,
        action="Property Assigned",
        user_id=current_user["user_id"],
        details=f"Property '{property.title}' (ID {property.id}) assigned to Agent '{agent_name}' (ID {assignment.agent_id}) by Agency {current_user['user_id']}"
    )
    
    # Generate Notification to Agent
    if assignment.agent_id:
        create_notification(db, assignment.agent_id, f"New Property Assigned: A new property '{property.title}' has been assigned to you by your agency.")
        
    return {
        "message": "Property assignment updated successfully",
        "property_id": property.id,
        "assigned_agent_id": property.assigned_agent_id
    }


@router.get("/dashboard")
def get_dashboard(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies are allowed to view agency dashboard"
        )
        
    agency_id = current_user["user_id"]
    
    total_agents = db.query(User).filter(User.agency_id == agency_id, User.role == "agent").count()
    active_agents = db.query(User).filter(User.agency_id == agency_id, User.role == "agent", User.is_active == True).count()
    inactive_agents = total_agents - active_agents
    
    assigned_properties = db.query(Property).filter(
        Property.owner_id == agency_id,
        Property.assigned_agent_id != None
    ).count()
    
    active_leads = db.query(Lead).filter(
        Lead.agency_id == agency_id,
        Lead.stage.notin_(["Won", "Lost"])
    ).count()
    
    # New dashboard calculations using SaleDeal
    now = datetime.utcnow()
    completed_deals = db.query(SaleDeal).filter(
        SaleDeal.agency_id == agency_id,
        SaleDeal.deal_status == "Completed"
    ).all()
    
    properties_sold = len(completed_deals)
    monthly_sales = sum(d.sale_price for d in completed_deals if d.closing_date and d.closing_date.year == now.year and d.closing_date.month == now.month)
    yearly_sales = sum(d.sale_price for d in completed_deals if d.closing_date and d.closing_date.year == now.year)
    agency_commission = sum(d.agency_share for d in completed_deals)
    
    active_deals = db.query(SaleDeal).filter(
        SaleDeal.agency_id == agency_id,
        SaleDeal.deal_status.notin_(["Completed", "Cancelled"])
    ).count()
    
    return {
        "total_agents": total_agents,
        "active_agents": active_agents,
        "inactive_agents": inactive_agents,
        "assigned_properties": assigned_properties,
        "active_leads": active_leads,
        "properties_sold": properties_sold,
        "monthly_sales": monthly_sales,
        "yearly_sales": yearly_sales,
        "agency_commission": agency_commission,
        "active_deals": active_deals
    }


@router.get("/top-agents")
def get_top_agents(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies are allowed to view reports"
        )
        
    agency_id = current_user["user_id"]
    agents = db.query(User).filter(User.agency_id == agency_id, User.role == "agent").all()
    
    result = []
    for agent in agents:
        closed_deals = db.query(SaleDeal).filter(
            SaleDeal.agent_id == agent.id,
            SaleDeal.deal_status == "Completed"
        ).count()
        
        revenue_generated = db.query(func.sum(SaleDeal.sale_price)).filter(
            SaleDeal.agent_id == agent.id,
            SaleDeal.deal_status == "Completed"
        ).scalar() or 0.0
        
        commission_earned = db.query(func.sum(SaleDeal.commission_amount)).filter(
            SaleDeal.agent_id == agent.id,
            SaleDeal.deal_status == "Completed"
        ).scalar() or 0.0
        
        result.append({
            "agent_name": agent.name,
            "closed_deals": closed_deals,
            "revenue_generated": revenue_generated,
            "commission_earned": commission_earned
        })
        
    # Sort by performance (closed_deals desc, revenue_generated desc)
    result.sort(key=lambda x: (x["closed_deals"], x["revenue_generated"]), reverse=True)
    
    return result


@router.get("/leads")
def get_leads(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies can view agency leads"
        )
        
    agency_id = current_user["user_id"]
    leads = db.query(Lead).filter(Lead.agency_id == agency_id).all()
    
    result = []
    for lead in leads:
        prop = db.query(Property).filter(Property.id == lead.property_id).first()
        buyer = db.query(User).filter(User.id == lead.buyer_id).first()
        agent = db.query(User).filter(User.id == lead.agent_id).first()
        
        result.append({
            "id": lead.id,
            "property_title": prop.title if prop else "Unknown Property",
            "buyer_name": buyer.name if buyer else "Inquirer",
            "agent_name": agent.name if agent else "Unassigned",
            "message": lead.message,
            "stage": lead.stage,
            "created_at": lead.created_at
        })
        
    return result


@router.get("/audit-logs")
def get_audit_logs(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies can view audit logs"
        )
    
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(100).all()
    
    result = []
    for log in logs:
        user = db.query(User).filter(User.id == log.user_id).first()
        result.append({
            "id": log.id,
            "action": log.action,
            "user_name": user.name if user else "System",
            "details": log.details,
            "timestamp": log.timestamp
        })
    return result


@router.get("/deals")
def get_agency_deals(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(status_code=403, detail="Only agencies can view agency deals")
        
    deals = db.query(SaleDeal).filter(SaleDeal.agency_id == current_user["user_id"]).all()
    result = []
    for deal in deals:
        prop = db.query(Property).filter(Property.id == deal.property_id).first()
        agent = db.query(User).filter(User.id == deal.agent_id).first()
        result.append({
            "id": deal.id,
            "property_id": deal.property_id,
            "property_title": prop.title if prop else "Unknown Property",
            "agent_id": deal.agent_id,
            "agent_name": agent.name if agent else "N/A",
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


@router.put("/deals/{id}")
def update_agency_deal(
    id: int,
    deal_update: AgencyDealUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(status_code=403, detail="Only agencies can update deals")
        
    deal = db.query(SaleDeal).filter(SaleDeal.id == id, SaleDeal.agency_id == current_user["user_id"]).first()
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
        
    if deal_update.buyer_name is not None: deal.buyer_name = deal_update.buyer_name
    if deal_update.buyer_email is not None: deal.buyer_email = deal_update.buyer_email
    if deal_update.buyer_phone is not None: deal.buyer_phone = deal_update.buyer_phone
    if deal_update.buyer_address is not None: deal.buyer_address = deal_update.buyer_address
    if deal_update.sale_price is not None: deal.sale_price = deal_update.sale_price
    if deal_update.agreed_price is not None: deal.agreed_price = deal_update.agreed_price
    if deal_update.commission_type is not None: deal.commission_type = deal_update.commission_type
    if deal_update.commission_percentage is not None: deal.commission_percentage = deal_update.commission_percentage
    if deal_update.commission_amount is not None: deal.commission_amount = deal_update.commission_amount
    if deal_update.agency_share_percentage is not None: deal.agency_share_percentage = deal_update.agency_share_percentage
    if deal_update.agent_share_percentage is not None: deal.agent_share_percentage = deal_update.agent_share_percentage
    if deal_update.booking_amount is not None: deal.booking_amount = deal_update.booking_amount
    if deal_update.payment_status is not None: deal.payment_status = deal_update.payment_status
    if deal_update.notes is not None: deal.notes = deal_update.notes

    # Recalculate
    if deal.commission_type == "Percentage":
        pct = deal.commission_percentage or 0.0
        deal.commission_amount = deal.sale_price * (pct / 100.0)
    
    deal.agency_share = deal.commission_amount * (deal.agency_share_percentage / 100.0)
    deal.agent_share = deal.commission_amount * (deal.agent_share_percentage / 100.0)
    deal.remaining_amount = deal.sale_price - deal.booking_amount
    deal.updated_at = datetime.utcnow()
    
    db.commit()
    
    # Audit log
    log_action(
        db=db,
        action="Commission Updated",
        user_id=current_user["user_id"],
        details=f"Deal ID {deal.id} commission/split settings updated by Agency ID {current_user['user_id']}"
    )
    
    return deal


@router.put("/deals/{id}/status")
def update_agency_deal_status(
    id: int,
    status_update: DealStatusUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(status_code=403, detail="Only agencies can update deal status")
        
    deal = db.query(SaleDeal).filter(SaleDeal.id == id, SaleDeal.agency_id == current_user["user_id"]).first()
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
        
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
        details=f"Deal ID {deal.id} status updated from '{old_status}' to '{new_status}' by Agency ID {current_user['user_id']}"
    )
    
    # Notify status change
    prop = db.query(Property).filter(Property.id == deal.property_id).first()
    prop_title = prop.title if prop else "Unknown Property"
    
    # Notify Agency & Agent
    create_notification(db, current_user["user_id"], f"Deal status for '{prop_title}' updated from '{old_status}' to '{new_status}'")
    if deal.agent_id:
        create_notification(db, deal.agent_id, f"Deal status for '{prop_title}' updated to '{new_status}' by agency")
        
    if new_status == "Completed":
        from app.routers.agent import trigger_sold_workflow
        trigger_sold_workflow(db, deal, prop, current_user["user_id"])
        
    return {
        "message": "Deal status updated successfully",
        "deal_id": deal.id,
        "old_status": old_status,
        "new_status": new_status
    }
