from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.task import Task
from app.models.user import User

router = APIRouter(
    prefix="/tasks",
    tags=["Tasks"]
)

class TaskCreate(BaseModel):
    agent_id: int
    title: str
    description: Optional[str] = None
    due_date: Optional[datetime] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None # Pending, In Progress, Completed
    due_date: Optional[datetime] = None

@router.post("")
def create_task(
    task: TaskCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] != "agency":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies can assign tasks"
        )

    # Validate agent
    agent = db.query(User).filter(
        User.id == task.agent_id,
        User.role == "agent"
    ).first()

    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    if agent.agency_id != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Agent does not belong to your agency")

    new_task = Task(
        agency_id=current_user["user_id"],
        agent_id=task.agent_id,
        title=task.title,
        description=task.description,
        status="Pending",
        due_date=task.due_date,
        created_at=datetime.utcnow()
    )
    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    # Notify agent
    from app.utils.notification import create_notification
    create_notification(db, task.agent_id, f"New Task Assigned: '{task.title}'")

    return {
        "id": new_task.id,
        "agency_id": new_task.agency_id,
        "agent_id": new_task.agent_id,
        "title": new_task.title,
        "description": new_task.description,
        "status": new_task.status,
        "due_date": new_task.due_date,
        "created_at": new_task.created_at
    }


@router.get("")
def get_tasks(
    agent_id: int = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    role = current_user["role"]
    uid = current_user["user_id"]

    if role == "agent":
        query = db.query(Task).filter(Task.agent_id == uid)
    elif role == "agency":
        query = db.query(Task).filter(Task.agency_id == uid)
        if agent_id:
            query = query.filter(Task.agent_id == agent_id)
    elif role == "admin":
        query = db.query(Task)
        if agent_id:
            query = query.filter(Task.agent_id == agent_id)
    else:
        raise HTTPException(status_code=403, detail="Access Denied")

    tasks = query.order_by(Task.due_date.asc(), Task.created_at.desc()).all()

    results = []
    for t in tasks:
        agent = db.query(User).filter(User.id == t.agent_id).first()
        results.append({
            "id": t.id,
            "agency_id": t.agency_id,
            "agent_id": t.agent_id,
            "agent_name": agent.name if agent else "Unknown Agent",
            "title": t.title,
            "description": t.description,
            "status": t.status,
            "due_date": t.due_date,
            "created_at": t.created_at
        })

    return results

@router.put("/{task_id}")
def update_task(
    task_id: int,
    task_update: TaskUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    role = current_user["role"]
    uid = current_user["user_id"]

    # Authorization check
    if role == "agent" and task.agent_id != uid:
        raise HTTPException(status_code=403, detail="Not authorized to edit this task")
    if role == "agency" and task.agency_id != uid:
        raise HTTPException(status_code=403, detail="Not authorized to edit this task")

    # If agent, can only update status
    if role == "agent":
        if task_update.status is not None:
            if task_update.status not in ["Pending", "In Progress", "Completed"]:
                raise HTTPException(status_code=400, detail="Invalid task status")
            task.status = task_update.status
    else:
        # Agency or Admin can update anything
        if task_update.title is not None:
            task.title = task_update.title
        if task_update.description is not None:
            task.description = task_update.description
        if task_update.status is not None:
            if task_update.status not in ["Pending", "In Progress", "Completed"]:
                raise HTTPException(status_code=400, detail="Invalid task status")
            task.status = task_update.status
        if task_update.due_date is not None:
            task.due_date = task_update.due_date

    db.commit()
    db.refresh(task)

    # Notify agency when task completes
    if task_update.status == "Completed" and role == "agent":
        from app.utils.notification import create_notification
        create_notification(db, task.agency_id, f"Agent completed task: '{task.title}'")

    return {
        "id": task.id,
        "agency_id": task.agency_id,
        "agent_id": task.agent_id,
        "title": task.title,
        "description": task.description,
        "status": task.status,
        "due_date": task.due_date,
        "created_at": task.created_at
    }

