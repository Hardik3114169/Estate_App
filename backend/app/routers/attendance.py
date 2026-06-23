from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.attendance import AgentAttendance
from app.models.user import User

router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"]
)

class Coordinates(BaseModel):
    latitude: float
    longitude: float

@router.post("/checkin")
def checkin(
    coords: Coordinates,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] != "agent":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agents can check in"
        )

    # Check for active check-in
    active = db.query(AgentAttendance).filter(
        AgentAttendance.agent_id == current_user["user_id"],
        AgentAttendance.check_out_time == None
    ).first()

    if active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You are already checked in. Please check out first."
        )

    new_attendance = AgentAttendance(
        agent_id=current_user["user_id"],
        latitude=coords.latitude,
        longitude=coords.longitude,
        check_in_time=datetime.utcnow()
    )
    db.add(new_attendance)
    db.commit()
    db.refresh(new_attendance)

    return {
        "message": "Checked in successfully",
        "attendance": {
            "id": new_attendance.id,
            "agent_id": new_attendance.agent_id,
            "latitude": new_attendance.latitude,
            "longitude": new_attendance.longitude,
            "check_in_time": new_attendance.check_in_time,
            "check_out_time": new_attendance.check_out_time
        }
    }

@router.post("/checkout")
def checkout(
    coords: Coordinates,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] != "agent":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agents can check out"
        )

    # Find active check-in
    active = db.query(AgentAttendance).filter(
        AgentAttendance.agent_id == current_user["user_id"],
        AgentAttendance.check_out_time == None
    ).first()

    if not active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must check in before checking out."
        )

    active.check_out_time = datetime.utcnow()
    db.commit()
    db.refresh(active)

    # Calculate duration
    duration = active.check_out_time - active.check_in_time
    hours = duration.total_seconds() / 3600.0

    return {
        "message": "Checked out successfully",
        "duration_hours": round(hours, 2),
        "attendance": {
            "id": active.id,
            "agent_id": active.agent_id,
            "latitude": active.latitude,
            "longitude": active.longitude,
            "check_in_time": active.check_in_time,
            "check_out_time": active.check_out_time
        }
    }


@router.get("/history")
def get_attendance_history(
    agent_id: int = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Agents see their own history
    if current_user["role"] == "agent":
        history = db.query(AgentAttendance).filter(
            AgentAttendance.agent_id == current_user["user_id"]
        ).order_by(AgentAttendance.check_in_time.desc()).all()
    # Agencies see their agents' history
    elif current_user["role"] == "agency":
        query = db.query(AgentAttendance).join(User, User.id == AgentAttendance.agent_id).filter(
            User.agency_id == current_user["user_id"]
        )
        if agent_id:
            query = query.filter(AgentAttendance.agent_id == agent_id)
        history = query.order_by(AgentAttendance.check_in_time.desc()).all()
    # Admin sees everything
    elif current_user["role"] == "admin":
        query = db.query(AgentAttendance)
        if agent_id:
            query = query.filter(AgentAttendance.agent_id == agent_id)
        history = query.order_by(AgentAttendance.check_in_time.desc()).all()
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied"
        )

    # Calculate total working hours
    total_hours = 0.0
    records = []
    for h in history:
        hours = 0.0
        if h.check_out_time:
            duration = h.check_out_time - h.check_in_time
            hours = duration.total_seconds() / 3600.0
            total_hours += hours

        # Resolve agent details
        agent = db.query(User).filter(User.id == h.agent_id).first()
        records.append({
            "id": h.id,
            "agent_id": h.agent_id,
            "agent_name": agent.name if agent else "Unknown Agent",
            "latitude": h.latitude,
            "longitude": h.longitude,
            "check_in_time": h.check_in_time,
            "check_out_time": h.check_out_time,
            "hours": round(hours, 2)
        })

    return {
        "history": records,
        "total_working_hours": round(total_hours, 2)
    }
