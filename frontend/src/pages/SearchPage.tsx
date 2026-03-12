import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, type SearchHit } from '../api/client';
import { useApp } from '../context/AppContext';

const TYPE_LABEL: Record<string, string> = {
  task: 'Task',
  note: 'Note',
  date_note: 'Calendar Note',
};

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [results, setResults] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { profile } = useApp();

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const list = await api.search(q, { profile });
        setResults(list);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [query, profile]);

  const go = (hit: SearchHit) => {
    if (hit.type === 'task') {
      navigate(`/tasks/${hit.id}`);
    } else if (hit.type === 'note' || hit.type === 'date_note') {
      navigate(`/notes/${hit.id}`);
    }
  };

  return (
    <div className="p-4 flex flex-col h-full overflow-auto">
      {loading && <div className="text-zinc-500 text-sm mb-2">Searching…</div>}
      <ul className="flex flex-col gap-2">
        {results.map((hit) => (
          <li
            key={`${hit.type}-${hit.id}`}
            className="p-3 rounded bg-zinc-800 border border-zinc-700 cursor-pointer hover:bg-zinc-700 text-left flex items-center gap-3"
            onClick={() => go(hit)}
          >
            <span className="text-xs text-zinc-500 uppercase shrink-0 w-24">{TYPE_LABEL[hit.type] || hit.type}</span>
            <span className="font-medium text-zinc-200 truncate flex-1">{hit.title}</span>
          </li>
        ))}
      </ul>
      {!loading && query.trim() && results.length === 0 && (
        <div className="text-zinc-500 text-sm">No results.</div>
      )}
      {!loading && !query.trim() && (
        <div className="text-zinc-500 text-sm">Type in the search field to find tasks, notes, and calendar notes.</div>
      )}
    </div>
  );
}
