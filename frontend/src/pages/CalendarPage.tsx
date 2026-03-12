import { useCallback, useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, type Note } from '../api/client';
import { useApp } from '../context/AppContext';
import { CategoryInput } from '../components/CategoryInput';
import { todayISO, formatDateDDMMYYYY, parseDDMMYYYY } from '../utils/dateFormat';
import { CREATE_CALENDAR_NOTE_EVENT } from '../constants/shortcuts';
import { useResizableSplit } from '../hooks/use_resizable_split';

type DateNoteEntry = { id: number; note_date: string; note_id: number };
type NoteWithDateNote = Note & { date_note_id: number };

const SAVE_DEBOUNCE_MS = 500;

export function CalendarPage() {
  const { profile, showToast } = useApp();
  const [searchParams] = useSearchParams();
  const categoryFilter = searchParams.get('category') || undefined;
  const { containerRef, topPercent, dragging, handleDividerMouseDown } = useResizableSplit();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayISO());
  const [dateNotes, setDateNotes] = useState<DateNoteEntry[]>([]);
  const [notesForDate, setNotesForDate] = useState<NoteWithDateNote[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [createCategory, setCreateCategory] = useState('');
  const [createDate, setCreateDate] = useState('');
  const [categorySuggestions, setCategorySuggestions] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [content, setContent] = useState('');
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0);
  const startPad = (start.getDay() + 6) % 7;
  const daysInMonth = end.getDate();

  const fetchDateNotes = useCallback(async () => {
    setLoading(true);
    try {
      const from = `${year}-${String(month + 1).padStart(2, '0')}-01`;
      const to = `${year}-${String(month + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;
      const list = await api.dateNotes.list({ from_date: from, to_date: to, profile, category: categoryFilter });
      setDateNotes(list);
    } catch {
      setDateNotes([]);
    } finally {
      setLoading(false);
    }
  }, [year, month, daysInMonth, profile, categoryFilter]);

  useEffect(() => {
    fetchDateNotes();
  }, [fetchDateNotes]);

  const fetchNotesForDate = useCallback(
    async (overrideDate?: string) => {
      const dateToUse = overrideDate ?? selectedDate;
      if (!dateToUse) {
        setNotesForDate([]);
        return;
      }
      const forDate = dateNotes.filter((dn) => dn.note_date === dateToUse);
      try {
        const notes = await Promise.all(
          forDate.map(async (dn) => {
            const n = await api.notes.get(dn.note_id);
            return { ...n, date_note_id: dn.id } as NoteWithDateNote;
          })
        );
        setNotesForDate(notes);
      } catch {
        setNotesForDate([]);
      }
    },
    [selectedDate, dateNotes]
  );

  useEffect(() => {
    fetchNotesForDate();
  }, [fetchNotesForDate]);

  useEffect(() => {
    api.categories({ profile }).then(setCategorySuggestions).catch(() => {});
  }, [profile]);

  useEffect(() => {
    const handler = () => {
      setShowCreateModal(true);
      setCreateTitle('');
      setCreateCategory('');
      setCreateDate(selectedDate);
    };
    window.addEventListener(CREATE_CALENDAR_NOTE_EVENT, handler);
    return () => window.removeEventListener(CREATE_CALENDAR_NOTE_EVENT, handler);
  }, [selectedDate]);

  useEffect(() => {
    if (!showCreateModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowCreateModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showCreateModal]);

  useEffect(() => {
    if (!selectedNote) return;
    setTitle(selectedNote.title);
    setCategory(selectedNote.category || '');
    setContent(selectedNote.content || '');
  }, [selectedNote?.id]);

  const persistNote = useCallback(
    async (n: Note, payload: { title?: string; category?: string; content?: string }) => {
      try {
        await api.notes.update(n.id, payload);
        fetchNotesForDate();
      } catch {
        showToast('Failed to save', 'error');
      }
    },
    [showToast, fetchNotesForDate]
  );

  const scheduleSave = useCallback(() => {
    if (!selectedNote || saveTimeoutRef.current) return;
    saveTimeoutRef.current = setTimeout(() => {
      saveTimeoutRef.current = null;
      persistNote(selectedNote, { title: title.trim(), category, content });
    }, SAVE_DEBOUNCE_MS);
  }, [selectedNote, title, category, content, persistNote]);

  useEffect(() => {
    if (!selectedNote) return;
    scheduleSave();
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [title, category, content, selectedNote, scheduleSave]);

  const handleCreateCalendarNote = useCallback(async () => {
    if (!createTitle.trim()) {
      showToast('Enter a title', 'error');
      return;
    }
    const noteDate = parseDDMMYYYY(createDate) || createDate || selectedDate || todayISO();
    try {
      const note = await api.notes.create({
        title: createTitle.trim(),
        category: createCategory || undefined,
        profile,
      });
      await api.dateNotes.attach(noteDate, note.id);
      showToast('Calendar note created', 'success');
      setShowCreateModal(false);
      setCreateTitle('');
      setCreateCategory('');
      setCreateDate('');
      await fetchDateNotes();
      setSelectedDate(noteDate);
      fetchNotesForDate(noteDate);
    } catch {
      showToast('Failed to create calendar note', 'error');
    }
  }, [createTitle, createCategory, createDate, selectedDate, showToast, fetchDateNotes, fetchNotesForDate]);

  const hasNote = (day: number) => {
    const d = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return dateNotes.some((dn) => dn.note_date === d);
  };

  const dateForDay = (day: number) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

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
    <div ref={containerRef} className="flex flex-col flex-1 min-h-0 relative">
      <div
        id="calendar-pane"
        className="min-h-0 overflow-auto border-b border-zinc-800 shrink-0"
        style={{ height: `${topPercent}%` }}
      >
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
              <span className="text-sm text-zinc-500">Ctrl+N new note (defaults to selected date)</span>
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
                        const dayDate = valid ? dateForDay(dayNum) : '';
                        const highlighted = valid && hasNote(dayNum);
                        const isSelected = valid && dayDate === selectedDate;
                        return (
                          <td
                            key={col}
                            onClick={() => valid && setSelectedDate(dayDate)}
                            className={`py-2 px-1 border border-zinc-700 align-top cursor-pointer ${
                              valid ? 'text-zinc-200 hover:bg-zinc-800' : 'text-zinc-600 bg-zinc-900/50'
                            } ${highlighted ? 'bg-amber-900/30' : ''} ${isSelected ? 'ring-2 ring-inset ring-white/50' : ''}`}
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
        </div>
      </div>

      <div
        role="separator"
        aria-label="Resize panes"
        className={`h-1.5 shrink-0 cursor-row-resize bg-zinc-700 hover:bg-zinc-600 active:bg-zinc-500 select-none ${dragging ? 'bg-zinc-500' : ''}`}
        onMouseDown={handleDividerMouseDown}
      />

      <div id="calendar-notes-pane" className="min-h-0 overflow-auto flex-1 flex">
        <div className="w-1/3 min-w-0 border-r border-zinc-800 flex flex-col">
          <div className="p-2 border-b border-zinc-800 text-sm text-zinc-500">
            Notes for {selectedDate ? formatDateDDMMYYYY(selectedDate) : '—'}
          </div>
          <ul className="flex-1 overflow-auto">
            {notesForDate.length === 0 ? (
              <li className="p-4 text-zinc-500 text-sm">No notes for this date</li>
            ) : (
              notesForDate.map((n) => (
                <li
                  key={n.id}
                  onClick={() => setSelectedNote(n)}
                  className={`p-3 border-b border-zinc-800 cursor-pointer hover:bg-zinc-800/50 text-sm ${
                    selectedNote?.id === n.id ? 'bg-zinc-800' : ''
                  }`}
                >
                  <span className="font-medium text-zinc-200 truncate block">{n.title || 'Untitled'}</span>
                  {n.category && (
                    <span className="text-xs text-zinc-500">{n.category}</span>
                  )}
                </li>
              ))
            )}
          </ul>
        </div>
        <div className="flex-1 min-h-0 flex flex-col p-4">
          {selectedNote ? (
            <>
              <div className="flex gap-2 items-center mb-3">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={() => selectedNote && persistNote(selectedNote, { title: title.trim(), category, content })}
                  className="flex-1 min-w-0 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                  placeholder="Note title"
                />
                <CategoryInput
                  value={category}
                  onChange={setCategory}
                  onBlur={() => selectedNote && persistNote(selectedNote, { title: title.trim(), category, content })}
                  suggestions={categorySuggestions}
                  className="w-[15ch] shrink-0 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                  placeholder="Category"
                />
              </div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onBlur={() => selectedNote && persistNote(selectedNote, { title: title.trim(), category, content })}
                className="flex-1 min-h-[120px] w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 resize-y focus:outline-none focus:ring-1 focus:ring-zinc-500"
                placeholder="Note content"
              />
            </>
          ) : (
            <div className="text-zinc-500 text-sm">Select a date to see notes, or click a note to edit.</div>
          )}
        </div>
      </div>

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
            <p className="text-sm text-zinc-500 mb-3">Creates a note attached to the chosen date.</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">Date (dd/mm/yyyy)</label>
                <input
                  value={createDate ? formatDateDDMMYYYY(createDate) : ''}
                  onChange={(e) => {
                    const parsed = parseDDMMYYYY(e.target.value);
                    if (parsed) setCreateDate(parsed);
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-900 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
                  placeholder="dd/mm/yyyy"
                  maxLength={10}
                />
              </div>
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
