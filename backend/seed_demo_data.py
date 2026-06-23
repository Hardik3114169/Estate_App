import os
import sys
from datetime import datetime, timedelta

# Add current directory to path
backend_path = os.path.dirname(os.path.abspath(__file__))
if backend_path not in sys.path:
    sys.path.insert(0, backend_path)

from sqlalchemy import text
from app.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.property import Property
from app.models.property_image import PropertyImage
from app.models.lead import Lead, LeadHistory
from app.models.deal import SaleDeal
from app.models.document import PropertyDocument
from app.models.visit_track import PropertyVisitTrack
from app.models.attendance import AgentAttendance
from app.models.target import AgentTarget
from app.models.incentive import Incentive
from app.models.payment import PropertyPayment, InstallmentSchedule
from app.models.loan import Loan
from app.models.note import Note
from app.models.task import Task
from app.models.audit_log import AuditLog
from app.utils.auth import hash_password

def seed_data():
    print("Connecting to database...")
    db = SessionLocal()
    
    # 1. Truncate existing data safely
    print("Clearing existing tables...")
    tables = [
        "property_documents", "property_visit_tracks", "installment_schedules", 
        "property_payments", "loans", "notes", "tasks", "incentives", 
        "agent_targets", "agent_attendances", "lead_histories", "leads", 
        "sale_deals", "property_images", "properties", "users", "audit_logs"
    ]
    
    # Clear tables
    for table in tables:
        try:
            db.execute(text(f"TRUNCATE TABLE {table} RESTART IDENTITY CASCADE;"))
            db.commit()
        except Exception as e:
            db.rollback()
            # If table doesn't exist yet, we will just create it below using create_all
            print(f"Truncate failed for {table} (probably doesn't exist yet): {e}")

    # Ensure all tables are created
    print("Recreating database schemas...")
    Base.metadata.create_all(bind=engine)
    
    print("Seeding new records...")
    
    # 2. Seed Users
    # Agency Owner
    agency = User(
        name="Apex Real Estate Agency",
        email="agency@test.com",
        password=hash_password("password123"),
        role="agency",
        is_active=True
    )
    db.add(agency)
    db.flush() # flush to get ID
    
    # Agents
    agent1 = User(
        name="Sarah Jenkins",
        email="agent@test.com",
        password=hash_password("password123"),
        role="agent",
        agency_id=agency.id,
        is_active=True,
        status="Available"
    )
    agent2 = User(
        name="David Vance",
        email="agent2@test.com",
        password=hash_password("password123"),
        role="agent",
        agency_id=agency.id,
        is_active=True,
        status="Busy"
    )
    db.add(agent1)
    db.add(agent2)
    db.flush()
    
    # Buyers
    buyer1 = User(
        name="John Doe",
        email="buyer@test.com",
        password=hash_password("password123"),
        role="buyer",
        is_active=True
    )
    buyer2 = User(
        name="Jane Smith",
        email="buyer2@test.com",
        password=hash_password("password123"),
        role="buyer",
        is_active=True
    )
    db.add(buyer1)
    db.add(buyer2)
    db.flush()

    # Seller
    seller = User(
        name="Robert Miller",
        email="seller@test.com",
        password=hash_password("password123"),
        role="seller",
        is_active=True
    )
    db.add(seller)
    db.flush()

    # Admin
    admin = User(
        name="System Administrator",
        email="admin@test.com",
        password=hash_password("password123"),
        role="admin",
        is_active=True
    )
    db.add(admin)
    db.flush()
    
    print("Users seeded.")

    # 3. Seed Properties
    props = [
        Property(
            title="Luxury Penthouse Indore",
            description="Premium 4BHK Penthouse in Vijay Nagar with high-end fixtures, terrace garden, private elevator, and panoramic view.",
            price=12000000.0,
            city="Indore",
            locality="Vijay Nagar",
            property_type="penthouse",
            status="available",
            owner_id=seller.id,
            assigned_agent_id=agent1.id,
            is_approved=True,
            is_available=True,
            area=3200.0,
            bedrooms=4,
            bathrooms=4,
            location="Penthouse Suite A, Plot 42, Vijay Nagar Sector C",
            amenities="Gym, Pool, Terrace Garden, Parking, 24x7 Security, Private Lift"
        ),
        Property(
            title="Royal Villa Palasia",
            description="Exquisite 5BHK Villa in the heart of Palasia. Private lawn, modular kitchen, large balconies, and Italian marble flooring.",
            price=38000000.0,
            city="Indore",
            locality="Palasia",
            property_type="villa",
            status="available",
            owner_id=seller.id,
            assigned_agent_id=agent2.id,
            is_approved=True,
            is_available=True,
            area=5500.0,
            bedrooms=5,
            bathrooms=5,
            location="12/A, Palasia Main Road",
            amenities="Private Garden, Parking, Servants Quarter, Modular Kitchen, CCTV"
        ),
        Property(
            title="Elite Corporate Office Space",
            description="Premium commercial office floor at LIG Square. High-speed elevators, centralized AC, and glass partition cubicles.",
            price=25000000.0,
            city="Indore",
            locality="LIG Square",
            property_type="office",
            status="available",
            owner_id=seller.id,
            assigned_agent_id=agent2.id,
            is_approved=True,
            is_available=True,
            area=4000.0,
            bedrooms=0,
            bathrooms=2,
            location="Floor 4, LIG Tower, LIG Square",
            amenities="Centralized AC, High-speed Elevators, Cafeteria, Conference Room"
        ),
        Property(
            title="Modern Apartment Saket",
            description="Cozy and beautiful 3BHK flat in Saket. Fully furnished, vastu compliant, and close to premium schools and markets.",
            price=8500000.0,
            city="Indore",
            locality="Saket",
            property_type="apartment",
            status="available",
            owner_id=seller.id,
            assigned_agent_id=agent1.id,
            is_approved=True,
            is_available=True,
            area=1800.0,
            bedrooms=3,
            bathrooms=3,
            location="Flat 302, Saket Greens, Saket Row",
            amenities="Parking, Lift, Vastu Compliant, Gas Pipeline, Kids Play Area"
        ),
        Property(
            title="Greenwood Residency Bypass",
            description="Spacious 4BHK duplex house near Bypass Road. Quiet neighborhood, premium woodwork, and excellent natural light.",
            price=15000000.0,
            city="Indore",
            locality="Bypass Road",
            property_type="house",
            status="sold", # marked sold to show sales revenue charts
            owner_id=seller.id,
            assigned_agent_id=agent1.id,
            is_approved=True,
            is_available=False,
            area=2800.0,
            bedrooms=4,
            bathrooms=4,
            location="Plot 104, Greenwood Bypass Residency",
            amenities="Security, Garden, Water Harvesting, Power Backup"
        )
    ]
    for p in props:
        db.add(p)
    db.flush()
    print("Properties seeded.")

    # 4. Seed Property Images
    images = [
        PropertyImage(property_id=props[0].id, image_url="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80"),
        PropertyImage(property_id=props[1].id, image_url="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80"),
        PropertyImage(property_id=props[2].id, image_url="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80"),
        PropertyImage(property_id=props[3].id, image_url="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80"),
        PropertyImage(property_id=props[4].id, image_url="https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?auto=format&fit=crop&w=800&q=80"),
    ]
    for img in images:
        db.add(img)
    db.flush()

    # 5. Seed Property Documents
    documents = [
        PropertyDocument(
            property_id=props[0].id,
            document_type="Sale Deed",
            file_url="uploads/demo_sale_deed.pdf",
            uploaded_by=seller.id,
            uploaded_at=datetime.utcnow() - timedelta(days=10)
        ),
        PropertyDocument(
            property_id=props[0].id,
            document_type="RERA Certificate",
            file_url="uploads/demo_rera.pdf",
            uploaded_by=seller.id,
            uploaded_at=datetime.utcnow() - timedelta(days=9)
        ),
        PropertyDocument(
            property_id=props[1].id,
            document_type="Floor Plan",
            file_url="uploads/demo_floor_plan.pdf",
            uploaded_by=seller.id,
            uploaded_at=datetime.utcnow() - timedelta(days=5)
        )
    ]
    for doc in documents:
        db.add(doc)
    db.flush()
    print("Documents seeded.")

    # 6. Seed Property Visits (Traffic Logs for Analytics demand metric)
    now = datetime.utcnow()
    visit_tracks = []
    # Create traffic hits for properties to generate nice views and unique scores
    # Property 1 (Luxury Penthouse Indore)
    for i in range(12):
        visit_tracks.append(PropertyVisitTrack(property_id=props[0].id, user_id=buyer1.id if i % 2 == 0 else None, ip_address=f"192.168.1.{10+i}", viewed_at=now - timedelta(days=i, hours=2)))
    # Property 2 (Palasia Villa)
    for i in range(8):
        visit_tracks.append(PropertyVisitTrack(property_id=props[1].id, user_id=buyer2.id if i % 2 == 0 else None, ip_address=f"192.168.2.{20+i}", viewed_at=now - timedelta(days=i, hours=1)))
    # Property 4 (Saket Flat)
    for i in range(15):
        visit_tracks.append(PropertyVisitTrack(property_id=props[3].id, user_id=buyer1.id if i % 3 == 0 else None, ip_address=f"192.168.3.{30+i}", viewed_at=now - timedelta(days=i)))
        
    for vt in visit_tracks:
        db.add(vt)
    db.flush()
    print("Traffic visit logs seeded.")

    # 7. Seed Leads & Histories
    leads = [
        Lead(
            property_id=props[0].id,
            buyer_id=buyer1.id,
            agent_id=agent1.id,
            agency_id=agency.id,
            message="Hi Sarah, I would like to schedule a visit to the Luxury Penthouse this weekend.",
            stage="Negotiation",
            created_at=now - timedelta(days=8)
        ),
        Lead(
            property_id=props[1].id,
            buyer_id=buyer2.id,
            agent_id=agent2.id,
            agency_id=agency.id,
            message="Hello, I am interested in the Royal Villa in Palasia. Please share pricing terms.",
            stage="Contacted",
            created_at=now - timedelta(days=4)
        ),
        Lead(
            property_id=props[2].id,
            buyer_id=buyer1.id,
            agent_id=agent2.id,
            agency_id=agency.id,
            message="Looking to establish our corporate headquarters at LIG Square. Is the rent negotiable?",
            stage="Visit Scheduled",
            created_at=now - timedelta(days=6)
        ),
        Lead(
            property_id=props[3].id,
            buyer_id=buyer2.id,
            agent_id=agent1.id,
            agency_id=agency.id,
            message="Hi, is the Saket apartment fully furnished? Can I see it tomorrow?",
            stage="New",
            created_at=now - timedelta(days=1)
        )
    ]
    for l in leads:
        db.add(l)
    db.flush()
    
    # Lead histories
    histories = [
        LeadHistory(lead_id=leads[0].id, old_stage="New", new_stage="Contacted", changed_by=agent1.id, timestamp=now - timedelta(days=7)),
        LeadHistory(lead_id=leads[0].id, old_stage="Contacted", new_stage="Visit Scheduled", changed_by=agent1.id, timestamp=now - timedelta(days=5)),
        LeadHistory(lead_id=leads[0].id, old_stage="Visit Scheduled", new_stage="Negotiation", changed_by=agent1.id, timestamp=now - timedelta(days=2)),
        LeadHistory(lead_id=leads[1].id, old_stage="New", new_stage="Contacted", changed_by=agent2.id, timestamp=now - timedelta(days=3)),
        LeadHistory(lead_id=leads[2].id, old_stage="New", new_stage="Interested", changed_by=agent2.id, timestamp=now - timedelta(days=5)),
        LeadHistory(lead_id=leads[2].id, old_stage="Interested", new_stage="Visit Scheduled", changed_by=agent2.id, timestamp=now - timedelta(days=3))
    ]
    for hist in histories:
        db.add(hist)
    db.flush()
    print("Leads & histories seeded.")

    # 8. Seed Completed Sale Deals (Revenues)
    # Greenwood property (marked sold)
    deal1 = SaleDeal(
        property_id=props[4].id,
        agency_id=agency.id,
        agent_id=agent1.id,
        buyer_name=buyer2.name,
        buyer_email=buyer2.email,
        buyer_phone="9876543210",
        buyer_address="Scheme 78, Indore",
        sale_price=15000000.0,
        agreed_price=14500000.0,
        commission_type="Percentage",
        commission_percentage=2.0,
        commission_amount=290000.0, # 2% of 1.45 Cr
        agency_share=174000.0,      # 60% of 290k
        agent_share=116000.0,       # 40% of 290k
        agency_share_percentage=60.0,
        agent_share_percentage=40.0,
        deal_status="Completed",
        booking_amount=500000.0,
        remaining_amount=14000000.0,
        sale_date=now - timedelta(days=15),
        closing_date=now - timedelta(days=12),
        payment_status="Completed"
    )
    
    # Old historical deal for chart diversity (2 months ago)
    deal2 = SaleDeal(
        property_id=props[4].id, # Link to Greenwood or keep placeholder
        agency_id=agency.id,
        agent_id=agent1.id,
        buyer_name="Arthur Dent",
        buyer_email="arthur@galaxy.com",
        buyer_phone="9998887776",
        buyer_address="West Country, England",
        sale_price=10000000.0,
        agreed_price=10000000.0,
        commission_type="Percentage",
        commission_percentage=2.0,
        commission_amount=200000.0,
        agency_share=120000.0,
        agent_share=80000.0,
        agency_share_percentage=60.0,
        agent_share_percentage=40.0,
        deal_status="Completed",
        booking_amount=1000000.0,
        remaining_amount=9000000.0,
        sale_date=now - timedelta(days=45),
        closing_date=now - timedelta(days=40),
        payment_status="Completed"
    )
    
    # Another old historical deal (4 months ago)
    deal3 = SaleDeal(
        property_id=props[4].id,
        agency_id=agency.id,
        agent_id=agent2.id,
        buyer_name="Bruce Wayne",
        buyer_email="bruce@waynecorp.com",
        buyer_phone="9111222333",
        buyer_address="Gotham City",
        sale_price=22000000.0,
        agreed_price=22000000.0,
        commission_type="Percentage",
        commission_percentage=2.0,
        commission_amount=440000.0,
        agency_share=264000.0,
        agent_share=176000.0,
        agency_share_percentage=60.0,
        agent_share_percentage=40.0,
        deal_status="Completed",
        booking_amount=2000000.0,
        remaining_amount=20000000.0,
        sale_date=now - timedelta(days=105),
        closing_date=now - timedelta(days=100),
        payment_status="Completed"
    )
    
    db.add(deal1)
    db.add(deal2)
    db.add(deal3)
    db.flush()
    print("Sales deals seeded.")

    # 9. Seed Incentives
    inc1 = Incentive(agent_id=agent1.id, amount=116000.0, reason=f"Commission share for completed sale deal on Property ID {props[4].id}", created_at=now - timedelta(days=12))
    inc2 = Incentive(agent_id=agent1.id, amount=80000.0, reason="Performance bonus for May 2026 sales", created_at=now - timedelta(days=40))
    inc3 = Incentive(agent_id=agent2.id, amount=176000.0, reason=f"Commission share for completed sale deal on Property ID {props[4].id}", created_at=now - timedelta(days=100))
    db.add(inc1)
    db.add(inc2)
    db.add(inc3)
    db.flush()

    # 10. Seed Agent Targets
    targets = [
        AgentTarget(
            agency_id=agency.id,
            agent_id=agent1.id,
            target_type="properties_sold",
            target_value=5.0,
            start_date=now - timedelta(days=30),
            end_date=now + timedelta(days=30)
        ),
        AgentTarget(
            agency_id=agency.id,
            agent_id=agent1.id,
            target_type="revenue",
            target_value=500000.0, # Target 5L commission
            start_date=now - timedelta(days=30),
            end_date=now + timedelta(days=30)
        ),
        AgentTarget(
            agency_id=agency.id,
            agent_id=agent2.id,
            target_type="properties_sold",
            target_value=3.0,
            start_date=now - timedelta(days=30),
            end_date=now + timedelta(days=30)
        )
    ]
    for t in targets:
        db.add(t)
    db.flush()
    print("Agent targets seeded.")

    # 11. Seed Tasks
    tasks = [
        Task(
            agency_id=agency.id,
            agent_id=agent1.id,
            title="Collect legal documents for Penthouse",
            description="Ask Robert Miller (Seller) to upload building NOC and floor plan documents.",
            status="In Progress",
            due_date=now + timedelta(days=2),
            created_at=now - timedelta(days=3)
        ),
        Task(
            agency_id=agency.id,
            agent_id=agent1.id,
            title="Call Jane Smith (Buyer)",
            description="Discuss down payment plan and financing options for the Saket apartment.",
            status="Pending",
            due_date=now + timedelta(days=1),
            created_at=now - timedelta(days=1)
        ),
        Task(
            agency_id=agency.id,
            agent_id=agent2.id,
            title="Conduct Palasia Villa showing",
            description="Schedule a physical walk-through with Robert Wayne this Thursday afternoon.",
            status="Completed",
            due_date=now - timedelta(days=1),
            created_at=now - timedelta(days=4)
        )
    ]
    for tk in tasks:
        db.add(tk)
    db.flush()
    print("Tasks seeded.")

    # 12. Seed Notes
    notes = [
        Note(agent_id=agent1.id, lead_id=leads[0].id, content="Buyer expressed interest in booking the penthouse. Willing to offer 1.15 Cr. Needs to confirm bank loan approval first.", created_at=now - timedelta(days=5)),
        Note(agent_id=agent1.id, lead_id=leads[0].id, content="Sent the drafted purchase contract. Scheduled negotiation discussion for tomorrow.", created_at=now - timedelta(days=2)),
        Note(agent_id=agent2.id, lead_id=leads[2].id, content="Office space inspection went well. Buyer wants layout specifications of the centralized AC vents.", created_at=now - timedelta(days=3))
    ]
    for nt in notes:
        db.add(nt)
    db.flush()

    # 13. Seed Payments Schedules & Payments Tracker
    # Setup booking payment for Property 1
    p1 = PropertyPayment(
        property_id=props[0].id,
        buyer_id=buyer1.id,
        payment_type="Booking Amount",
        amount=500000.0,
        payment_date=now - timedelta(days=15)
    )
    p2 = PropertyPayment(
        property_id=props[0].id,
        buyer_id=buyer1.id,
        payment_type="Down Payment",
        amount=2500000.0,
        payment_date=now - timedelta(days=5)
    )
    db.add(p1)
    db.add(p2)
    
    # Setup installment schedules
    installments = [
        InstallmentSchedule(
            property_id=props[0].id,
            buyer_id=buyer1.id,
            installment_name="Booking Amount",
            amount=500000.0,
            due_date=now - timedelta(days=15),
            paid_status="Paid"
        ),
        InstallmentSchedule(
            property_id=props[0].id,
            buyer_id=buyer1.id,
            installment_name="Down Payment",
            amount=2500000.0,
            due_date=now - timedelta(days=5),
            paid_status="Paid"
        ),
        InstallmentSchedule(
            property_id=props[0].id,
            buyer_id=buyer1.id,
            installment_name="First Installment",
            amount=3000000.0,
            due_date=now + timedelta(days=5), # Upcoming installment reminder (within 7 days)
            paid_status="Unpaid"
        ),
        InstallmentSchedule(
            property_id=props[0].id,
            buyer_id=buyer1.id,
            installment_name="Second Installment",
            amount=3000000.0,
            due_date=now + timedelta(days=35),
            paid_status="Unpaid"
        ),
        InstallmentSchedule(
            property_id=props[0].id,
            buyer_id=buyer1.id,
            installment_name="Final Registry Payment",
            amount=3000000.0,
            due_date=now + timedelta(days=65),
            paid_status="Unpaid"
        )
    ]
    for inst in installments:
        db.add(inst)
    db.flush()
    print("Payments and schedules seeded.")

    # 14. Seed Loans Portal
    loans = [
        Loan(
            buyer_id=buyer1.id,
            property_id=props[0].id,
            bank_name="HDFC Bank",
            loan_amount=8000000.0,
            loan_status="Approved",
            created_at=now - timedelta(days=10)
        ),
        Loan(
            buyer_id=buyer2.id,
            property_id=props[1].id,
            bank_name="State Bank of India",
            loan_amount=25000000.0,
            loan_status="Pending",
            created_at=now - timedelta(days=2)
        )
    ]
    for ln in loans:
        db.add(ln)
    db.flush()
    print("Loan applications seeded.")

    # 15. Seed Timeline (Audit Logs)
    audit_logs = [
        AuditLog(user_id=seller.id, action="Property Created", details="Robert Miller created property listing 'Luxury Penthouse Indore'", entity_type="property", entity_id=props[0].id, timestamp=now - timedelta(days=10)),
        AuditLog(user_id=seller.id, action="Document Uploaded", details="Uploaded document 'Sale Deed' for property", entity_type="property", entity_id=props[0].id, timestamp=now - timedelta(days=10)),
        AuditLog(user_id=seller.id, action="Document Uploaded", details="Uploaded document 'RERA Certificate' for property", entity_type="property", entity_id=props[0].id, timestamp=now - timedelta(days=9)),
        AuditLog(user_id=agency.id, action="Lead Assigned", details="Assigned lead of John Doe to Agent Sarah Jenkins", entity_type="property", entity_id=props[0].id, timestamp=now - timedelta(days=8)),
        AuditLog(user_id=buyer1.id, action="Loan Applied", details="John Doe applied for ₹80.00L home loan via HDFC Bank", entity_type="property", entity_id=props[0].id, timestamp=now - timedelta(days=10)),
        AuditLog(user_id=agent1.id, action="Visit Scheduled", details="Sarah Jenkins scheduled a physical showing for John Doe", entity_type="property", entity_id=props[0].id, timestamp=now - timedelta(days=5)),
        AuditLog(user_id=agent1.id, action="Lead Status Changed", details="Lead stage moved from 'Visit Scheduled' to 'Negotiation'", entity_type="property", entity_id=props[0].id, timestamp=now - timedelta(days=2)),
        
        # Palasia Villa timeline
        AuditLog(user_id=seller.id, action="Property Created", details="Robert Miller created property listing 'Royal Villa Palasia'", entity_type="property", entity_id=props[1].id, timestamp=now - timedelta(days=5)),
        AuditLog(user_id=seller.id, action="Document Uploaded", details="Uploaded document 'Floor Plan' for property", entity_type="property", entity_id=props[1].id, timestamp=now - timedelta(days=5)),
        AuditLog(user_id=agency.id, action="Lead Assigned", details="Assigned lead of Jane Smith to Agent David Vance", entity_type="property", entity_id=props[1].id, timestamp=now - timedelta(days=4))
    ]
    for log in audit_logs:
        db.add(log)
    db.commit()
    print("Timeline audit logs seeded.")
    
    # 16. Seed Agent Attendance records
    attendances = [
        AgentAttendance(agent_id=agent1.id, latitude=22.7196, longitude=75.8577, check_in_time=now - timedelta(days=2, hours=8), check_out_time=now - timedelta(days=2)),
        AgentAttendance(agent_id=agent1.id, latitude=22.7196, longitude=75.8577, check_in_time=now - timedelta(days=1, hours=7), check_out_time=now - timedelta(days=1)),
        # Active attendance (checked-in, check_out_time is null)
        AgentAttendance(agent_id=agent1.id, latitude=22.7196, longitude=75.8577, check_in_time=now - timedelta(hours=2), check_out_time=None)
    ]
    for att in attendances:
        db.add(att)
    db.commit()
    print("Attendance records seeded.")
    
    db.close()
    print("\n--- DATABASE SEEDING COMPLETED SUCCESSFULLY! ---")

if __name__ == "__main__":
    seed_data()
