import { useCallback, useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, type Note } from '../api/client';
import { useApp } from '../context/AppContext';
import { CategoryInput } from '../components/CategoryInput';

const SAVE_DEBOUNCE_MS = 500;

export function NoteDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile, showToast, invalidateNoteList } = useApp();
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [content, setContent] = useState('');
  const [categorySuggestions, setCategorySuggestions] = useState<string[]>([]);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const persistChanges = useCallback(async () => {
    if (!title.trim()) return;
    try {
      if (note) {
        await api.notes.update(note.id, { title: title.trim(), category, content });
        invalidateNoteList();
      } else {
        const created = await api.notes.create({ title: title.trim(), category, profile, content });
        invalidateNoteList();
        navigate(`/notes/${created.id}`, { replace: true });
      }
    } catch {
      showToast('Failed to save', 'error');
    }
  }, [note, title, category, content, profile, navigate, showToast, invalidateNoteList]);

  const saveNow = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    if (loading || !title.trim()) return;
    const listPane = document.getElementById('note-list-pane');
    if (listPane?.contains(document.activeElement)) return;
    persistChanges();
  }, [title, loading, persistChanges]);

  const scheduleSave = useCallback(() => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      saveTimeoutRef.current = null;
      if (loading || !title.trim()) return;
      persistChanges();
    }, SAVE_DEBOUNCE_MS);
  }, [title, loading, persistChanges]);

  useEffect(() => {
    if (loading) return;
    scheduleSave();
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [title, category, content, loading, scheduleSave]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        const listPane = document.getElementById('note-list-pane');
        const listFocusable = listPane?.querySelector<HTMLElement>('[tabindex="0"]');
        if (listFocusable) listFocusable.focus();
        return;
      }
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        saveNow();
        const listEl = document.querySelector('#note-list-pane [tabindex="0"]');
        if (listEl && typeof (listEl as HTMLElement).focus === 'function') (listEl as HTMLElement).focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saveNow]);

  if (loading) return <div className="p-4 text-zinc-500">Loading…</div>;

  return (
    <div
      id="note-detail-pane"
      className="p-4 flex flex-col gap-3 h-full outline-none overflow-auto"
      tabIndex={0}
    >
      {/* Row 1: Title (flex) | Category (fixed width, right justified) – same style as TaskDetail */}
      <div className="flex gap-2 items-center">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveNow}
          className="flex-1 min-w-0 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          placeholder="Note title"
        />
        <CategoryInput
          value={category}
          onChange={setCategory}
          onBlur={saveNow}
          suggestions={categorySuggestions}
          className="w-[15ch] shrink-0 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          placeholder="Category"
        />
      </div>

      {/* Content – no label, placeholder in box */}
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onBlur={saveNow}
        className="flex-1 min-h-[120px] w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 resize-y focus:outline-none focus:ring-1 focus:ring-zinc-500"
        placeholder="Note content"
      />
    </div>
  );
}
