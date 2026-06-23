from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.note import Note
from app.models.user import User

router = APIRouter(
    prefix="/notes",
    tags=["Notes"]
)

class NoteCreate(BaseModel):
    lead_id: Optional[int] = None
    deal_id: Optional[int] = None
    property_id: Optional[int] = None
    content: str

@router.post("")
def create_note(
    note: NoteCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] not in ["agent", "agency", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agents, agencies, or admins can write notes"
        )

    new_note = Note(
        agent_id=current_user["user_id"],
        lead_id=note.lead_id,
        deal_id=note.deal_id,
        property_id=note.property_id,
        content=note.content,
        created_at=datetime.utcnow()
    )
    db.add(new_note)
    db.commit()
    db.refresh(new_note)
    
    return {
        "id": new_note.id,
        "agent_id": new_note.agent_id,
        "lead_id": new_note.lead_id,
        "deal_id": new_note.deal_id,
        "property_id": new_note.property_id,
        "content": new_note.content,
        "created_at": new_note.created_at
    }


@router.get("")
def get_notes(
    lead_id: Optional[int] = None,
    deal_id: Optional[int] = None,
    property_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(Note)

    if lead_id is not None:
        query = query.filter(Note.lead_id == lead_id)
    if deal_id is not None:
        query = query.filter(Note.deal_id == deal_id)
    if property_id is not None:
        query = query.filter(Note.property_id == property_id)

    notes = query.order_by(Note.created_at.desc()).all()

    results = []
    for n in notes:
        author = db.query(User).filter(User.id == n.agent_id).first()
        results.append({
            "id": n.id,
            "agent_id": n.agent_id,
            "agent_name": author.name if author else "Unknown",
            "lead_id": n.lead_id,
            "deal_id": n.deal_id,
            "property_id": n.property_id,
            "content": n.content,
            "created_at": n.created_at
        })

    return results
