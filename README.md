# ShaqTick

A keyboard-first task management app: tasks, notes, and calendar with local SQLite storage. React + Vite frontend, FastAPI backend.

For overview, architecture, and conventions see **[AGENTS.md](AGENTS.md)**.

## Quick start

**Setup**

1. Clone the repo.
2. **Frontend**: `npm install` (from project root or `frontend`).
3. **Backend**: Create a venv, then `pip install -r requirements.txt`. Use a `.env` file or env vars if the backend needs config (e.g. DB path, CORS).
4. **Database**: SQLite; tables are created automatically when the backend starts (SQLAlchemy).

**Run locally**

- Frontend: `npm run dev` (Vite, usually http://localhost:5173).
- Backend: from backend directory, `uvicorn main:app --reload`. Ensure the frontend API URL matches (e.g. Vite proxy or `VITE_API_URL`).

**Build**

- Frontend: `npm run build` → `dist/` (e.g. deploy to Vercel).
- Backend: run with a production ASGI server (e.g. `uvicorn main:app --host 0.0.0.0 --port 8000`).

**Tests**

- Frontend: `npm test`. Backend: `pytest`.
- E2E: `npx playwright test`.
