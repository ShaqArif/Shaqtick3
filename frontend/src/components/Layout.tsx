import type { ReactNode } from 'react';
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { TaskFilterButton } from './TaskFilterButton';
import { ProfileToggle } from './ProfileToggle';

/* Button colours (left to right): deep-cyan | tea-green | prussian-blue | deep-garnet */
const nav = [
  {
    path: '/tasks',
    label: 'Tasks',
    shortcut: 'Ctrl+1',
    colors:
      'border-[#5bd7cb]/50 bg-[linear-gradient(to_bottom,#67e0d4,#28a498,#14524c)] hover:bg-[linear-gradient(to_bottom,#84e1d8,#32cdbe,#1e7b72)] text-white',
  },
  {
    path: '/notes',
    label: 'Notes',
    shortcut: 'Ctrl+2',
    colors:
      'border-[#add55d]/50 bg-[linear-gradient(to_bottom,#c2e085,#7aa22a,#3d5115)] hover:bg-[linear-gradient(to_bottom,#add55d,#99cb34,#5c7a1f)] text-white',
  },
  {
    path: '/calendar',
    label: 'Calendar',
    shortcut: 'Ctrl+3',
    colors:
      'border-[#5281e0]/50 bg-[linear-gradient(to_bottom,#7da1e8,#1f4ead,#0f2757)] hover:bg-[linear-gradient(to_bottom,#5281e0,#2662d9,#173b82)] text-white',
  },
  {
    path: '/options',
    label: 'Options',
    colors:
      'border-[#f83d3a]/50 bg-[linear-gradient(to_bottom,#fa6e6b,#c50a07,#620504)] hover:bg-[linear-gradient(to_bottom,#f83d3a,#f60d09,#940805)] text-white',
  },
];

const NAV_BTN_BASE =
  'relative w-[15ch] min-w-[15ch] py-2 rounded text-sm font-medium transition flex items-center justify-center gap-1 shadow-md overflow-hidden border before:content-[""] before:absolute before:inset-0 before:bg-gradient-to-b before:from-white/25 before:via-transparent before:to-transparent before:pointer-events-none';

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toasts, removeToast } = useApp();
  const [searchInput, setSearchInput] = useState('');
  const isSearch = location.pathname === '/search';
  const lastPathBeforeSearch = useRef('/tasks');

  useEffect(() => {
    if (isSearch) setSearchInput(searchParams.get('q') || '');
    else setSearchInput('');
  }, [isSearch, searchParams.get('q')]);

  const handleSearchInputChange = (value: string) => {
    setSearchInput(value);
    const trimmed = value.trim();
    if (trimmed) {
      if (!isSearch) lastPathBeforeSearch.current = location.pathname;
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      handleSearchClear();
    }
  };

  const handleSearchClear = () => {
    setSearchInput('');
    navigate(lastPathBeforeSearch.current || '/tasks');
  };

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-200">
      {/* Task bar: Tasks|Notes|Calendar|Options | Search (flex) | Category|Profile */}
      <header className="flex items-center gap-2 px-4 py-2 border-b border-zinc-800 bg-zinc-900/80 shrink-0">
        <nav className="flex items-center gap-2 shrink-0">
          {nav.map(({ path, label, shortcut, colors }) => (
            <Link
              key={path}
              to={path}
              className={`${NAV_BTN_BASE} bg-gradient-to-b ${colors} ${
                location.pathname.startsWith(path) ? 'ring-2 ring-white/50' : ''
              }`}
              title={shortcut ? `${label} (${shortcut})` : label}
            >
              {label}
              {shortcut && <span className="opacity-70 text-xs">{shortcut}</span>}
            </Link>
          ))}
        </nav>
        <div className="flex-1 min-w-0 relative">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => handleSearchInputChange(e.target.value)}
            placeholder="Search…"
            className="w-full pl-3 pr-8 py-2 rounded bg-[#0a1628] border border-slate-700 text-zinc-200 text-sm focus:outline-none focus:ring-1 focus:ring-slate-500 placeholder:text-zinc-500 [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-cancel-button]:hidden"
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleSearchClear}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 p-1"
              title="Clear search and return"
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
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
