from pydantic import BaseModel
from datetime import datetime

class VisitCreate(BaseModel):
    property_id: int
    visit_date: datetime