from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.lead import Lead
from app.models.user import User
from app.utils.audit import log_action
from app.utils.notification import create_notification

router = APIRouter(
    prefix="/leads",
    tags=["Leads"]
)

class LeadAssignment(BaseModel):
    lead_id: int
    agent_id: int

@router.post("/assign")
def assign_lead(
    assignment: LeadAssignment,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies are allowed to assign leads"
        )

    # Find the lead
    lead = db.query(Lead).filter(Lead.id == assignment.lead_id).first()
    if not lead:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lead not found"
        )

    # Check lead ownership
    if lead.agency_id != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Lead does not belong to your agency"
        )

    # Find the agent
    agent = db.query(User).filter(
        User.id == assignment.agent_id,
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

    # Update assignment
    lead.agent_id = assignment.agent_id
    db.commit()

    # Generate Notification to Agent
    create_notification(
        db=db,
        user_id=assignment.agent_id,
        message=f"New Lead Assigned: You have been assigned Lead ID {lead.id}"
    )

    # Log action
    log_action(
        db=db,
        action="Lead Assigned",
        user_id=current_user["user_id"],
        details=f"Lead ID {lead.id} assigned to Agent '{agent.name}' (ID {assignment.agent_id})",
        entity_type="lead",
        entity_id=lead.id
    )

    return {"message": "Lead assigned successfully", "lead_id": lead.id, "agent_id": lead.agent_id}
