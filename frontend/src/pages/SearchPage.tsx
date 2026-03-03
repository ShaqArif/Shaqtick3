import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type SearchHit } from '../api/client';

export function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const runSearch = useCallback(async () => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const list = await api.search(q);
      setResults(list);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') runSearch();
  };

  const go = (hit: SearchHit) => {
    if (hit.type === 'task') navigate(`/tasks/${hit.id}`);
    else if (hit.type === 'note' || hit.type === 'date_note') navigate(`/notes/${hit.id}`);
  };

  return (
    <div className="p-4 flex flex-col h-full max-w-2xl mx-auto">
      <div className="flex gap-2 mb-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search tasks, notes…"
          className="flex-1 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          autoFocus
        />
        <button
          type="button"
          onClick={runSearch}
          className="px-4 py-2 rounded bg-zinc-600 hover:bg-zinc-500 text-zinc-200"
        >
          Search
        </button>
      </div>
      {loading && <div className="text-zinc-500 text-sm">Searching…</div>}
      <ul className="flex flex-col gap-2 overflow-auto">
        {results.map((hit) => (
          <li
            key={`${hit.type}-${hit.id}`}
            className="p-3 rounded bg-zinc-800 border border-zinc-700 cursor-pointer hover:bg-zinc-700 text-left"
            onClick={() => go(hit)}
          >
            <div className="text-xs text-zinc-500 uppercase">{hit.type}</div>
            <div className="font-medium text-zinc-200">{hit.title}</div>
            <div className="text-sm text-zinc-400 truncate">{hit.snippet}</div>
          </li>
        ))}
      </ul>
      {!loading && query.trim() && results.length === 0 && (
        <div className="text-zinc-500 text-sm">No results.</div>
      )}
    </div>
  );
}
