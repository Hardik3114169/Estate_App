from app.routers import property_image
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.database import Base, engine

from app.routers import (
    property,
    inquiry,
    dashboard,
    auth,
    favorite,
    agency,
    agent,
    admin,
    document,
    lead,
    attendance,
    target,
    payment,
    incentive,
    loan,
    note,
    task,
    visit,
    notification,
    analytics
)

# Import new models so Base knows them
from app.models.document import PropertyDocument
from app.models.visit_track import PropertyVisitTrack
from app.models.search_history import SearchHistory
from app.models.attendance import AgentAttendance
from app.models.target import AgentTarget
from app.models.incentive import Incentive
from app.models.payment import PropertyPayment, InstallmentSchedule
from app.models.loan import Loan
from app.models.note import Note
from app.models.task import Task
from app.models.user import User
from app.models.property import Property
from app.models.audit_log import AuditLog

# Run DB alterations for existing tables
def run_migrations():
    with engine.connect() as connection:
        statements = [
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR DEFAULT 'Available';",
            "ALTER TABLE properties ADD COLUMN IF NOT EXISTS area DOUBLE PRECISION;",
            "ALTER TABLE properties ADD COLUMN IF NOT EXISTS bedrooms INTEGER;",
            "ALTER TABLE properties ADD COLUMN IF NOT EXISTS bathrooms INTEGER;",
            "ALTER TABLE properties ADD COLUMN IF NOT EXISTS location VARCHAR;",
            "ALTER TABLE properties ADD COLUMN IF NOT EXISTS amenities VARCHAR;",
            "ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS entity_type VARCHAR;",
            "ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS entity_id INTEGER;"
        ]
        for stmt in statements:
            try:
                connection.execute(text(stmt))
                connection.commit()
            except Exception as e:
                print(f"Migration statement failed: {stmt}. Error: {e}")

try:
    run_migrations()
except Exception as e:
    print(f"Failed to run migration: {e}")

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Real Estate Platform"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount(
    "/uploads",
    StaticFiles(directory="uploads"),
    name="uploads"
)

app.include_router(property.router)
app.include_router(property.user_router)
app.include_router(inquiry.router)
app.include_router(dashboard.router)
app.include_router(auth.router)
app.include_router(favorite.router)
app.include_router(visit.router)
app.include_router(property_image.router)
app.include_router(notification.router)
app.include_router(analytics.router)
app.include_router(agency.router)
app.include_router(agent.router)
app.include_router(agent.agents_router)
app.include_router(admin.router)

# Mount new routers
app.include_router(document.router)
app.include_router(lead.router)
app.include_router(attendance.router)
app.include_router(target.router)
app.include_router(payment.router)
app.include_router(incentive.router)
app.include_router(loan.router)
app.include_router(note.router)
app.include_router(task.router)

# Mount frontend static files and catch-all route for Single Page Application (SPA)
import os
from fastapi.responses import FileResponse

if os.path.exists("static"):
    app.mount("/assets", StaticFiles(directory="static/assets"), name="static_assets")
    
    @app.get("/{catchall:path}")
    async def serve_spa(catchall: str):
        # Ignore paths that are intended for API endpoints or uploads
        if catchall.startswith(("docs", "redoc", "openapi.json", "uploads", "auth", "properties", "inquiries", "dashboard", "visits", "favorites", "notifications", "analytics", "agency", "agent", "admin", "documents", "leads", "attendance", "targets", "payments", "incentives", "loans", "notes", "tasks")):
            return {"detail": "Not Found"}
        # If the file exists in the static directory, serve it
        file_path = os.path.join("static", catchall)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        # Fallback to index.html for React Router routing
        return FileResponse(os.path.join("static", "index.html"))