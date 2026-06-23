from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from datetime import datetime
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.incentive import Incentive
from app.models.user import User

router = APIRouter(
    prefix="/incentives",
    tags=["Incentives"]
)

class IncentiveCreate(BaseModel):
    agent_id: int
    amount: float
    reason: str # Commission, Bonus, Performance Incentive

@router.post("")
def create_incentive(
    incentive: IncentiveCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] not in ["agency", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies and admins can award incentives"
        )

    # Validate agent
    agent = db.query(User).filter(
        User.id == incentive.agent_id,
        User.role == "agent"
    ).first()

    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agent not found"
        )

    if current_user["role"] == "agency" and agent.agency_id != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Agent does not belong to your agency"
        )

    new_inc = Incentive(
        agent_id=incentive.agent_id,
        amount=incentive.amount,
        reason=incentive.reason,
        created_at=datetime.utcnow()
    )
    db.add(new_inc)
    db.commit()
    db.refresh(new_inc)

    return new_inc

@router.get("")
def get_incentives(
    agent_id: int = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] == "agent":
        query = db.query(Incentive).filter(Incentive.agent_id == current_user["user_id"])
    elif current_user["role"] == "agency":
        query = db.query(Incentive).join(User, User.id == Incentive.agent_id).filter(
            User.agency_id == current_user["user_id"]
        )
        if agent_id:
            query = query.filter(Incentive.agent_id == agent_id)
    elif current_user["role"] == "admin":
        query = db.query(Incentive)
        if agent_id:
            query = query.filter(Incentive.agent_id == agent_id)
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied"
        )

    incentives = query.order_by(Incentive.created_at.desc()).all()
    total_earned = sum(i.amount for i in incentives)

    # Resolve agent names
    records = []
    for inc in incentives:
        agent = db.query(User).filter(User.id == inc.agent_id).first()
        records.append({
            "id": inc.id,
            "agent_id": inc.agent_id,
            "agent_name": agent.name if agent else "Unknown Agent",
            "amount": inc.amount,
            "reason": inc.reason,
            "created_at": inc.created_at
        })

    return {
        "incentives": records,
        "total_incentives_earned": round(total_earned, 2)
    }
