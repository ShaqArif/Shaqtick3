import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import { CategoryInput } from '../components/CategoryInput';
import { todayISO } from '../utils/dateFormat';
import { CREATE_CALENDAR_NOTE_EVENT } from '../constants/shortcuts';

type DateNoteEntry = { id: number; note_date: string; note_id: number };

export function CalendarPage() {
  const { profile, showToast } = useApp();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth());
  const [dateNotes, setDateNotes] = useState<DateNoteEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [createCategory, setCreateCategory] = useState('');
  const [categorySuggestions, setCategorySuggestions] = useState<string[]>([]);

  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0);
  const startPad = (start.getDay() + 6) % 7;
  const daysInMonth = end.getDate();

  const fetchDateNotes = useCallback(async () => {
    setLoading(true);
    try {
      const from = `${year}-${String(month + 1).padStart(2, '0')}-01`;
      const to = `${year}-${String(month + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;
      const list = await api.dateNotes.list({ from_date: from, to_date: to, profile });
      setDateNotes(list);
    } catch {
      setDateNotes([]);
    } finally {
      setLoading(false);
    }
  }, [year, month, daysInMonth, profile]);

  useEffect(() => {
    fetchDateNotes();
  }, [fetchDateNotes]);

  useEffect(() => {
    api.categories({ profile }).then(setCategorySuggestions).catch(() => {});
  }, [profile]);

  useEffect(() => {
    const handler = () => {
      setShowCreateModal(true);
      setCreateTitle('');
      setCreateCategory('');
    };
    window.addEventListener(CREATE_CALENDAR_NOTE_EVENT, handler);
    return () => window.removeEventListener(CREATE_CALENDAR_NOTE_EVENT, handler);
  }, []);

  useEffect(() => {
    if (!showCreateModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowCreateModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showCreateModal]);

  const handleCreateCalendarNote = useCallback(async () => {
    if (!createTitle.trim()) {
      showToast('Enter a title', 'error');
      return;
    }
    try {
      const note = await api.notes.create({
        title: createTitle.trim(),
        category: createCategory || undefined,
        profile,
      });
      const noteDate = todayISO();
      await api.dateNotes.attach(noteDate, note.id);
      showToast('Calendar note created', 'success');
      setShowCreateModal(false);
      setCreateTitle('');
      setCreateCategory('');
      fetchDateNotes();
    } catch {
      showToast('Failed to create calendar note', 'error');
    }
  }, [createTitle, createCategory, showToast, fetchDateNotes]);

  const hasNote = (day: number) => {
    const d = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return dateNotes.some((dn) => dn.note_date === d);
  };

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  };

  const totalCells = startPad + daysInMonth;
  const rows = Math.ceil(totalCells / 7);

  return (
    <div className="p-4 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={prevMonth}
          className="px-3 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
        >
          ←
        </button>
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-medium text-zinc-200">
            {start.toLocaleString('default', { month: 'long' })} {year}
          </h2>
          <span className="text-sm text-zinc-500">Ctrl+N to create note for today</span>
        </div>
        <button
          type="button"
          onClick={nextMonth}
          className="px-3 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
        >
          →
        </button>
      </div>

      {loading ? (
        <div className="text-zinc-500">Loading…</div>
      ) : (
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <th key={d} className="py-2 text-zinc-500 font-medium border border-zinc-700">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: rows }, (_, row) => (
                <tr key={row}>
                  {Array.from({ length: 7 }, (_, col) => {
                    const cellIndex = row * 7 + col;
                    const dayNum = cellIndex - startPad + 1;
                    const valid = dayNum >= 1 && dayNum <= daysInMonth;
                    const highlighted = valid && hasNote(dayNum);
                    return (
                      <td
                        key={col}
                        className={`py-2 px-1 border border-zinc-700 align-top ${
                          valid ? 'text-zinc-200' : 'text-zinc-600 bg-zinc-900/50'
                        } ${highlighted ? 'bg-amber-900/30' : ''}`}
                      >
                        {valid ? dayNum : ''}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreateModal && (
        <div
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="bg-zinc-800 border border-zinc-700 rounded-lg p-4 w-full max-w-sm shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-medium text-zinc-200 mb-3">New calendar note</h3>
            <p className="text-sm text-zinc-500 mb-3">Creates a note attached to today&apos;s date.</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Title</label>
                <input
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-zinc-900 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                  placeholder="Note title"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Category (optional, max 15 chars)</label>
                <CategoryInput
                  value={createCategory}
                  onChange={setCreateCategory}
                  suggestions={categorySuggestions}
                  className="w-full px-3 py-2 rounded bg-zinc-900 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                  placeholder="Category"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-4 justify-end">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-3 py-2 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateCalendarNote}
                className="px-3 py-2 rounded bg-zinc-600 hover:bg-zinc-500 text-zinc-200"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
