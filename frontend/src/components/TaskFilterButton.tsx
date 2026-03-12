import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

export function TaskFilterButton() {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeCategory = searchParams.get('category');
  const isOnTasks = location.pathname.startsWith('/tasks');

  useEffect(() => {
    api.categories({ profile }).then(setCategories).catch(() => {});
  }, [profile, open]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isOnNotes = location.pathname.startsWith('/notes');
  const isOnCalendar = location.pathname.startsWith('/calendar');

  const selectCategory = (category: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (category) {
      next.set('category', category);
    } else {
      next.delete('category');
    }
    setOpen(false);
    if (isOnTasks || isOnNotes || isOnCalendar) {
      setSearchParams(next);
    } else {
      navigate({ pathname: '/tasks', search: next.toString() });
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative w-[15ch] min-w-[15ch] py-2 rounded text-sm font-medium transition flex items-center justify-center gap-1 text-white shadow-md border border-[#d26b60]/50 bg-[linear-gradient(to_bottom,#dd9088,#9f382d,#501c16)] hover:bg-[linear-gradient(to_bottom,#e9b5af,#c74638,#772a22)] overflow-hidden before:content-[''] before:absolute before:inset-0 before:bg-gradient-to-b before:from-white/25 before:via-transparent before:to-transparent before:pointer-events-none"
        title={activeCategory ? activeCategory : 'All categories'}
      >
        <span className="truncate">{activeCategory || 'ALL'}</span>
        <span className="opacity-80 shrink-0">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <ul className="absolute right-0 mt-1 max-h-48 w-48 overflow-auto rounded border border-zinc-700 bg-zinc-800 py-1 shadow-xl z-50">
          <li>
            <button
              type="button"
              className={`w-full text-left px-3 py-2 text-sm hover:bg-zinc-700 ${
                !activeCategory ? 'bg-zinc-600 text-zinc-100' : 'text-zinc-300'
              }`}
              onClick={() => selectCategory(null)}
            >
              All categories
            </button>
          </li>
          {categories.length === 0 ? (
            <li className="px-3 py-2 text-sm text-zinc-500">No categories yet</li>
          ) : (
            categories.map((cat) => (
              <li key={cat}>
                <button
                  type="button"
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-zinc-700 ${
                    activeCategory === cat ? 'bg-zinc-600 text-zinc-100' : 'text-zinc-300'
                  }`}
                  onClick={() => selectCategory(cat)}
                >
                  {cat}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
