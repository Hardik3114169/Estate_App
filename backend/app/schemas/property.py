from pydantic import BaseModel
from typing import Optional

class PropertyCreate(BaseModel):
    title: str
    description: str
    price: float
    city: str
    locality: str
    property_type: str
    area: Optional[float] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    location: Optional[str] = None
    amenities: Optional[str] = None


class PropertyUpdate(BaseModel):
    title: str
    description: str
    price: float
    city: str
    locality: str
    property_type: str
    area: Optional[float] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    location: Optional[str] = None
    amenities: Optional[str] = None