# Task Manager Application

## Overview
A keyboard-first task management application designed for speed and efficiency. The application provides a unified interface for managing tasks, notes, and calendar events with a strong focus on keyboard navigation and control.

## Goals
1. **Keyboard-Centric Design**: All primary actions accessible via keyboard shortcuts
2. **Efficient Task Management**: Quick task creation, prioritization, and status updates
3. **Integrated Note System**: Rich text notes with categorization and search
4. **Calendar Integration**: Visual date tracking with note attachments
5. **Local First**: Self-contained application with local SQLite database

## Category Field Conventions
- **Max 15 characters**, **uppercase only**
- **Auto-complete**: Dynamically suggests previously entered categories as user types
- **Filter**: Task bar includes a blue Filter button (reflective finish) that presents all defined categories; selecting one filters the task list

## Key Architectural Decisions

### Authentication
- **Single User**: No authentication required - all data stored locally
- **Data Isolation**: Each profile maintains separate database

### State Management
- **React Context**: Global state for UI state, filters, and navigation
- **Local Storage Backup**: Additional persistence layer for critical UI state

### API Design
- **REST API**: Python backend with JSON:API-inspired endpoints
- **CORS Enabled**: Support for cross-origin requests between frontend and backend

### Error Handling
- **Toast Notifications**: Non-blocking error and success messages
- **Graceful Degradation**: Continue functioning with limited features if database access fails

### Testing Strategy
- **Unit Tests**: Core logic and utility functions
- **Integration Tests**: Critical user flows
- **E2E Tests**: Key scenarios using Playwright

## Development Workflow

### Setup
1. Clone repository
2. Install dependencies:
   - **Frontend**: From project root or `frontend` directory, run `npm install` (or `pnpm install` / `yarn`)
   - **Backend**: Create a virtual environment, then `pip install -r requirements.txt` (FastAPI, Uvicorn, SQLAlchemy, Pydantic)
   - **Database**: SQLite; schema is created automatically on first run via SQLAlchemy `Base.metadata.create_all`
3. **Environment**: Set database path and CORS origins via environment variables or a `.env` file in the backend root if needed

### Run locally
- **Frontend**: `npm run dev` (Vite dev server; typically http://localhost:5173)
- **Backend**: `uvicorn main:app --reload` from the backend directory (or the command specified in the backend README); ensure the API URL used by the frontend matches (e.g. proxy in Vite or `VITE_API_URL`)

### Build for production
- **Frontend**: `npm run build`; output is usually in `dist/` and can be deployed to Vercel
- **Backend**: Run with a production ASGI server (e.g. `uvicorn main:app --host 0.0.0.0 --port 8000`) and deploy to your chosen host

### Tests
- **Unit / integration**: Run frontend tests with `npm test` (or the script defined in `package.json`). Run backend tests with `pytest` (or the test runner configured in the backend).
- **E2E**: Use Playwright as per project script (e.g. `npx playwright test`).