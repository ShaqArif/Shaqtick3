import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type Note } from '../api/client';
import { useApp } from '../context/AppContext';

export function NoteList() {
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      const detailPane = document.getElementById('note-detail-pane');
      if (detailPane) detailPane.focus();
    }
  }, []);
  const navigate = useNavigate();
  const { id: routeId } = useParams<{ id?: string }>();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile, showToast } = useApp();

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.notes.list({ profile });
      setNotes(list);
    } catch {
      showToast('Failed to load notes', 'error');
    } finally {
      setLoading(false);
    }
  }, [profile, showToast]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  if (loading) return <div className="p-4 text-zinc-500">Loading…</div>;

  return (
    <div className="h-full outline-none" onKeyDown={handleKeyDown} tabIndex={0}>
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 bg-zinc-900 border-b border-zinc-700">
          <tr>
            <th className="text-left py-2 px-2 text-zinc-400 font-medium">Note Title</th>
            <th className="text-left py-2 px-2 text-zinc-400 font-medium">Category</th>
            <th className="text-left py-2 px-2 text-zinc-400 font-medium">Last Modified</th>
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
              <td className="py-2 px-2">{note.title || '—'}</td>
              <td className="py-2 px-2">{note.category || '—'}</td>
              <td className="py-2 px-2">{new Date(note.updated_at).toLocaleString()}</td>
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
