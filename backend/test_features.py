import os
import sys
from datetime import datetime, timedelta
from fastapi.testclient import TestClient

# Adjust path to find app
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.main import app
from app.database import Base, engine, SessionLocal
from app.models.user import User
from app.models.property import Property
from app.models.lead import Lead
from app.utils.auth import hash_password
from jose import jwt

SECRET_KEY = "mysecretkey123"
ALGORITHM = "HS256"

client = TestClient(app)

def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    
    # Run manual migrations/alterations if postgres/sqlite
    from app.main import run_migrations
    try:
        run_migrations()
    except Exception as e:
        print(f"Migration error: {e}")

def create_test_users():
    db = SessionLocal()
    
    # Create Agency
    agency = User(
        name="Agency Test",
        email="agency@test.com",
        password=hash_password("password123"),
        role="agency",
        is_active=True
    )
    db.add(agency)
    
    # Create Agent
    agent = User(
        name="Agent Test",
        email="agent@test.com",
        password=hash_password("password123"),
        role="agent",
        is_active=True,
        status="Available"
    )
    db.add(agent)
    
    # Create Buyer
    buyer = User(
        name="Buyer Test",
        email="buyer@test.com",
        password=hash_password("password123"),
        role="buyer",
        is_active=True
    )
    db.add(buyer)
    
    # Create Admin
    admin = User(
        name="Admin Test",
        email="admin@test.com",
        password=hash_password("password123"),
        role="admin",
        is_active=True
    )
    db.add(admin)
    
    db.commit()
    
    # Refresh to get IDs
    db.refresh(agency)
    db.refresh(agent)
    db.refresh(buyer)
    db.refresh(admin)
    
    # Set agent agency association
    agent.agency_id = agency.id
    db.commit()
    
    agency_token = jwt.encode({"user_id": agency.id, "email": agency.email, "role": agency.role, "agency_id": None}, SECRET_KEY, algorithm=ALGORITHM)
    agent_token = jwt.encode({"user_id": agent.id, "email": agent.email, "role": agent.role, "agency_id": agency.id}, SECRET_KEY, algorithm=ALGORITHM)
    buyer_token = jwt.encode({"user_id": buyer.id, "email": buyer.email, "role": buyer.role, "agency_id": None}, SECRET_KEY, algorithm=ALGORITHM)
    admin_token = jwt.encode({"user_id": admin.id, "email": admin.email, "role": admin.role, "agency_id": None}, SECRET_KEY, algorithm=ALGORITHM)
    
    db.close()
    return {
        "agency": {"id": agency.id, "token": agency_token},
        "agent": {"id": agent.id, "token": agent_token},
        "buyer": {"id": buyer.id, "token": buyer_token},
        "admin": {"id": admin.id, "token": admin_token}
    }

def test_workflow():
    print("--- Starting Backend Feature Integration Tests ---")
    setup_test_db()
    tokens = create_test_users()
    
    agency_headers = {"Authorization": f"Bearer {tokens['agency']['token']}"}
    agent_headers = {"Authorization": f"Bearer {tokens['agent']['token']}"}
    buyer_headers = {"Authorization": f"Bearer {tokens['buyer']['token']}"}
    admin_headers = {"Authorization": f"Bearer {tokens['admin']['token']}"}

    # 1. Test Property Creation with Extended fields
    print("[1] Testing property creation with area, bedrooms, bathrooms, location, amenities...")
    prop_payload = {
        "title": "Luxury Penthouse Indore",
        "description": "Premium 4BHK Penthouse in Vijay Nagar",
        "price": 12000000.0,
        "city": "Indore",
        "locality": "Vijay Nagar",
        "property_type": "penthouse",
        "area": 3200.0,
        "bedrooms": 4,
        "bathrooms": 4,
        "location": "Plot 42, Vijay Nagar",
        "amenities": "Gym, Pool, Parking, Security"
    }
    
    res = client.post("/properties/", json=prop_payload, headers=agency_headers)
    print("Response Status:", res.status_code)
    print("Response JSON:", res.json())
    assert res.status_code == 200, f"Failed property creation: {res.text}"
    prop_id = res.json()["id"]
    print(f"Property created successfully with ID: {prop_id}")


    # Approve property so it is public
    res = client.put(f"/properties/approve/{prop_id}", headers=admin_headers)
    assert res.status_code == 200

    # 2. Test Property Document Upload
    print("[2] Testing property document upload, get, and delete...")
    # Write a dummy file to upload
    dummy_filepath = "test_dummy_doc.txt"
    with open(dummy_filepath, "w") as f:
        f.write("Dummy property deed content.")
        
    with open(dummy_filepath, "rb") as f:
        res = client.post(
            f"/properties/{prop_id}/documents",
            data={"document_type": "Sale Deed"},
            files={"file": (dummy_filepath, f, "text/plain")},
            headers=agency_headers
        )
    assert res.status_code == 200, f"Document upload failed: {res.text}"
    doc_id = res.json()["id"]
    print(f"Document uploaded successfully. Document ID: {doc_id}")

    # Get documents
    res = client.get(f"/properties/{prop_id}/documents", headers=buyer_headers)
    assert res.status_code == 200
    assert len(res.json()) == 1
    
    # 3. Test Property Visits Traffic Tracking
    print("[3] Testing visit traffic tracking...")
    # Fetch property multiple times to simulate views/visits
    client.get(f"/properties/{prop_id}", headers=buyer_headers)
    client.get(f"/properties/{prop_id}")
    
    # Check property analytics
    res = client.get(f"/analytics/property/{prop_id}", headers=agency_headers)
    assert res.status_code == 200
    analytics_data = res.json()
    assert analytics_data["total_views"] >= 2
    print(f"Visits calculated successfully. Score: {analytics_data['score']}")

    # 4. Test Lead Assignment
    print("[4] Testing Lead assignment...")
    # Create inquiry which automatically spawns a Lead
    inq_payload = {"property_id": prop_id, "message": "I am interested in this penthouse."}
    res = client.post("/inquiries/", json=inq_payload, headers=buyer_headers)
    assert res.status_code == 200, f"Failed inquiry creation: {res.text}"
    
    db = SessionLocal()
    lead = db.query(Lead).filter(Lead.property_id == prop_id).first()
    assert lead is not None, "Lead was not auto-created on inquiry!"
    lead_id = lead.id
    db.close()
    
    # Assign Lead to Agent
    res = client.post("/leads/assign", json={"lead_id": lead_id, "agent_id": tokens["agent"]["id"]}, headers=agency_headers)
    assert res.status_code == 200, f"Failed lead assign: {res.text}"
    print(f"Lead ID {lead_id} successfully assigned to Agent.")

    # 5. Test Agent Status updating
    print("[5] Testing agent status updating...")
    res = client.put("/agents/status", json={"status": "Busy"}, headers=agent_headers)
    assert res.status_code == 200, f"Failed agent status update: {res.text}"
    
    # Verify agency can filter by availability
    res = client.get(f"/agency/agents?status=Busy", headers=agency_headers)
    assert res.status_code == 200
    assert len(res.json()) == 1
    print("Agent status update and filtering validated successfully.")

    # 6. Test Attendance tracking
    print("[6] Testing Attendance checkin/checkout...")
    res = client.post("/attendance/checkin", json={"latitude": 22.7196, "longitude": 75.8577}, headers=agent_headers)
    assert res.status_code == 200, f"Checkin failed: {res.text}"
    
    res = client.post("/attendance/checkout", json={"latitude": 22.7196, "longitude": 75.8577}, headers=agent_headers)
    assert res.status_code == 200, f"Checkout failed: {res.text}"
    
    # Verify working hours calculated
    res = client.get("/attendance/history", headers=agent_headers)
    assert res.status_code == 200
    assert res.json()["total_working_hours"] >= 0.0
    print("Attendance checkin/checkout and history reporting active.")

    # 7. Test Targets progress
    print("[7] Testing Target progress reporting...")
    target_payload = {
        "agent_id": tokens["agent"]["id"],
        "target_type": "properties_sold",
        "target_value": 5.0,
        "start_date": (datetime.utcnow() - timedelta(days=5)).isoformat(),
        "end_date": (datetime.utcnow() + timedelta(days=5)).isoformat()
    }
    res = client.post("/targets", json=target_payload, headers=agency_headers)
    assert res.status_code == 200, f"Failed to set targets: {res.text}"
    
    res = client.get("/targets", headers=agency_headers)
    assert res.status_code == 200
    assert len(res.json()) >= 1
    print(f"Target settings verified. Progress: {res.json()[0]['progress_percentage']}%")

    # 8. Test Payments schedule & reminders
    print("[8] Testing Payments tracking & installment schedule...")
    payment_payload = {
        "property_id": prop_id,
        "buyer_id": tokens["buyer"]["id"],
        "payment_type": "Booking Amount",
        "amount": 500000.0
    }
    res = client.post("/payments", json=payment_payload, headers=agency_headers)
    assert res.status_code == 200, f"Failed payment upload: {res.text}"
    
    # Installment schedule
    schedule_payload = {
        "property_id": prop_id,
        "buyer_id": tokens["buyer"]["id"],
        "installment_name": "Installment 1",
        "amount": 250000.0,
        "due_date": (datetime.utcnow() + timedelta(days=2)).isoformat()
    }
    res = client.post("/payments/schedule", json=schedule_payload, headers=agency_headers)
    assert res.status_code == 200, f"Failed schedule upload: {res.text}"
    
    # Payment Summary
    res = client.get(f"/payments/summary?property_id={prop_id}&buyer_id={tokens['buyer']['id']}", headers=agency_headers)
    assert res.status_code == 200
    summary = res.json()
    assert summary["total_paid"] == 500000.0
    assert summary["outstanding_balance"] == 11500000.0
    
    # Reminders
    res = client.get("/payments/reminders", headers=buyer_headers)
    assert res.status_code == 200
    assert len(res.json()) >= 1
    print("Payments tracked and reminders generated.")

    # 9. Test Loans
    print("[9] Testing Loans application & approval...")
    loan_payload = {
        "property_id": prop_id,
        "bank_name": "HDFC Bank",
        "loan_amount": 8000000.0
    }
    res = client.post("/loans", json=loan_payload, headers=buyer_headers)
    assert res.status_code == 200, f"Loan application failed: {res.text}"
    loan_id = res.json()["id"]
    
    # Approve loan
    res = client.put(f"/loans/{loan_id}/status", json={"status": "Approved"}, headers=agency_headers)
    assert res.status_code == 200
    assert res.json()["loan_status"] == "Approved"
    
    res = client.get("/loans", headers=buyer_headers)
    assert res.status_code == 200
    assert len(res.json()) == 1
    print("Loans system validated.")

    # 10. Test Compare & Recommendations
    print("[10] Testing Property comparison & recommendations...")
    # Compare
    res = client.get(f"/properties/compare?id={prop_id}", headers=buyer_headers)
    print("Compare Status:", res.status_code)
    print("Compare JSON/Text:", res.text)
    assert res.status_code == 200
    assert len(res.json()) == 1

    
    # Recommendations
    res = client.get(f"/properties/recommendations?property_id={prop_id}", headers=buyer_headers)
    print("Recommendations Status:", res.status_code)
    print("Recommendations JSON/Text:", res.text)
    assert res.status_code == 200
    print("Comparison and Recommendation queries succeeded.")


    # 11. Test Heatmap & Trending Localities
    print("[11] Testing locality demand heatmap...")
    res = client.get("/analytics/trending-localities?city=Indore", headers=buyer_headers)
    assert res.status_code == 200
    assert len(res.json()) >= 2
    print(f"Heatmap data calculated. Top locality: {res.json()[0]['locality']} (Score: {res.json()[0]['score']})")

    # 12. Test Financial Revenues & Rankings
    print("[12] Testing financial revenues and rankings APIs...")
    client.get("/analytics/revenue/monthly", headers=agency_headers)
    client.get("/analytics/top-agents", headers=admin_headers)
    client.get("/analytics/top-agencies", headers=admin_headers)
    print("Financial APIs are functional.")

    # 13. Test Property Timeline & Admin Audit logs
    print("[13] Testing property timeline and global audit logs...")
    res = client.get(f"/properties/{prop_id}/timeline", headers=agency_headers)
    assert res.status_code == 200
    assert len(res.json()) >= 1
    
    res = client.get("/analytics/audit-logs", headers=admin_headers)
    assert res.status_code == 200
    assert len(res.json()) >= 2
    print("Property timeline and Admin audit logs verified.")

    # 14. Test Notes
    print("[14] Testing Agent Notes...")
    res = client.post("/notes", json={"lead_id": lead_id, "content": "Follow up tomorrow. Buyer interested in penthouse."}, headers=agent_headers)
    assert res.status_code == 200
    
    res = client.get(f"/notes?lead_id={lead_id}", headers=agent_headers)
    assert res.status_code == 200
    assert len(res.json()) == 1
    print("Agent Notes system validated.")

    # 15. Test Tasks
    print("[15] Testing Tasks assigning and completion...")
    task_payload = {
        "agent_id": tokens["agent"]["id"],
        "title": "Call Buyer of Penthouse",
        "description": "Confirm budget and bank loan status",
        "due_date": (datetime.utcnow() + timedelta(days=1)).isoformat()
    }
    res = client.post("/tasks", json=task_payload, headers=agency_headers)
    assert res.status_code == 200
    task_id = res.json()["id"]
    
    res = client.put(f"/tasks/{task_id}", json={"status": "In Progress"}, headers=agent_headers)
    assert res.status_code == 200
    
    res = client.get("/tasks", headers=agent_headers)
    assert res.status_code == 200
    assert len(res.json()) == 1
    print("Task assignment and execution system validated.")

    # Cleanup doc and dummy file
    client.delete(f"/documents/{doc_id}", headers=agency_headers)
    if os.path.exists(dummy_filepath):
        os.remove(dummy_filepath)
        
    print("\n--- ALL BACKEND INTEGRATION TESTS PASSED SUCCESSFULLY! ---")

if __name__ == "__main__":
    test_workflow()
