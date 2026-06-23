from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from datetime import datetime, timedelta
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.payment import PropertyPayment, InstallmentSchedule
from app.models.property import Property
from app.utils.notification import create_notification

router = APIRouter(
    prefix="/payments",
    tags=["Payments"]
)

class PaymentCreate(BaseModel):
    property_id: int
    buyer_id: int
    payment_type: str # Booking Amount, Down Payment, Loan Amount, Remaining Amount, Installment 1, Installment 2, Installment 3
    amount: float

class InstallmentCreate(BaseModel):
    property_id: int
    buyer_id: int
    installment_name: str
    amount: float
    due_date: datetime

@router.post("")
def add_payment(
    payment: PaymentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Verify property exists
    prop = db.query(Property).filter(Property.id == payment.property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")

    new_payment = PropertyPayment(
        property_id=payment.property_id,
        buyer_id=payment.buyer_id,
        payment_type=payment.payment_type,
        amount=payment.amount,
        payment_date=datetime.utcnow()
    )
    db.add(new_payment)

    # Check if there is a matching installment schedule to mark as Paid
    installment = db.query(InstallmentSchedule).filter(
        InstallmentSchedule.property_id == payment.property_id,
        InstallmentSchedule.buyer_id == payment.buyer_id,
        InstallmentSchedule.installment_name.ilike(payment.payment_type),
        InstallmentSchedule.paid_status == "Unpaid"
    ).first()

    if installment:
        installment.paid_status = "Paid"

    db.commit()
    db.refresh(new_payment)
    return {
        "id": new_payment.id,
        "property_id": new_payment.property_id,
        "buyer_id": new_payment.buyer_id,
        "payment_type": new_payment.payment_type,
        "amount": new_payment.amount,
        "payment_date": new_payment.payment_date
    }

@router.post("/schedule")
def add_installment_schedule(
    installment: InstallmentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Verify property
    prop = db.query(Property).filter(Property.id == installment.property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")

    new_inst = InstallmentSchedule(
        property_id=installment.property_id,
        buyer_id=installment.buyer_id,
        installment_name=installment.installment_name,
        amount=installment.amount,
        due_date=installment.due_date,
        paid_status="Unpaid"
    )
    db.add(new_inst)
    db.commit()
    db.refresh(new_inst)
    return {
        "id": new_inst.id,
        "property_id": new_inst.property_id,
        "buyer_id": new_inst.buyer_id,
        "installment_name": new_inst.installment_name,
        "amount": new_inst.amount,
        "due_date": new_inst.due_date,
        "paid_status": new_inst.paid_status
    }


@router.get("/summary")
def get_payment_summary(
    property_id: int,
    buyer_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Find property price
    prop = db.query(Property).filter(Property.id == property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")

    # Fetch total payments made
    payments = db.query(PropertyPayment).filter(
        PropertyPayment.property_id == property_id,
        PropertyPayment.buyer_id == buyer_id
    ).all()

    total_paid = sum(p.amount for p in payments)
    outstanding_balance = max(0.0, prop.price - total_paid)

    installments = db.query(InstallmentSchedule).filter(
        InstallmentSchedule.property_id == property_id,
        InstallmentSchedule.buyer_id == buyer_id
    ).order_by(InstallmentSchedule.due_date.asc()).all()

    return {
        "property_id": property_id,
        "property_title": prop.title,
        "property_price": prop.price,
        "buyer_id": buyer_id,
        "total_paid": total_paid,
        "outstanding_balance": outstanding_balance,
        "payments": [
            {
                "id": p.id,
                "property_id": p.property_id,
                "buyer_id": p.buyer_id,
                "payment_type": p.payment_type,
                "amount": p.amount,
                "payment_date": p.payment_date
            }
            for p in payments
        ],
        "installments": [
            {
                "id": inst.id,
                "property_id": inst.property_id,
                "buyer_id": inst.buyer_id,
                "installment_name": inst.installment_name,
                "due_date": inst.due_date,
                "amount": inst.amount,
                "paid_status": inst.paid_status
            }
            for inst in installments
        ]
    }


@router.get("/reminders")
def get_reminders(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Check notifications or generate them for upcoming installments
    now = datetime.utcnow()
    upcoming_limit = now + timedelta(days=7)

    # If buyer, filter by buyer. If agent/agency, fetch all client reminders
    if current_user["role"] == "buyer":
        installments = db.query(InstallmentSchedule).filter(
            InstallmentSchedule.buyer_id == current_user["user_id"],
            InstallmentSchedule.paid_status == "Unpaid",
            InstallmentSchedule.due_date <= upcoming_limit
        ).all()
    else:
        # Agent or Agency
        installments = db.query(InstallmentSchedule).filter(
            InstallmentSchedule.paid_status == "Unpaid",
            InstallmentSchedule.due_date <= upcoming_limit
        ).all()

    reminders = []
    from app.utils.notification import create_notification
    for inst in installments:
        days_left = (inst.due_date - now).days
        message = f"Installment reminder: '{inst.installment_name}' of ₹{inst.amount:,.2f} is due in {days_left} days on {inst.due_date.strftime('%Y-%m-%d')}."
        
        # Proactively verify/generate notification reminder
        # We can write notifications so they show up on the buyer dashboard
        create_notification(db, inst.buyer_id, message)

        prop = db.query(Property).filter(Property.id == inst.property_id).first()
        reminders.append({
            "id": inst.id,
            "property_id": inst.property_id,
            "property_title": prop.title if prop else "Unknown Property",
            "installment_name": inst.installment_name,
            "amount": inst.amount,
            "due_date": inst.due_date,
            "days_left": days_left,
            "paid_status": inst.paid_status
        })

    return reminders
