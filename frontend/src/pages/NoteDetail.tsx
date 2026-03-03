import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, type Note } from '../api/client';
import { useApp } from '../context/AppContext';
import { CategoryInput } from '../components/CategoryInput';

export function NoteDetail() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        const listPane = document.getElementById('note-list-pane');
        const listFocusable = listPane?.querySelector<HTMLElement>('[tabindex="0"]');
        if (listFocusable) listFocusable.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile, showToast } = useApp();
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [content, setContent] = useState('');
  const [categorySuggestions, setCategorySuggestions] = useState<string[]>([]);

  const isNew = id === 'new';

  useEffect(() => {
    api.categories({ profile }).then(setCategorySuggestions).catch(() => {});
  }, [profile]);

  useEffect(() => {
    if (!id || isNew) {
      setNote(null);
      setTitle('');
      setCategory('');
      setContent('');
      setLoading(false);
      return;
    }
    setLoading(true);
    api.notes
      .get(Number(id))
      .then((n) => {
        setNote(n);
        setTitle(n.title);
        setCategory(n.category || '');
        setContent(n.content || '');
      })
      .catch(() => showToast('Note not found', 'error'))
      .finally(() => setLoading(false));
  }, [id, isNew, showToast]);

  const save = useCallback(async () => {
    if (!title.trim()) {
      showToast('Enter a title', 'error');
      return;
    }
    try {
      if (note) {
        await api.notes.update(note.id, { title: title.trim(), category, content });
        showToast('Saved', 'success');
      } else {
        const created = await api.notes.create({ title: title.trim(), category, profile, content });
        navigate(`/notes/${created.id}`, { replace: true });
        showToast('Note created', 'success');
      }
    } catch {
      showToast('Failed to save', 'error');
    }
  }, [note, title, category, content, navigate, showToast]);

  if (loading) return <div className="p-4 text-zinc-500">Loading…</div>;

  return (
    <div
      id="note-detail-pane"
      className="p-4 flex flex-col gap-4 h-full outline-none"
      tabIndex={0}
    >
      <div>
        <label className="block text-xs text-zinc-500 mb-1">Title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          placeholder="Note title"
        />
      </div>
      <div>
        <label className="block text-xs text-zinc-500 mb-1">Category</label>
        <CategoryInput
          value={category}
          onChange={setCategory}
          suggestions={categorySuggestions}
          className="w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          placeholder="Category"
        />
      </div>
      <div className="flex-1 min-h-0 flex flex-col">
        <label className="block text-xs text-zinc-500 mb-1">Content</label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="flex-1 min-h-[120px] w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 resize-y focus:outline-none focus:ring-1 focus:ring-zinc-500"
          placeholder="Note content"
        />
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={save}
          className="px-4 py-2 rounded bg-zinc-600 hover:bg-zinc-500 text-zinc-200"
        >
          Save
        </button>
        {note && (
          <button
            type="button"
            onClick={async () => {
              if (confirm('Delete this note?')) {
                try {
                  await api.notes.delete(note.id);
                  showToast('Note deleted', 'success');
                  navigate('/notes');
                } catch {
                  showToast('Failed to delete', 'error');
                }
              }
            }}
            className="px-4 py-2 rounded bg-red-900/50 hover:bg-red-900 text-red-200"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
