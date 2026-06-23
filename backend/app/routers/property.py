from app.utils.notification import create_notification
from app.dependencies.auth import get_current_user
from fastapi import APIRouter, Depends, Request, Query, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models.property import Property
from app.models.visit_track import PropertyVisitTrack
from app.models.search_history import SearchHistory
from app.utils.audit import log_action
from app.schemas.property import (
    PropertyCreate,
    PropertyUpdate
)
from typing import Optional, List
from jose import jwt, JWTError

SECRET_KEY = "mysecretkey123"
ALGORITHM = "HS256"

router = APIRouter(
    prefix="/properties",
    tags=["Properties"]
)

user_router = APIRouter(
    prefix="/users",
    tags=["User Tracking"]
)

def get_optional_user(request: Request):
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ")[1]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None

@router.get("/")
def get_properties(
    request: Request,
    city: Optional[str] = None,
    locality: Optional[str] = None,
    property_type: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    sort_by: Optional[str] = None,
    db: Session = Depends(get_db)
):
    # Log search query
    current_user = get_optional_user(request)
    if current_user and (city or locality or min_price or max_price):
        search_record = SearchHistory(
            user_id=current_user["user_id"],
            query=None,
            city=city,
            locality=locality,
            min_price=min_price,
            max_price=max_price
        )
        db.add(search_record)
        db.commit()

    query = (
        db.query(Property)
        .filter(
            Property.is_approved == True,
            Property.is_available == True
        )
    )

    if city:
        query = query.filter(
            Property.city.ilike(f"%{city}%")
        )

    if locality:
        query = query.filter(
            Property.locality.ilike(f"%{locality}%")
        )

    if property_type:
        query = query.filter(
            Property.property_type == property_type
        )

    if min_price:
        query = query.filter(
            Property.price >= min_price
        )

    if max_price:
        query = query.filter(
            Property.price <= max_price
        )

    if sort_by == "price_asc":
        query = query.order_by(
            Property.price.asc()
        )

    elif sort_by == "price_desc":
        query = query.order_by(
            Property.price.desc()
        )

    return query.all()

@router.post("/")
def create_property(
    property: PropertyCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] not in ["seller", "agency"]:
        raise HTTPException(
            status_code=403,
            detail="Only sellers and agencies can create properties"
        )

    new_property = Property(
        title=property.title,
        description=property.description,
        price=property.price,
        city=property.city,
        locality=property.locality,
        property_type=property.property_type,
        status="available",
        owner_id=current_user["user_id"],
        is_approved=False,
        area=property.area,
        bedrooms=property.bedrooms,
        bathrooms=property.bathrooms,
        location=property.location,
        amenities=property.amenities
    )

    db.add(new_property)
    db.commit()
    db.refresh(new_property)

    # Log lifecycle
    log_action(
        db=db,
        action="Property Created",
        user_id=current_user["user_id"],
        details=f"Property '{new_property.title}' (ID {new_property.id}) created by User ID {current_user['user_id']}",
        entity_type="property",
        entity_id=new_property.id
    )

    return {
        "id": new_property.id,
        "title": new_property.title,
        "description": new_property.description,
        "price": new_property.price,
        "city": new_property.city,
        "locality": new_property.locality,
        "property_type": new_property.property_type,
        "status": new_property.status,
        "owner_id": new_property.owner_id,
        "is_approved": new_property.is_approved,
        "area": new_property.area,
        "bedrooms": new_property.bedrooms,
        "bathrooms": new_property.bathrooms,
        "location": new_property.location,
        "amenities": new_property.amenities
    }


@router.get("/pending")
def pending_properties(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user["role"] != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admin allowed"
        )

    return (
        db.query(Property)
        .filter(
            Property.is_approved == False
        )
        .all()
    )

@router.get("/my/properties")
def my_properties(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return (
        db.query(Property)
        .filter(
            Property.owner_id ==
            current_user["user_id"]
        )
        .all()
    )

# New comparison and recommendation endpoints (placed before /{property_id} to prevent path matching conflicts)
from app.models.favorite import Favorite

@router.get("/compare")
def compare_properties(
    id: List[int] = Query(...),
    db: Session = Depends(get_db)
):
    properties = db.query(Property).filter(Property.id.in_(id)).all()
    result = []
    for p in properties:
        result.append({
            "id": p.id,
            "title": p.title,
            "price": p.price,
            "city": p.city,
            "locality": p.locality,
            "property_type": p.property_type,
            "area": p.area,
            "bedrooms": p.bedrooms,
            "bathrooms": p.bathrooms,
            "location": p.location,
            "amenities": [a.strip() for a in p.amenities.split(",")] if p.amenities else []
        })
    return result

@router.get("/recommendations")
def get_recommendations(
    property_id: Optional[int] = None,
    db: Session = Depends(get_db),
    request: Request = None
):
    # Similar Properties
    similar = []
    if property_id:
        target_prop = db.query(Property).filter(Property.id == property_id).first()
        if target_prop:
            similar = db.query(Property).filter(
                Property.id != property_id,
                Property.is_approved == True,
                Property.is_available == True,
                Property.city == target_prop.city,
                Property.price >= target_prop.price * 0.7,
                Property.price <= target_prop.price * 1.3
            ).limit(5).all()
    
    # User Profile Extraction
    pref_city = None
    pref_locality = None
    est_budget = None
    
    current_user = get_optional_user(request)
    if current_user:
        uid = current_user["user_id"]
        latest_searches = db.query(SearchHistory).filter(SearchHistory.user_id == uid).order_by(SearchHistory.searched_at.desc()).limit(10).all()
        cities = [s.city for s in latest_searches if s.city]
        localities = [s.locality for s in latest_searches if s.locality]
        
        if cities:
            pref_city = max(set(cities), key=cities.count)
        if localities:
            pref_locality = max(set(localities), key=localities.count)
            
        prices = [s.max_price for s in latest_searches if s.max_price]
        favs = db.query(Favorite).join(Property, Property.id == Favorite.property_id).filter(Favorite.user_id == uid).all()
        for f in favs:
            prop = db.query(Property).filter(Property.id == f.property_id).first()
            if prop:
                prices.append(prop.price)
                if not pref_city:
                    pref_city = prop.city
                if not pref_locality:
                    pref_locality = prop.locality
                    
        if prices:
            est_budget = sum(prices) / len(prices)
            
    if not est_budget:
        avg_price = db.query(func.avg(Property.price)).filter(Property.is_approved == True, Property.is_available == True).scalar()
        est_budget = float(avg_price) if avg_price is not None else 10000000.0

    # Build recommendations query
    rec_query = db.query(Property).filter(
        Property.is_approved == True,
        Property.is_available == True
    )
    if pref_city:
        rec_query = rec_query.filter(Property.city.ilike(f"%{pref_city}%"))
    if est_budget:
        rec_query = rec_query.filter(
            Property.price >= est_budget * 0.5,
            Property.price <= est_budget * 1.5
        )
    
    if property_id:
        rec_query = rec_query.filter(Property.id != property_id)
        
    recommended = rec_query.limit(5).all()
    
    if not recommended:
        recommended = db.query(Property).filter(
            Property.is_approved == True,
            Property.is_available == True
        ).order_by(Property.id.desc()).limit(5).all()

    return {
        "similar_properties": similar,
        "recommended_properties": recommended
    }

@router.get("/{property_id}")

def get_property(
    property_id: int,
    request: Request,
    db: Session = Depends(get_db)
):
    property = (
        db.query(Property)
        .filter(Property.id == property_id)
        .first()
    )

    if not property:
        raise HTTPException(
            status_code=404,
            detail="Property not found"
        )

    # Track visit/view
    current_user = get_optional_user(request)
    ip_address = request.client.host if request.client else None
    uid = current_user["user_id"] if current_user else None
    
    visit_record = PropertyVisitTrack(
        property_id=property_id,
        user_id=uid,
        ip_address=ip_address
    )
    db.add(visit_record)
    db.commit()

    return property

@router.put("/{property_id}")
def update_property(
    property_id: int,
    property_data: PropertyUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    property = (
        db.query(Property)
        .filter(Property.id == property_id)
        .first()
    )

    if not property:
        raise HTTPException(
            status_code=404,
            detail="Property not found"
        )

    if property.owner_id != current_user["user_id"]:
        raise HTTPException(
            status_code=403,
            detail="Not allowed"
        )

    property.title = property_data.title
    property.description = property_data.description
    property.price = property_data.price
    property.city = property_data.city
    property.locality = property_data.locality
    property.property_type = property_data.property_type
    property.area = property_data.area
    property.bedrooms = property_data.bedrooms
    property.bathrooms = property_data.bathrooms
    property.location = property_data.location
    property.amenities = property_data.amenities

    db.commit()

    return {
        "message": "Property updated"
    }



@router.delete("/{property_id}")
def delete_property(
    property_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    property = (
        db.query(Property)
        .filter(Property.id == property_id)
        .first()
    )

    if not property:
        raise HTTPException(
            status_code=404,
            detail="Property not found"
        )

    if property.owner_id != current_user["user_id"]:
        raise HTTPException(
            status_code=403,
            detail="Not allowed"
        )

    db.delete(property)
    db.commit()

    return {
        "message": "Property deleted"
    }

@router.put("/approve/{property_id}")
def approve_property(
    property_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    if current_user["role"] != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admin allowed"
        )

    property = (
        db.query(Property)
        .filter(Property.id == property_id)
        .first()
    )

    if not property:
        raise HTTPException(
            status_code=404,
            detail="Property not found"
        )

    property.is_approved = True

    create_notification(
        db=db,
        user_id=property.owner_id,
        message="Your property has been approved"
    )

    db.commit()

    log_action(
        db=db,
        action="Property Approved",
        user_id=current_user["user_id"],
        details=f"Property '{property.title}' (ID {property_id}) approved by Admin ID {current_user['user_id']}",
        entity_type="property",
        entity_id=property_id
    )

    return {
        "message": "Property Approved"
    }


@router.put("/reject/{property_id}")
def reject_property(
    property_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    if current_user["role"] != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admin can reject properties"
        )

    property = (
        db.query(Property)
        .filter(Property.id == property_id)
        .first()
    )

    if not property:
        raise HTTPException(
            status_code=404,
            detail="Property not found"
        )

    property.is_approved = False

    db.commit()

    log_action(
        db=db,
        action="Property Rejected",
        user_id=current_user["user_id"],
        details=f"Property '{property.title}' (ID {property_id}) rejected by Admin ID {current_user['user_id']}",
        entity_type="property",
        entity_id=property_id
    )

    return {
        "message": "Property rejected"
    }

# Removed redundant end endpoints


@router.get("/{property_id}/timeline")
def get_property_timeline(
    property_id: int,
    db: Session = Depends(get_db)
):
    from app.models.audit_log import AuditLog
    from app.models.user import User
    
    logs = db.query(AuditLog).filter(
        AuditLog.entity_type == "property",
        AuditLog.entity_id == property_id
    ).order_by(AuditLog.timestamp.desc()).all()
    
    timeline = []
    for log in logs:
        user = db.query(User).filter(User.id == log.user_id).first()
        timeline.append({
            "id": log.id,
            "action": log.action,
            "user_name": user.name if user else "System",
            "details": log.details,
            "timestamp": log.timestamp
        })
    return timeline

@user_router.get("/recently-viewed")
def get_recently_viewed(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    uid = current_user["user_id"]
    
    last_viewed_sub = db.query(
        PropertyVisitTrack.property_id,
        func.max(PropertyVisitTrack.viewed_at).label("latest_view")
    ).filter(PropertyVisitTrack.user_id == uid).group_by(PropertyVisitTrack.property_id).subquery()
    
    last_viewed_records = db.query(Property).join(
        last_viewed_sub, Property.id == last_viewed_sub.c.property_id
    ).order_by(last_viewed_sub.c.latest_view.desc()).limit(10).all()
    
    most_viewed_sub = db.query(
        PropertyVisitTrack.property_id,
        func.count(PropertyVisitTrack.id).label("view_count")
    ).filter(PropertyVisitTrack.user_id == uid).group_by(PropertyVisitTrack.property_id).subquery()
    
    most_viewed_records = db.query(Property).join(
        most_viewed_sub, Property.id == most_viewed_sub.c.property_id
    ).order_by(most_viewed_sub.c.view_count.desc()).limit(10).all()
    
    return {
        "last_viewed": last_viewed_records,
        "most_viewed": most_viewed_records
    }



