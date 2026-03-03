import { useCallback, useEffect, useState, useRef } from 'react';
import { useNavigate, useParams, useLocation, useSearchParams } from 'react-router-dom';
import { api, type TaskListItem } from '../api/client';
import { useApp } from '../context/AppContext';
import { formatDateDDMMYYYY } from '../utils/dateFormat';

const STATUSES = ['Not Started', 'In Progress', 'On Hold', 'Completed'];
const COLS: { key: keyof TaskListItem; label: string }[] = [
  { key: 'completed', label: '' },
  { key: 'title', label: 'Title' },
  { key: 'priority', label: 'Priority' },
  { key: 'status', label: 'Status' },
  { key: 'category', label: 'Category' },
  { key: 'due_date', label: 'Due Date' },
];

export function TaskList() {
  const { preferences, profile, showToast, taskListVersion, invalidateTaskList } = useApp();
  const navigate = useNavigate();
  const { id: routeId } = useParams<{ id?: string }>();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const categoryFilter = searchParams.get('category') || undefined;
  const [tasks, setTasks] = useState<TaskListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortColumn, setSortColumn] = useState(preferences.defaultSortColumn || 'updated_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const listRef = useRef<HTMLTableSectionElement>(null);
  const listPaneRef = useRef<HTMLDivElement>(null);
  const focusFromDetailRef = useRef(false);
  const hasLoadedRef = useRef(false);

  const fetchTasks = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const list = await api.tasks.list({
          hide_completed: preferences.hideCompletedTasks,
          category: categoryFilter,
          profile: profile || 'Work',
          sort: sortColumn,
          order: sortOrder,
        });
        setTasks(list);
      } catch (e) {
        if (!silent) {
          setError(e instanceof Error ? e.message : 'Failed to load tasks');
          showToast('Failed to load tasks', 'error');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [preferences.hideCompletedTasks, categoryFilter, profile, sortColumn, sortOrder, showToast]
  );

  useEffect(() => {
    const silent = hasLoadedRef.current;
    hasLoadedRef.current = true;
    fetchTasks(silent);
  }, [fetchTasks, taskListVersion]);

  useEffect(() => {
    if (loading || pathname !== '/tasks') return;
    const routeIdNum = routeId && routeId !== 'new' ? Number(routeId) : null;
    if (routeIdNum != null && tasks.some((t) => t.id === routeIdNum)) {
      setSelectedTaskId(routeIdNum);
    } else if (tasks.length > 0 && !routeId) {
      if (!focusFromDetailRef.current) setSelectedTaskId(tasks[0].id);
      navigate(`/tasks/${tasks[0].id}`, { replace: true });
    }
    focusFromDetailRef.current = false;
  }, [loading, pathname, routeId, tasks, navigate]);

  const selectedIndex = selectedTaskId != null ? tasks.findIndex((t) => t.id === selectedTaskId) : -1;
  const selectedTask = selectedIndex >= 0 ? tasks[selectedIndex] ?? null : null;

  const handleSort = useCallback(
    (column: string) => {
      const nextOrder = sortColumn === column && sortOrder === 'desc' ? 'asc' : 'desc';
      setSortColumn(column);
      setSortOrder(nextOrder);
    },
    [sortColumn, sortOrder]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        const detailPane = document.getElementById('task-detail-pane');
        if (detailPane) {
          focusFromDetailRef.current = true;
          detailPane.focus();
        }
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (selectedIndex < tasks.length - 1) setSelectedTaskId(tasks[selectedIndex + 1].id);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (selectedIndex > 0) setSelectedTaskId(tasks[selectedIndex - 1].id);
        return;
      }
      const keepFocusOnList = () => {
        requestAnimationFrame(() => listPaneRef.current?.focus());
      };
      if (e.key === ' ' && selectedTask) {
        e.preventDefault();
        const nextCompleted = !selectedTask.completed;
        api.tasks
          .update(selectedTask.id, { completed: nextCompleted, status: nextCompleted ? 'Completed' : 'Not Started' })
          .then(() => {
            invalidateTaskList();
            return fetchTasks().then(keepFocusOnList);
          })
          .catch(() => showToast('Failed to update', 'error'));
        return;
      }
      if (e.key === 'ArrowLeft' && selectedTask) {
        e.preventDefault();
        const i = STATUSES.indexOf(selectedTask.status);
        const next = STATUSES[(i - 1 + STATUSES.length) % STATUSES.length];
        api.tasks
          .update(selectedTask.id, { status: next, completed: next === 'Completed' })
          .then(() => {
            invalidateTaskList();
            return fetchTasks().then(keepFocusOnList);
          })
          .catch(() => showToast('Failed to update', 'error'));
        return;
      }
      if (e.key === 'ArrowRight' && selectedTask) {
        e.preventDefault();
        const i = STATUSES.indexOf(selectedTask.status);
        const next = STATUSES[(i + 1) % STATUSES.length];
        api.tasks
          .update(selectedTask.id, { status: next, completed: next === 'Completed' })
          .then(() => {
            invalidateTaskList();
            return fetchTasks().then(keepFocusOnList);
          })
          .catch(() => showToast('Failed to update', 'error'));
        return;
      }
      if (e.key === 'Enter' && selectedTask) {
        e.preventDefault();
        navigate(`/tasks/${selectedTask.id}`, { state: { focusComment: true } });
        focusFromDetailRef.current = true;
        setTimeout(() => {
          const detailPane = document.getElementById('task-detail-pane');
          if (detailPane) detailPane.focus();
        }, 0);
        return;
      }
      if (e.key === 'd' && selectedTask && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        if (!confirm('Delete this task?')) return;
        const keepFocus = () => requestAnimationFrame(() => listPaneRef.current?.focus());
        api.tasks
          .delete(selectedTask.id)
          .then(() =>
            fetchTasks().then(() => {
              navigate('/tasks');
              keepFocus();
            })
          )
          .catch(() => showToast('Failed to delete', 'error'));
        return;
      }
    },
    [tasks, selectedIndex, selectedTask, fetchTasks, showToast, navigate, invalidateTaskList]
  );

  useEffect(() => {
    if (routeId === 'new' || !selectedTask) return;
    navigate(`/tasks/${selectedTask.id}`, { replace: true });
  }, [selectedIndex, selectedTask?.id, routeId, navigate]);

  if (loading) return <div className="p-4 text-zinc-500">Loading…</div>;
  if (error) return <div className="p-4 text-red-400">{error}</div>;

  return (
    <div ref={listPaneRef} className="flex flex-col h-full outline-none" onKeyDown={handleKeyDown} tabIndex={0}>
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 bg-zinc-900 border-b border-zinc-700">
          <tr>
            {COLS.map(({ key, label }) => (
              <th
                key={key}
                className={`text-left py-2 px-2 text-zinc-400 font-medium ${
                  key === 'title' ? '' : key === 'priority' ? 'w-[6ch]' : key === 'status' ? 'w-[12ch]' : key === 'category' ? 'w-[15ch]' : key === 'due_date' ? 'w-[11ch]' : ''
                }`}
              >
                {label ? (
                  <button
                    type="button"
                    className="hover:text-zinc-200"
                    onClick={() => key !== 'completed' && handleSort(key)}
                  >
                    {label}
                    {sortColumn === key && (
                      <span className="ml-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </button>
                ) : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody ref={listRef}>
          {tasks.map((task, i) => (
            <tr
              key={task.id}
              className={`border-b border-zinc-800 cursor-pointer ${
                task.completed
                  ? i === selectedIndex
                    ? 'bg-emerald-900/50'
                    : 'bg-emerald-950/40'
                  : i === selectedIndex
                    ? 'bg-zinc-800'
                    : 'hover:bg-zinc-800/50'
              }`}
              onClick={() => setSelectedTaskId(task.id)}
            >
              <td className="py-2 px-2 w-10 shrink-0">
                <input
                  type="checkbox"
                  checked={!!task.completed}
                  onChange={(e) => {
                    e.stopPropagation();
                    api.tasks
                      .update(task.id, { completed: e.target.checked, status: e.target.checked ? 'Completed' : 'Not Started' })
                      .then(() => {
                        invalidateTaskList();
                        return fetchTasks();
                      })
                      .catch(() => showToast('Failed to update', 'error'));
                  }}
                  className="rounded"
                />
              </td>
              <td className="py-2 px-2 min-w-0">
                <span className="block truncate">{task.title || '—'}</span>
              </td>
              <td className="py-2 px-2 w-[6ch] shrink-0">{task.priority}</td>
              <td className="py-2 px-2 w-[12ch] shrink-0">{task.status}</td>
              <td className="py-2 px-2 w-[15ch] shrink-0 truncate">{task.category || '—'}</td>
              <td className="py-2 px-2 w-[11ch] shrink-0 whitespace-nowrap">{formatDateDDMMYYYY(task.due_date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {tasks.length === 0 && (
        <div className="p-4 text-zinc-500 text-center">No tasks yet. Press Ctrl+N to add one.</div>
      )}
    </div>
  );
}
