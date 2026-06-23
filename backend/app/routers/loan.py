from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.loan import Loan
from app.models.property import Property
from app.models.user import User

router = APIRouter(
    prefix="/loans",
    tags=["Loans"]
)

class LoanCreate(BaseModel):
    property_id: int
    bank_name: str
    loan_amount: float

class LoanStatusUpdate(BaseModel):
    status: str # Pending, Approved, Rejected, Disbursed

@router.post("")
def apply_loan(
    loan: LoanCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] != "buyer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only buyers can apply for loans"
        )

    # Verify property exists
    prop = db.query(Property).filter(Property.id == loan.property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")

    new_loan = Loan(
        buyer_id=current_user["user_id"],
        property_id=loan.property_id,
        bank_name=loan.bank_name,
        loan_amount=loan.loan_amount,
        loan_status="Pending",
        created_at=datetime.utcnow()
    )
    db.add(new_loan)
    db.commit()
    db.refresh(new_loan)
    return {
        "id": new_loan.id,
        "buyer_id": new_loan.buyer_id,
        "property_id": new_loan.property_id,
        "bank_name": new_loan.bank_name,
        "loan_amount": new_loan.loan_amount,
        "loan_status": new_loan.loan_status,
        "created_at": new_loan.created_at
    }


@router.get("")
def get_loans(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    role = current_user["role"]
    uid = current_user["user_id"]

    if role == "buyer":
        loans = db.query(Loan).filter(Loan.buyer_id == uid).all()
    elif role == "agent":
        # Loans for properties assigned to agent
        loans = db.query(Loan).join(Property, Property.id == Loan.property_id).filter(
            Property.assigned_agent_id == uid
        ).all()
    elif role == "agency":
        # Loans for properties owned by agency
        loans = db.query(Loan).join(Property, Property.id == Loan.property_id).filter(
            Property.owner_id == uid
        ).all()
    elif role == "admin":
        loans = db.query(Loan).all()
    else:
        raise HTTPException(status_code=403, detail="Access Denied")

    results = []
    for l in loans:
        buyer = db.query(User).filter(User.id == l.buyer_id).first()
        prop = db.query(Property).filter(Property.id == l.property_id).first()
        results.append({
            "id": l.id,
            "buyer_id": l.buyer_id,
            "buyer_name": buyer.name if buyer else "Unknown Buyer",
            "property_id": l.property_id,
            "property_title": prop.title if prop else "Unknown Property",
            "bank_name": l.bank_name,
            "loan_amount": l.loan_amount,
            "loan_status": l.loan_status,
            "created_at": l.created_at
        })

    return results

@router.put("/{loan_id}/status")
def update_loan_status(
    loan_id: int,
    status_update: LoanStatusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if status_update.status not in ["Pending", "Approved", "Rejected", "Disbursed"]:
        raise HTTPException(status_code=400, detail="Invalid loan status")

    loan = db.query(Loan).filter(Loan.id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")

    prop = db.query(Property).filter(Property.id == loan.property_id).first()

    # Auth check
    role = current_user["role"]
    uid = current_user["user_id"]
    is_authorized = False

    if role == "admin":
        is_authorized = True
    elif role == "agency" and prop and prop.owner_id == uid:
        is_authorized = True
    elif role == "agent" and prop and prop.assigned_agent_id == uid:
        is_authorized = True

    if not is_authorized:
        raise HTTPException(status_code=403, detail="Not authorized to update this loan status")

    loan.loan_status = status_update.status
    db.commit()
    db.refresh(loan)

    # Notify buyer
    from app.utils.notification import create_notification
    create_notification(db, loan.buyer_id, f"Your loan application at {loan.bank_name} has been updated to '{loan.loan_status}'.")

    return {
        "id": loan.id,
        "buyer_id": loan.buyer_id,
        "property_id": loan.property_id,
        "bank_name": loan.bank_name,
        "loan_amount": loan.loan_amount,
        "loan_status": loan.loan_status,
        "created_at": loan.created_at
    }

