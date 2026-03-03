from datetime import date, datetime
from pydantic import BaseModel, field_validator


class TaskCreate(BaseModel):
    title: str
    details: str = ""
    priority: str = "Medium"
    status: str = "Not Started"
    category: str = ""
    profile: str = "Personal"
    due_date: date | None = None


class TaskUpdate(BaseModel):
    title: str | None = None
    details: str | None = None
    priority: str | None = None
    status: str | None = None
    category: str | None = None
    profile: str | None = None
    due_date: date | None = None
    completed: bool | None = None


class CommentCreate(BaseModel):
    content: str


class CommentOut(BaseModel):
    id: int
    content: str
    task_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class TaskListItem(BaseModel):
    id: int
    title: str
    details: str
    priority: str
    status: str
    category: str
    profile: str
    due_date: date | None
    completed: bool
    created_at: datetime
    updated_at: datetime

    @field_validator("profile", mode="before")
    @classmethod
    def profile_default(cls, v):
        return v or "Work"

    class Config:
        from_attributes = True


class TaskOut(BaseModel):
    id: int
    title: str
    details: str
    priority: str
    status: str
    category: str
    profile: str
    due_date: date | None
    completed: bool
    created_at: datetime
    updated_at: datetime
    comments: list[CommentOut] = []

    @field_validator("profile", mode="before")
    @classmethod
    def profile_default(cls, v):
        return v or "Work"

    class Config:
        from_attributes = True


class NoteCreate(BaseModel):
    title: str
    category: str = ""
    profile: str = "Personal"
    content: str = ""


class NoteUpdate(BaseModel):
    title: str | None = None
    category: str | None = None
    profile: str | None = None
    content: str | None = None


class NoteOut(BaseModel):
    id: int
    title: str
    category: str
    profile: str
    content: str
    created_at: datetime
    updated_at: datetime

    @field_validator("profile", mode="before")
    @classmethod
    def profile_default(cls, v):
        return v or "Work"

    class Config:
        from_attributes = True


class DateNoteCreate(BaseModel):
    note_date: date
    note_id: int


class DateNoteOut(BaseModel):
    id: int
    note_date: date
    note_id: int
    created_at: datetime

    class Config:
        from_attributes = True
