import { useCallback, useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { api, type Task } from '../api/client';
import { useApp } from '../context/AppContext';
import { CategoryInput } from '../components/CategoryInput';
import { formatDateDDMMYYYY, parseDDMMYYYY, todayISO } from '../utils/dateFormat';

const STATUSES = ['Not Started', 'In Progress', 'On Hold', 'Completed'];
const PRIORITIES = ['Low', 'Medium', 'High'];

const SAVE_DEBOUNCE_MS = 500;

export function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, showToast, invalidateTaskList, taskListVersion } = useApp();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [isNew, setIsNew] = useState(false);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [status, setStatus] = useState('Not Started');
  const [category, setCategory] = useState('');
  const [dueDate, setDueDate] = useState(() => formatDateDDMMYYYY(todayISO()));
  const [commentText, setCommentText] = useState('');
  const [categorySuggestions, setCategorySuggestions] = useState<string[]>([]);
  const titleRef = useRef<HTMLInputElement>(null);
  const detailsRef = useRef<HTMLTextAreaElement>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isNewMode = !id || id === 'new';

  const loadTask = useCallback(async () => {
    if (isNewMode) {
      setIsNew(true);
      setTitle('');
      setDetails('');
      setPriority('Medium');
      setStatus('Not Started');
      setCategory('');
      setDueDate(formatDateDDMMYYYY(todayISO()));
      setTask(null);
      setLoading(false);
      return;
    }
    setIsNew(false);
    setLoading(true);
    try {
      const t = await api.tasks.get(Number(id));
      setTask(t);
      setTitle(t.title);
      setDetails(t.details || '');
      setPriority(t.priority);
      setStatus(t.status);
      setCategory(t.category || '');
      setDueDate(formatDateDDMMYYYY(t.due_date || todayISO()));
    } catch {
      showToast('Task not found', 'error');
      navigate('/tasks');
    } finally {
      setLoading(false);
    }
  }, [id, isNewMode, navigate, showToast]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  useEffect(() => {
    api.categories({ profile }).then(setCategorySuggestions).catch(() => {});
  }, [profile]);

  // Sync with list updates (arrow keys, space, checkbox) so we don't overwrite with stale form state
  useEffect(() => {
    if (isNewMode || !task) return;
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    api.tasks
      .get(task.id)
      .then((t) => {
        setTask(t);
        setTitle(t.title);
        setDetails(t.details || '');
        setPriority(t.priority);
        setStatus(t.status);
        setCategory(t.category || '');
        setDueDate(formatDateDDMMYYYY(t.due_date || todayISO()));
      })
      .catch(() => {});
  }, [taskListVersion]);

  const persistChanges = useCallback(
    async (payload: {
      title: string;
      details: string;
      priority: string;
      status: string;
      category: string;
      due_date: string | null;
      completed?: boolean;
    }) => {
      if (isNew) {
        if (!payload.title.trim()) return;
        try {
          const created = await api.tasks.create({
            title: payload.title.trim(),
            details: payload.details,
            priority: payload.priority,
            status: payload.status,
            category: payload.category,
            profile,
            due_date: payload.due_date || null,
          });
          showToast('Task created', 'success');
          invalidateTaskList();
          setIsNew(false);
          setTask(created);
          navigate(`/tasks/${created.id}`, { replace: true });
          const listEl = document.querySelector('[tabindex="0"]');
          if (listEl && typeof (listEl as HTMLElement).focus === 'function') (listEl as HTMLElement).focus();
        } catch {
          showToast('Failed to create task', 'error');
        }
        return;
      }
      if (!task) return;
      try {
        const updatePayload: Parameters<typeof api.tasks.update>[1] = { ...payload };
        if (payload.status !== undefined) {
          updatePayload.completed = payload.status === 'Completed';
        }
        const updated = await api.tasks.update(task.id, updatePayload);
        setTask(updated);
        invalidateTaskList();
      } catch {
        showToast('Failed to save', 'error');
      }
    },
    [isNew, task, navigate, showToast, invalidateTaskList]
  );

  const saveNow = useCallback(() => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = null;
    if (loading || isNewMode || !task) return;
    // Skip save when focus moved to list – list updates (arrows, space) would be overwritten by stale form state
    const listPane = document.getElementById('task-list-pane');
    if (listPane?.contains(document.activeElement)) return;
    const payload = {
      title,
      details,
      priority,
      status,
      category,
      due_date: parseDDMMYYYY(dueDate),
    };
    persistChanges(payload);
  }, [title, details, priority, status, category, dueDate, loading, isNewMode, task, persistChanges]);

  const scheduleSave = useCallback(() => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      saveTimeoutRef.current = null;
      if (loading || isNewMode || !task) return;
      const payload = {
        title,
        details,
        priority,
        status,
        category,
        due_date: parseDDMMYYYY(dueDate),
      };
      persistChanges(payload);
    }, SAVE_DEBOUNCE_MS);
  }, [title, details, priority, status, category, dueDate, loading, isNewMode, task, persistChanges]);

  useEffect(() => {
    if (loading || isNewMode) return;
    scheduleSave();
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [title, details, priority, status, category, dueDate, loading, isNewMode, scheduleSave]);

  const addComment = useCallback(async () => {
    if (!commentText.trim() || !task) return;
    try {
      await api.tasks.addComment(task.id, commentText.trim());
      setCommentText('');
      const t = await api.tasks.get(task.id);
      setTask(t);
    } catch {
      showToast('Failed to add comment', 'error');
    }
  }, [task, commentText, showToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        const listPane = document.getElementById('task-list-pane');
        const listFocusable = listPane?.querySelector<HTMLElement>('[tabindex="0"]');
        if (listFocusable) listFocusable.focus();
        return;
      }
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
        persistChanges({ title, details, priority, status, category, due_date: parseDDMMYYYY(dueDate) });
        showToast('Saved', 'success');
        const listEl = document.querySelector('[tabindex="0"]');
        if (listEl && typeof (listEl as HTMLElement).focus === 'function') (listEl as HTMLElement).focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [persistChanges, title, details, priority, status, category, dueDate]);

  useEffect(() => {
    const shouldFocus = () => {
      const listPane = document.getElementById('task-list-pane');
      if (listPane?.contains(document.activeElement)) return false;
      return true;
    };
    const focusComment = (location.state as { focusComment?: boolean } | null)?.focusComment;
    if (isNewMode && !loading) {
      const t = setTimeout(() => {
        if (shouldFocus()) titleRef.current?.focus();
      }, 50);
      return () => clearTimeout(t);
    }
    if (!isNewMode && !loading && task) {
      const t = setTimeout(() => {
        if (!shouldFocus()) return;
        if (focusComment && commentInputRef.current) {
          commentInputRef.current.focus();
        } else {
          titleRef.current?.focus();
        }
      }, 50);
      return () => clearTimeout(t);
    }
  }, [isNewMode, loading, task?.id, location.state]);

  const onTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      detailsRef.current?.focus();
    }
  };

  if (loading) return <div className="p-4 text-zinc-500">Loading…</div>;

  return (
    <div
      id="task-detail-pane"
      className="p-4 flex flex-col gap-3 overflow-auto h-full outline-none"
      tabIndex={0}
    >
      {/* Row 1: Title (flex) | Due Date, Priority, Status, Category (fixed widths) */}
      <div className="flex gap-2 items-center flex-wrap">
        <input
          ref={titleRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveNow}
          onKeyDown={onTitleKeyDown}
          className="flex-1 min-w-0 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          placeholder="Task title"
        />
        <input
          type="text"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          onBlur={saveNow}
          placeholder="dd/mm/yyyy"
          maxLength={10}
          className="w-[11ch] shrink-0 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        />
        <select
          value={priority}
          onChange={(e) => {
            const p = e.target.value;
            setPriority(p);
            if (task) {
              saveTimeoutRef.current && clearTimeout(saveTimeoutRef.current);
              saveTimeoutRef.current = null;
              persistChanges({ title, details, priority: p, status, category, due_date: parseDDMMYYYY(dueDate) });
            }
          }}
          className="w-[7ch] shrink-0 px-2 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            const s = e.target.value;
            setStatus(s);
            if (task) {
              saveTimeoutRef.current && clearTimeout(saveTimeoutRef.current);
              saveTimeoutRef.current = null;
              persistChanges({ title, details, priority, status: s, category, due_date: parseDDMMYYYY(dueDate) });
            }
          }}
          className="w-[13ch] shrink-0 px-2 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <CategoryInput
          value={category}
          onChange={setCategory}
          onBlur={saveNow}
          suggestions={categorySuggestions}
          className="w-[15ch] shrink-0 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          placeholder="Category"
        />
      </div>

      {/* Rows 2-5: Details box (no label) */}
      <textarea
        ref={detailsRef}
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        onBlur={saveNow}
        rows={4}
        className="w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500 resize-y"
        placeholder="Details"
      />

      {/* Row 6: Comments with Add button at end */}
      {!isNew && task && (
        <div className="flex gap-2 items-start">
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <div className="space-y-1 max-h-24 overflow-auto text-sm text-zinc-400">
              {(task.comments || []).map((c) => (
                <div key={c.id}>
                  <span className="text-zinc-500">{new Date(c.created_at).toLocaleString()}</span> {c.content}
                </div>
              ))}
            </div>
            <input
              ref={commentInputRef}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addComment())}
              className="w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              placeholder="Add a comment (Enter to submit)"
            />
          </div>
          <button
            type="button"
            onClick={addComment}
            className="px-4 py-2 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200 shrink-0"
          >
            Add
          </button>
        </div>
      )}
    </div>
  );
}
