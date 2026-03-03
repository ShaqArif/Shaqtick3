from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from config import CORS_ORIGINS
from database import engine, Base, get_db
from models import Task, Comment, Note, DateNote
from routers import tasks, notes, date_notes, search, categories


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    # Migration: add profile column if missing, set existing rows to Work
    with engine.begin() as conn:
        for table in ("tasks", "notes"):
            try:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN profile VARCHAR(20) DEFAULT 'Work'"))
            except Exception:
                pass  # Column may already exist
        try:
            conn.execute(text("UPDATE tasks SET profile = 'Work' WHERE profile IS NULL OR profile = ''"))
        except Exception:
            pass
        try:
            conn.execute(text("UPDATE notes SET profile = 'Work' WHERE profile IS NULL OR profile = ''"))
        except Exception:
            pass
    yield


app = FastAPI(title="ShaqTick API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(tasks.router)
app.include_router(notes.router)
app.include_router(date_notes.router)
app.include_router(search.router)
app.include_router(categories.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
