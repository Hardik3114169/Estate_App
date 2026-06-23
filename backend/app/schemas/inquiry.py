from pydantic import BaseModel

class InquiryCreate(BaseModel):
    property_id: int
    message: str