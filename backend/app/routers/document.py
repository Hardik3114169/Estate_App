from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.property import Property
from app.models.document import PropertyDocument
from app.utils.audit import log_action
import uuid
import shutil
import os

router = APIRouter(
    tags=["Property Documents"]
)

VALID_DOCUMENT_TYPES = [
    "Sale Deed",
    "Registry",
    "Floor Plan",
    "Property Tax Receipt",
    "Ownership Proof",
    "RERA Certificate",
    "NOC",
    "Building Approval"
]

@router.post("/properties/{property_id}/documents")
def upload_property_document(
    property_id: int,

    document_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if document_type not in VALID_DOCUMENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid document type. Must be one of: {', '.join(VALID_DOCUMENT_TYPES)}"
        )

    # Find property
    prop = db.query(Property).filter(Property.id == property_id).first()
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )

    # Auth check: sellers, agencies, admins
    if current_user["role"] not in ["seller", "agency", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only agencies, sellers, and admins can upload property documents"
        )

    # Ownership check for sellers and agencies
    if current_user["role"] != "admin" and prop.owner_id != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not own this property"
        )

    # Save file
    filename = f"doc_{uuid.uuid4()}_{file.filename}"
    filepath = f"uploads/{filename}"

    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    new_doc = PropertyDocument(
        property_id=property_id,
        document_type=document_type,
        file_url=filepath,
        uploaded_by=current_user["user_id"]
    )
    db.add(new_doc)
    db.commit()
    db.refresh(new_doc)

    # Log action
    log_action(
        db=db,
        action="Document Uploaded",
        user_id=current_user["user_id"],
        details=f"Document '{document_type}' uploaded for Property ID {property_id}",
        entity_type="property",
        entity_id=property_id
    )

    return {
        "id": new_doc.id,
        "property_id": new_doc.property_id,
        "document_type": new_doc.document_type,
        "file_url": new_doc.file_url,
        "uploaded_by": new_doc.uploaded_by,
        "uploaded_at": new_doc.uploaded_at
    }


@router.get("/properties/{property_id}/documents")
def get_property_documents(
    property_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Find property
    prop = db.query(Property).filter(Property.id == property_id).first()
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )

    # Allow buyers/agents to read if they have permission, or simplify: let authenticated users view documents
    docs = db.query(PropertyDocument).filter(PropertyDocument.property_id == property_id).all()
    return docs

@router.delete("/documents/{document_id}")
def delete_property_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    doc = db.query(PropertyDocument).filter(PropertyDocument.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found"
        )

    prop = db.query(Property).filter(Property.id == doc.property_id).first()
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Associated property not found"
        )

    # Auth check
    if current_user["role"] != "admin" and prop.owner_id != current_user["user_id"] and doc.uploaded_by != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to delete this document"
        )

    # Delete local file if it exists
    if os.path.exists(doc.file_url):
        try:
            os.remove(doc.file_url)
        except Exception as e:
            print(f"Error removing file {doc.file_url}: {e}")

    db.delete(doc)
    db.commit()

    log_action(
        db=db,
        action="Document Deleted",
        user_id=current_user["user_id"],
        details=f"Document ID {document_id} of type '{doc.document_type}' deleted from Property ID {doc.property_id}",
        entity_type="property",
        entity_id=doc.property_id
    )

    return {"message": "Document deleted successfully"}
