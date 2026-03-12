import { createContext, useContext, useState, useCallback } from 'react';
import type { ReactNode } from 'react';

type Toast = { id: number; message: string; type: 'success' | 'error' | 'info' };

type Profile = 'Work' | 'Personal';

type Preferences = {
  hideCompletedTasks: boolean;
  defaultSortColumn: string;
  profile: Profile;
};

const defaultPrefs: Preferences = {
  hideCompletedTasks: false,
  defaultSortColumn: 'updated_at',
  profile: 'Work',
};

function loadPreferences(): Preferences {
  try {
    const s = localStorage.getItem('shaqtick_preferences');
    if (s) {
      const loaded = { ...defaultPrefs, ...JSON.parse(s) };
      if (loaded.profile !== 'Work' && loaded.profile !== 'Personal') {
        loaded.profile = 'Work';
      }
      return loaded;
    }
  } catch {}
  return defaultPrefs;
}

function savePreferences(p: Preferences) {
  try {
    localStorage.setItem('shaqtick_preferences', JSON.stringify(p));
  } catch {}
}

type AppContextValue = {
  preferences: Preferences;
  setPreferences: (p: Partial<Preferences> | ((prev: Preferences) => Preferences)) => void;
  profile: Profile;
  setProfile: (p: Profile) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  toasts: Toast[];
  removeToast: (id: number) => void;
  taskListVersion: number;
  invalidateTaskList: () => void;
  noteListVersion: number;
  invalidateNoteList: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

let toastId = 0;

export function AppProvider({ children }: { children: ReactNode }) {
  const [preferences, setPrefsState] = useState<Preferences>(loadPreferences);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [taskListVersion, setTaskListVersion] = useState(0);
  const [noteListVersion, setNoteListVersion] = useState(0);

  const invalidateTaskList = useCallback(() => {
    setTaskListVersion((v) => v + 1);
  }, []);

  const invalidateNoteList = useCallback(() => {
    setNoteListVersion((v) => v + 1);
  }, []);

  const setPreferences = useCallback((p: Partial<Preferences> | ((prev: Preferences) => Preferences)) => {
    setPrefsState((prev) => {
      const next = typeof p === 'function' ? p(prev) : { ...prev, ...p };
      savePreferences(next);
      return next;
    });
  }, []);

  const setProfile = useCallback((p: Profile) => {
    setPrefsState((prev) => {
      const next = { ...prev, profile: p };
      savePreferences(next);
      return next;
    });
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = ++toastId;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  return (
    <AppContext.Provider
      value={{
        preferences,
        setPreferences,
        profile: preferences.profile,
        setProfile,
        showToast,
        toasts,
        removeToast,
        taskListVersion,
        invalidateTaskList,
        noteListVersion,
        invalidateNoteList,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
