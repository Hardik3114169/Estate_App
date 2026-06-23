from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from typing import List, Optional

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.models.property import Property
from app.models.lead import Lead
from app.models.deal import SaleDeal
from app.models.inquiry import Inquiry
from app.models.visit import Visit

router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)

# ── Detail List Endpoints ──────────────────────────────────────────────────────

@router.get("/details/users")
def get_all_users(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_admin_role(current_user)
    users = db.query(User).order_by(User.id).all()
    return [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "phone": getattr(u, "phone", None),
            "is_active": getattr(u, "is_active", True),
            "agency_id": getattr(u, "agency_id", None),
        }
        for u in users
    ]

@router.get("/details/properties")
def get_all_properties(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_admin_role(current_user)
    props = db.query(Property).order_by(Property.id).all()
    result = []
    for p in props:
        owner = db.query(User).filter(User.id == p.owner_id).first()
        result.append({
            "id": p.id,
            "title": p.title,
            "city": p.city,
            "locality": p.locality,
            "property_type": p.property_type,
            "price": p.price,
            "status": p.status,
            "is_approved": p.is_approved,
            "is_available": getattr(p, "is_available", True),
            "owner_name": owner.name if owner else "Unknown",
            "owner_role": owner.role if owner else "N/A",
        })
    return result

@router.get("/details/inquiries")
def get_all_inquiries(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_admin_role(current_user)
    inquiries = db.query(Inquiry).order_by(Inquiry.id.desc()).all()
    result = []
    for inq in inquiries:
        buyer = db.query(User).filter(User.id == inq.buyer_id).first()
        prop = db.query(Property).filter(Property.id == inq.property_id).first()
        result.append({
            "id": inq.id,
            "buyer_name": buyer.name if buyer else "Unknown",
            "buyer_email": buyer.email if buyer else "N/A",
            "property_title": prop.title if prop else "Unknown Property",
            "message": inq.message,
            "status": getattr(inq, "status", "pending"),
            "created_at": str(inq.created_at) if hasattr(inq, "created_at") else "",
        })
    return result

@router.get("/details/visits")
def get_all_visits(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_admin_role(current_user)
    visits = db.query(Visit).order_by(Visit.id.desc()).all()
    result = []
    for v in visits:
        buyer = db.query(User).filter(User.id == v.buyer_id).first()
        prop = db.query(Property).filter(Property.id == v.property_id).first()
        result.append({
            "id": v.id,
            "buyer_name": buyer.name if buyer else "Unknown",
            "property_title": prop.title if prop else "Unknown Property",
            "visit_date": str(v.visit_date) if v.visit_date else "N/A",
            "status": getattr(v, "status", "Scheduled"),
        })
    return result

@router.get("/details/agencies")
def get_all_agencies(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_admin_role(current_user)
    agencies = db.query(User).filter(User.role == "agency").order_by(User.id).all()
    result = []
    for ag in agencies:
        agent_count = db.query(User).filter(User.agency_id == ag.id, User.role == "agent").count()
        prop_count = db.query(Property).filter(Property.owner_id == ag.id).count()
        deal_count = db.query(SaleDeal).filter(SaleDeal.agency_id == ag.id, SaleDeal.deal_status == "Completed").count()
        total_revenue = db.query(func.sum(SaleDeal.sale_price)).filter(
            SaleDeal.agency_id == ag.id, SaleDeal.deal_status == "Completed"
        ).scalar() or 0.0
        result.append({
            "id": ag.id,
            "name": ag.name,
            "email": ag.email,
            "phone": getattr(ag, "phone", None),
            "agents": agent_count,
            "properties": prop_count,
            "deals_closed": deal_count,
            "total_revenue": total_revenue,
        })
    return result

@router.get("/details/agents")
def get_all_agents(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_admin_role(current_user)
    agents = db.query(User).filter(User.role == "agent").order_by(User.id).all()
    result = []
    for ag in agents:
        agency = db.query(User).filter(User.id == ag.agency_id).first() if ag.agency_id else None
        deals = db.query(SaleDeal).filter(SaleDeal.agent_id == ag.id, SaleDeal.deal_status == "Completed").count()
        commission = db.query(func.sum(SaleDeal.agent_share)).filter(
            SaleDeal.agent_id == ag.id, SaleDeal.deal_status == "Completed"
        ).scalar() or 0.0
        result.append({
            "id": ag.id,
            "name": ag.name,
            "email": ag.email,
            "phone": getattr(ag, "phone", None),
            "is_active": getattr(ag, "is_active", True),
            "agency_name": agency.name if agency else "Independent",
            "deals_closed": deals,
            "commission_earned": commission,
        })
    return result

# Helpers
def enforce_admin_role(user):
    if user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators are allowed to access this resource"
        )

@router.get("/sales-dashboard")
def get_sales_dashboard(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    enforce_admin_role(current_user)
    
    # 1. Basic Stats
    total_sales = db.query(func.sum(SaleDeal.sale_price)).filter(
        SaleDeal.deal_status == "Completed"
    ).scalar() or 0.0
    
    total_sold_properties = db.query(Property).filter(
        Property.status == "sold"
    ).count()
    
    total_commission = db.query(func.sum(SaleDeal.commission_amount)).filter(
        SaleDeal.deal_status == "Completed"
    ).scalar() or 0.0
    
    total_agencies = db.query(User).filter(
        User.role == "agency"
    ).count()
    
    total_agents = db.query(User).filter(
        User.role == "agent"
    ).count()
    
    # 2. Leads stages
    stages = ["New", "Contacted", "Visit Scheduled", "Negotiation", "Offer Sent", "Offer Accepted", "Won", "Lost"]
    leads_by_stage = {}
    for stage in stages:
        leads_by_stage[stage] = db.query(Lead).filter(Lead.stage == stage).count()
        
    # Lead Conversion rate %
    total_leads = db.query(Lead).count()
    won_leads = db.query(Lead).filter(Lead.stage == "Won").count()
    # Alternatively won leads can be Completed deals
    completed_deals_count = db.query(SaleDeal).filter(SaleDeal.deal_status == "Completed").count()
    
    lead_conversion_rate = 0.0
    if total_leads > 0:
        lead_conversion_rate = round((max(won_leads, completed_deals_count) / total_leads) * 100.0, 2)
        
    # 3. Property status distribution
    statuses = ["available", "reserved", "under negotiation", "sold", "rented"]
    property_status_distribution = {}
    for s in statuses:
        property_status_distribution[s] = db.query(Property).filter(Property.status == s).count()
        
    # 4. Monthly Revenue & Monthly Sold Properties (current year)
    months_short = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    monthly_rev_dict = {m: 0.0 for m in months_short}
    monthly_cnt_dict = {m: 0 for m in months_short}
    
    now = datetime.utcnow()
    completed_deals = db.query(SaleDeal).filter(SaleDeal.deal_status == "Completed").all()
    for deal in completed_deals:
        ref_date = deal.closing_date or deal.sale_date or deal.created_at
        if ref_date and ref_date.year == now.year:
            m_str = months_short[ref_date.month - 1]
            monthly_rev_dict[m_str] += deal.sale_price
            monthly_cnt_dict[m_str] += 1
            
    monthly_revenue = [{"month": m, "revenue": r} for m, r in monthly_rev_dict.items()]
    monthly_sold_properties = [{"month": m, "count": c} for m, c in monthly_cnt_dict.items()]
    
    # 5. Top Agents
    agent_sales = {}
    for deal in completed_deals:
        if deal.agent_id:
            agent_sales[deal.agent_id] = agent_sales.get(deal.agent_id, 0.0) + deal.sale_price
            
    top_agents_list = []
    for agent_id, sales in agent_sales.items():
        agent_user = db.query(User).filter(User.id == agent_id).first()
        if agent_user:
            top_agents_list.append({"agent": agent_user.name, "sales": sales})
    top_agents_list.sort(key=lambda x: x["sales"], reverse=True)
    top_agents = top_agents_list[:10]
    
    # 6. Top Agencies
    agency_sales = {}
    for deal in completed_deals:
        if deal.agency_id:
            agency_sales[deal.agency_id] = agency_sales.get(deal.agency_id, 0.0) + deal.sale_price
            
    top_agencies_list = []
    for agency_id, sales in agency_sales.items():
        agency_user = db.query(User).filter(User.id == agency_id).first()
        if agency_user:
            top_agencies_list.append({"agency": agency_user.name, "sales": sales})
    top_agencies_list.sort(key=lambda x: x["sales"], reverse=True)
    top_agencies = top_agencies_list[:10]
    
    return {
        "total_sales": total_sales,
        "total_sold_properties": total_sold_properties,
        "total_commission": total_commission,
        "total_agencies": total_agencies,
        "total_agents": total_agents,
        "leads_by_stage": leads_by_stage,
        "lead_conversion_rate": lead_conversion_rate,
        "property_status_distribution": property_status_distribution,
        "monthly_revenue": monthly_revenue,
        "monthly_sold_properties": monthly_sold_properties,
        "top_agents": top_agents,
        "top_agencies": top_agencies
    }

@router.get("/sales/history")
def get_sales_history(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    role = current_user["role"]
    if role not in ["admin", "agency", "agent"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin, agency, and agents can view sales history"
        )
        
    query = db.query(SaleDeal).filter(SaleDeal.deal_status == "Completed")
    if role == "agent":
        query = query.filter(SaleDeal.agent_id == current_user["user_id"])
    elif role == "agency":
        query = query.filter(SaleDeal.agency_id == current_user["user_id"])
        
    deals = query.order_by(SaleDeal.closing_date.desc()).all()
    result = []
    for deal in deals:
        prop = db.query(Property).filter(Property.id == deal.property_id).first()
        agent = db.query(User).filter(User.id == deal.agent_id).first()
        agency = db.query(User).filter(User.id == deal.agency_id).first()
        
        result.append({
            "id": deal.id,
            "property": {
                "id": prop.id if prop else None,
                "title": prop.title if prop else "Unknown Property",
                "price": prop.price if prop else 0.0,
                "locality": prop.locality if prop else "",
                "city": prop.city if prop else "",
                "property_type": prop.property_type if prop else ""
            } if prop else None,
            "buyer": {
                "name": deal.buyer_name,
                "email": deal.buyer_email,
                "phone": deal.buyer_phone,
                "address": deal.buyer_address
            },
            "sale_price": deal.sale_price,
            "agreed_price": deal.agreed_price,
            "agent": {
                "id": agent.id if agent else None,
                "name": agent.name if agent else "N/A",
                "email": agent.email if agent else ""
            } if agent else None,
            "agency": {
                "id": agency.id if agency else None,
                "name": agency.name if agency else "N/A",
                "email": agency.email if agency else ""
            } if agency else None,
            "commission": {
                "type": deal.commission_type,
                "percentage": deal.commission_percentage,
                "amount": deal.commission_amount,
                "agency_share": deal.agency_share,
                "agent_share": deal.agent_share
            },
            "closing_date": deal.closing_date
        })
    return result
