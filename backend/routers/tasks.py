from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import Task, Comment
from schemas import (
    TaskCreate,
    TaskUpdate,
    TaskOut,
    TaskListItem,
    CommentCreate,
    CommentOut,
)

router = APIRouter(prefix="/api/tasks", tags=["tasks"])
PROFILES = ("Work", "Personal")
TODAY = date.today()


@router.get("", response_model=list[TaskListItem])
def list_tasks(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category: Optional[str] = None,
    profile: Optional[str] = None,
    hide_completed: bool = False,
    sort: str = "updated_at",
    order: str = "desc",
    db: Session = Depends(get_db),
):
    q = db.query(Task)
    if status:
        q = q.filter(Task.status == status)
    if priority:
        q = q.filter(Task.priority == priority)
    if category:
        q = q.filter(Task.category == category)
    if profile and profile in PROFILES:
        q = q.filter(Task.profile == profile)
    if hide_completed:
        q = q.filter(Task.completed == False)
    order_col = getattr(Task, sort, Task.updated_at)
    q = q.order_by(order_col.desc() if order == "desc" else order_col.asc())
    return q.all()


@router.post("", response_model=TaskOut, status_code=201)
def create_task(payload: TaskCreate, db: Session = Depends(get_db)):
    cat = (payload.category or "").strip().upper()[:15]
    prof = payload.profile if payload.profile in PROFILES else "Personal"
    task = Task(
        title=payload.title,
        details=payload.details or "",
        priority=payload.priority,
        status=payload.status,
        category=cat,
        profile=prof,
        due_date=payload.due_date or TODAY,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return db.query(Task).options(joinedload(Task.comments)).filter(Task.id == task.id).first()


@router.get("/{task_id}", response_model=TaskOut)
def get_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).options(joinedload(Task.comments)).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(404, "Task not found")
    return task


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(task_id: int, payload: TaskUpdate, db: Session = Depends(get_db)):
    task = db.query(Task).options(joinedload(Task.comments)).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(404, "Task not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        if k == "category" and v is not None:
            v = str(v).strip().upper()[:15]
        if k == "profile" and v is not None and v not in PROFILES:
            v = "Personal"
        setattr(task, k, v)
    db.commit()
    db.refresh(task)
    return db.query(Task).options(joinedload(Task.comments)).filter(Task.id == task_id).first()


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(404, "Task not found")
    db.delete(task)
    db.commit()
    return None


@router.post("/{task_id}/comments", response_model=CommentOut, status_code=201)
def add_comment(task_id: int, payload: CommentCreate, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(404, "Task not found")
    comment = Comment(content=payload.content, task_id=task_id)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment
