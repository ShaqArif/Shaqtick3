import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

export function TaskFilterButton() {
  const location = useLocation();
  const { profile } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeCategory = searchParams.get('category');
  const isOnTasks = location.pathname.startsWith('/tasks');

  useEffect(() => {
    if (isOnTasks) {
      api.categories({ profile }).then(setCategories).catch(() => {});
    }
  }, [isOnTasks, profile]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectCategory = (category: string | null) => {
    if (category) {
      const next = new URLSearchParams(searchParams);
      next.set('category', category);
      setSearchParams(next);
    } else {
      const next = new URLSearchParams(searchParams);
      next.delete('category');
      setSearchParams(next);
    }
    setOpen(false);
  };

  if (!isOnTasks) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative w-[15ch] min-w-[15ch] py-2 rounded text-sm font-medium transition flex items-center justify-center gap-1 text-zinc-900 shadow-md border border-amber-400/40 bg-gradient-to-b from-amber-300/30 via-amber-500 to-amber-700 hover:from-amber-400/40 hover:via-amber-500 hover:to-amber-600 overflow-hidden before:content-[''] before:absolute before:inset-0 before:bg-gradient-to-b before:from-white/25 before:via-transparent before:to-transparent before:pointer-events-none"
        title={activeCategory ? activeCategory : 'All categories'}
      >
        <span className="truncate">{activeCategory || 'ALL'}</span>
        <span className="text-amber-900/70 shrink-0">{open ? '▲' : '▼'}</span>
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
