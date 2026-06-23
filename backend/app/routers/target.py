from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from datetime import datetime
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.target import AgentTarget
from app.models.deal import SaleDeal
from app.models.lead import Lead
from app.models.user import User

router = APIRouter(
    prefix="/targets",
    tags=["Targets"]
)

class TargetCreate(BaseModel):
    agent_id: int
    target_type: str # properties_sold, revenue, lead_conversion
    target_value: float
    start_date: datetime
    end_date: datetime

@router.post("")
def create_target(
    target: TargetCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies can set targets"
        )

    # Validate agent
    agent = db.query(User).filter(
        User.id == target.agent_id,
        User.role == "agent"
    ).first()

    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agent not found"
        )

    if agent.agency_id != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Agent does not belong to your agency"
        )

    new_target = AgentTarget(
        agency_id=current_user["user_id"],
        agent_id=target.agent_id,
        target_type=target.target_type,
        target_value=target.target_value,
        start_date=target.start_date,
        end_date=target.end_date
    )
    db.add(new_target)
    db.commit()
    db.refresh(new_target)

    return {
        "id": new_target.id,
        "agency_id": new_target.agency_id,
        "agent_id": new_target.agent_id,
        "target_type": new_target.target_type,
        "target_value": new_target.target_value,
        "start_date": new_target.start_date,
        "end_date": new_target.end_date
    }


@router.get("")
def get_targets_progress(
    agent_id: int = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Filter targets based on user role
    if current_user["role"] == "agent":
        targets = db.query(AgentTarget).filter(AgentTarget.agent_id == current_user["user_id"]).all()
    elif current_user["role"] == "agency":
        query = db.query(AgentTarget).filter(AgentTarget.agency_id == current_user["user_id"])
        if agent_id:
            query = query.filter(AgentTarget.agent_id == agent_id)
        targets = query.all()
    elif current_user["role"] == "admin":
        query = db.query(AgentTarget)
        if agent_id:
            query = query.filter(AgentTarget.agent_id == agent_id)
        targets = query.all()
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied"
        )

    results = []
    for target in targets:
        current_value = 0.0

        if target.target_type == "properties_sold":
            current_value = db.query(SaleDeal).filter(
                SaleDeal.agent_id == target.agent_id,
                SaleDeal.deal_status == "Completed",
                SaleDeal.closing_date >= target.start_date,
                SaleDeal.closing_date <= target.end_date
            ).count()

        elif target.target_type == "revenue":
            val = db.query(func.sum(SaleDeal.sale_price)).filter(
                SaleDeal.agent_id == target.agent_id,
                SaleDeal.deal_status == "Completed",
                SaleDeal.closing_date >= target.start_date,
                SaleDeal.closing_date <= target.end_date
            ).scalar()
            current_value = float(val) if val is not None else 0.0

        elif target.target_type == "lead_conversion":
            # Conversion rate of leads assigned & closed in this period
            total_leads = db.query(Lead).filter(
                Lead.agent_id == target.agent_id,
                Lead.created_at >= target.start_date,
                Lead.created_at <= target.end_date
            ).count()

            won_leads = db.query(Lead).filter(
                Lead.agent_id == target.agent_id,
                Lead.stage == "Won",
                Lead.created_at >= target.start_date,
                Lead.created_at <= target.end_date
            ).count()

            current_value = (won_leads / total_leads * 100.0) if total_leads > 0 else 0.0

        # Calculate progress %
        progress = 0.0
        if target.target_value > 0:
            progress = (current_value / target.target_value) * 100.0

        agent = db.query(User).filter(User.id == target.agent_id).first()

        results.append({
            "id": target.id,
            "agent_id": target.agent_id,
            "agent_name": agent.name if agent else "Unknown Agent",
            "target_type": target.target_type,
            "target_value": target.target_value,
            "current_value": round(current_value, 2),
            "progress_percentage": round(progress, 2),
            "start_date": target.start_date,
            "end_date": target.end_date
        })

    return results
