from datetime import date
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel

from database import get_db
from models import Task, Note, DateNote

router = APIRouter(prefix="/api/search", tags=["search"])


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
    db: Session = Depends(get_db),
):
    if not q or len(q.strip()) == 0:
        return []
    term = f"%{q.strip().lower()}%"
    results: list[SearchHit] = []

    tasks = (
        db.query(Task)
        .filter(Task.title.ilike(term) | Task.details.ilike(term))
        .limit(20)
        .all()
    )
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

    notes = (
        db.query(Note)
        .filter(Note.title.ilike(term) | Note.content.ilike(term))
        .limit(20)
        .all()
    )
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

    date_notes = (
        db.query(DateNote, Note)
        .join(Note, DateNote.note_id == Note.id)
        .filter(Note.title.ilike(term) | Note.content.ilike(term))
        .limit(20)
        .all()
    )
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
