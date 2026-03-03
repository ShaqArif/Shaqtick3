import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { TaskFilterButton } from './TaskFilterButton';
import { ProfileToggle } from './ProfileToggle';

const nav = [
  { path: '/tasks', label: 'Tasks', shortcut: 'Ctrl+1' },
  { path: '/notes', label: 'Notes', shortcut: 'Ctrl+2' },
  { path: '/calendar', label: 'Calendar', shortcut: 'Ctrl+3' },
  { path: '/options', label: 'Options' },
];

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { toasts, removeToast } = useApp();

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-200">
      {/* Status/Search bar: Tasks, Notes, Calendar, Options, Search box, Status */}
      <header className="flex items-center gap-4 px-4 py-2 border-b border-zinc-800 bg-zinc-900/80 shrink-0">
        <nav className="flex items-center gap-1">
          {nav.map(({ path, label, shortcut }) => (
            <Link
              key={path}
              to={path}
              className={`px-3 py-2 rounded text-sm font-medium transition ${
                location.pathname.startsWith(path)
                  ? 'bg-zinc-700 text-white'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
              title={shortcut ? `${label} (${shortcut})` : label}
            >
              {label}
              {shortcut && <span className="ml-1.5 text-xs opacity-70">{shortcut}</span>}
            </Link>
          ))}
        </nav>
        <div className="flex-1 flex justify-end items-center gap-2">
          <Link
            to="/search"
            className="px-3 py-2 rounded text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition"
          >
            Search
          </Link>
          <TaskFilterButton />
          <ProfileToggle />
        </div>
      </header>

      <main className="flex-1 min-h-0 flex flex-col">{children}</main>

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2 rounded shadow-lg text-sm ${
              t.type === 'error' ? 'bg-red-900/90 text-red-100' : t.type === 'success' ? 'bg-emerald-900/90 text-emerald-100' : 'bg-zinc-800 text-zinc-200'
            }`}
          >
            {t.message}
            <button type="button" className="ml-2 opacity-70 hover:opacity-100" onClick={() => removeToast(t.id)} aria-label="Dismiss">
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
