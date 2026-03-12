from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Note
from schemas import NoteCreate, NoteUpdate, NoteOut

router = APIRouter(prefix="/api/notes", tags=["notes"])
PROFILES = ("Work", "Personal")


@router.get("", response_model=list[NoteOut])
def list_notes(profile: Optional[str] = None, category: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Note).order_by(Note.updated_at.desc())
    if profile and profile in PROFILES:
        q = q.filter(Note.profile == profile)
    if category and category.strip():
        q = q.filter(Note.category == category.strip().upper())
    return q.all()


@router.post("", response_model=NoteOut, status_code=201)
def create_note(payload: NoteCreate, db: Session = Depends(get_db)):
    cat = (payload.category or "").strip().upper()[:15]
    prof = payload.profile if payload.profile in PROFILES else "Personal"
    note = Note(
        title=payload.title,
        category=cat,
        profile=prof,
        content=payload.content or "",
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


@router.get("/{note_id}", response_model=NoteOut)
def get_note(note_id: int, db: Session = Depends(get_db)):
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(404, "Note not found")
    return note


@router.patch("/{note_id}", response_model=NoteOut)
def update_note(note_id: int, payload: NoteUpdate, db: Session = Depends(get_db)):
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(404, "Note not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        if k == "category" and v is not None:
            v = str(v).strip().upper()[:15]
        if k == "profile" and v is not None and v not in PROFILES:
            v = "Personal"
        setattr(note, k, v)
    db.commit()
    db.refresh(note)
    return note


@router.delete("/{note_id}", status_code=204)
def delete_note(note_id: int, db: Session = Depends(get_db)):
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(404, "Note not found")
    db.delete(note)
    db.commit()
    return None
