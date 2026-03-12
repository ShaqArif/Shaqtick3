from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import DateNote, Note
from schemas import DateNoteCreate, DateNoteOut, NoteOut

router = APIRouter(prefix="/api/date_notes", tags=["date_notes"])
PROFILES = ("Work", "Personal")


@router.get("", response_model=list[DateNoteOut])
def list_date_notes(
    from_date: date | None = Query(None),
    to_date: date | None = Query(None),
    profile: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
):
    q = db.query(DateNote).join(Note)
    if from_date:
        q = q.filter(DateNote.note_date >= from_date)
    if to_date:
        q = q.filter(DateNote.note_date <= to_date)
    if profile and profile in PROFILES:
        q = q.filter(Note.profile == profile)
    if category:
        q = q.filter(Note.category == category)
    return q.order_by(DateNote.note_date).all()


@router.post("", response_model=DateNoteOut, status_code=201)
def attach_note_to_date(payload: DateNoteCreate, db: Session = Depends(get_db)):
    note = db.query(Note).filter(Note.id == payload.note_id).first()
    if not note:
        raise HTTPException(404, "Note not found")
    date_note = DateNote(note_date=payload.note_date, note_id=payload.note_id)
    db.add(date_note)
    db.commit()
    db.refresh(date_note)
    return date_note


@router.delete("/{date_note_id}", status_code=204)
def remove_date_note(date_note_id: int, db: Session = Depends(get_db)):
    dn = db.query(DateNote).filter(DateNote.id == date_note_id).first()
    if not dn:
        raise HTTPException(404, "Date note not found")
    db.delete(dn)
    db.commit()
    return None
