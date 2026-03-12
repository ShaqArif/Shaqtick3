import { useCallback, useEffect, useState, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, type Note } from '../api/client';
import { useApp } from '../context/AppContext';

export function NoteList() {
  const navigate = useNavigate();
  const { id: routeId } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const categoryFilter = searchParams.get('category') || undefined;
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile, showToast, noteListVersion } = useApp();
  const listPaneRef = useRef<HTMLDivElement>(null);
  const hasLoadedRef = useRef(false);

  const fetchNotes = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
      }
      try {
        const list = await api.notes.list({ profile, category: categoryFilter });
        setNotes(list);
      } catch {
        if (!silent) showToast('Failed to load notes', 'error');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [profile, categoryFilter, showToast]
  );

  useEffect(() => {
    const silent = hasLoadedRef.current;
    hasLoadedRef.current = true;
    fetchNotes(silent);
  }, [fetchNotes, noteListVersion]);

  const selectedIndex =
    routeId && routeId !== 'new' ? notes.findIndex((n) => String(n.id) === routeId) : -1;
  const selectedNote = selectedIndex >= 0 ? notes[selectedIndex] ?? null : null;

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        const detailPane = document.getElementById('note-detail-pane');
        if (detailPane) detailPane.focus();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (selectedIndex < notes.length - 1) {
          navigate(`/notes/${notes[selectedIndex + 1].id}`);
        } else if (notes.length > 0 && selectedIndex < 0) {
          navigate(`/notes/${notes[0].id}`);
        }
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (selectedIndex > 0) {
          navigate(`/notes/${notes[selectedIndex - 1].id}`);
        }
        return;
      }
      if (e.key === 'Enter' && selectedNote) {
        e.preventDefault();
        const detailPane = document.getElementById('note-detail-pane');
        if (detailPane) detailPane.focus();
        return;
      }
      if (e.key === 'd' && selectedNote && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        if (!confirm('Delete this note?')) return;
        api.notes
          .delete(selectedNote.id)
          .then(() =>
            fetchNotes(true).then(() => {
              navigate('/notes');
              requestAnimationFrame(() => listPaneRef.current?.focus());
            })
          )
          .catch(() => showToast('Failed to delete', 'error'));
      }
    },
    [notes, selectedIndex, selectedNote, fetchNotes, showToast, navigate]
  );

  if (loading) return <div className="p-4 text-zinc-500">Loading…</div>;

  return (
    <div ref={listPaneRef} className="h-full outline-none" onKeyDown={handleKeyDown} tabIndex={0}>
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 bg-zinc-900 border-b border-zinc-700">
          <tr>
            <th className="text-left py-2 px-2 text-zinc-400 font-medium">Note Title</th>
            <th className="text-right py-2 px-2 text-zinc-400 font-medium w-[15ch] shrink-0">Category</th>
            <th className="text-right py-2 px-2 text-zinc-400 font-medium w-[22ch] shrink-0">Last Modified</th>
          </tr>
        </thead>
        <tbody>
          {notes.map((note) => (
            <tr
              key={note.id}
              className={`border-b border-zinc-800 cursor-pointer hover:bg-zinc-800/50 ${
                routeId === String(note.id) ? 'bg-zinc-800' : ''
              }`}
              onClick={() => navigate(`/notes/${note.id}`)}
            >
              <td className="py-2 px-2 min-w-0">{note.title || '—'}</td>
              <td className="py-2 px-2 text-right w-[15ch] shrink-0">{note.category || '—'}</td>
              <td className="py-2 px-2 text-right w-[22ch] shrink-0">{new Date(note.updated_at).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {notes.length === 0 && (
        <div className="p-4 text-zinc-500 text-center">No notes yet.</div>
      )}
    </div>
  );
}
