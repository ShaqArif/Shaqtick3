from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models import Task, Note

router = APIRouter(prefix="/api", tags=["categories"])
PROFILES = ("Work", "Personal")


@router.get("/categories", response_model=list[str])
def list_categories(profile: Optional[str] = None, db: Session = Depends(get_db)):
    task_q = db.query(Task.category).filter(Task.category != "")
    note_q = db.query(Note.category).filter(Note.category != "")
    if profile and profile in PROFILES:
        task_q = task_q.filter(Task.profile == profile)
        note_q = note_q.filter(Note.profile == profile)
    task_rows = task_q.distinct().all()
    note_rows = note_q.distinct().all()
    seen = set()
    result = []
    for (cat,) in task_rows + note_rows:
        if cat and cat not in seen:
            seen.add(cat)
            result.append(cat)
    result.sort()
    return result
