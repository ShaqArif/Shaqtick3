import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { TaskDetail } from './pages/TaskDetail';
import { TaskListPlaceholder } from './pages/TaskListPlaceholder';
import { TasksLayout } from './pages/TasksLayout';
import { NoteDetail } from './pages/NoteDetail';
import { NotesLayout } from './pages/NotesLayout';
import { NoteListPlaceholder } from './pages/NoteListPlaceholder';
import { CalendarPage } from './pages/CalendarPage';
import { SearchPage } from './pages/SearchPage';
import { OptionsPage } from './pages/OptionsPage';
import { CREATE_CALENDAR_NOTE_EVENT } from './constants/shortcuts';

function GlobalShortcuts() {
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        e.stopPropagation();
        const path = location.pathname;
        if (path.startsWith('/notes')) {
          navigate('/notes/new', { replace: false });
        } else if (path.startsWith('/calendar')) {
          window.dispatchEvent(new CustomEvent(CREATE_CALENDAR_NOTE_EVENT));
        } else {
          navigate('/tasks/new', { replace: false });
        }
        return;
      }
      if (e.ctrlKey && e.key === '1') {
        e.preventDefault();
        navigate('/tasks');
        return;
      }
      if (e.ctrlKey && e.key === '2') {
        e.preventDefault();
        navigate('/notes');
        return;
      }
      if (e.ctrlKey && e.key === '3') {
        e.preventDefault();
        navigate('/calendar');
        return;
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [navigate, location.pathname]);
  return null;
}

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <GlobalShortcuts />
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/tasks" replace />} />
            <Route path="/tasks" element={<TasksLayout />}>
              <Route index element={<TaskListPlaceholder />} />
              <Route path=":id" element={<TaskDetailWithKey />} />
            </Route>
            <Route path="/notes" element={<NotesLayout />}>
              <Route index element={<NoteListPlaceholder />} />
              <Route path="new" element={<NoteDetail />} />
              <Route path=":id" element={<NoteDetail />} />
            </Route>
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/options" element={<OptionsPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
}

function TaskDetailWithKey() {
  const location = useLocation();
  return <TaskDetail key={location.pathname} />;
}

export default App;
