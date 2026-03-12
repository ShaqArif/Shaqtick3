from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel

from database import get_db
from models import Task, Note, DateNote, Comment

router = APIRouter(prefix="/api/search", tags=["search"])
PROFILES = ("Work", "Personal")


class SearchHit(BaseModel):
    type: str
    id: int
    title: str
    snippet: str
    updated_at: str | None = None
    note_date: date | None = None


@router.get("", response_model=list[SearchHit])
def search(
    q: str = Query(..., min_length=1),
    profile: Optional[str] = None,
    db: Session = Depends(get_db),
):
    if not q or len(q.strip()) == 0:
        return []
    term = f"%{q.strip().lower()}%"
    results: list[SearchHit] = []

    task_q = db.query(Task).filter(
        or_(
            Task.title.ilike(term),
            Task.details.ilike(term),
            Task.id.in_(db.query(Comment.task_id).filter(Comment.content.ilike(term)).distinct()),
        )
    )
    if profile and profile in PROFILES:
        task_q = task_q.filter(Task.profile == profile)
    tasks = task_q.limit(20).all()
    for t in tasks:
        snippet = (t.details or "")[:200] or t.title
        results.append(
            SearchHit(
                type="task",
                id=t.id,
                title=t.title,
                snippet=snippet,
                updated_at=t.updated_at.isoformat() if t.updated_at else None,
            )
        )

    note_q = db.query(Note).filter(Note.title.ilike(term) | Note.content.ilike(term))
    if profile and profile in PROFILES:
        note_q = note_q.filter(Note.profile == profile)
    notes = note_q.limit(20).all()
    for n in notes:
        snippet = (n.content or "")[:200] or n.title
        results.append(
            SearchHit(
                type="note",
                id=n.id,
                title=n.title,
                snippet=snippet,
                updated_at=n.updated_at.isoformat() if n.updated_at else None,
            )
        )

    date_note_q = (
        db.query(DateNote, Note)
        .join(Note, DateNote.note_id == Note.id)
        .filter(Note.title.ilike(term) | Note.content.ilike(term))
    )
    if profile and profile in PROFILES:
        date_note_q = date_note_q.filter(Note.profile == profile)
    date_notes = date_note_q.limit(20).all()
    for dn, note in date_notes:
        results.append(
            SearchHit(
                type="date_note",
                id=note.id,
                title=note.title,
                snippet=(note.content or "")[:200] or note.title,
                updated_at=note.updated_at.isoformat() if note.updated_at else None,
                note_date=dn.note_date,
            )
        )

    return results
