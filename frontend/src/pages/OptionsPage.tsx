import { useApp } from '../context/AppContext';

export function OptionsPage() {
  const { preferences, setPreferences } = useApp();

  return (
    <div className="p-6 max-w-lg">
      <h2 className="text-lg font-medium text-zinc-200 mb-4">Options</h2>

      <div className="space-y-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={preferences.hideCompletedTasks}
            onChange={(e) => setPreferences({ hideCompletedTasks: e.target.checked })}
            className="rounded"
          />
          <span className="text-zinc-300">Hide completed tasks</span>
        </label>

        <div>
          <label className="block text-sm text-zinc-500 mb-1">Default sort column (task list)</label>
          <select
            value={preferences.defaultSortColumn}
            onChange={(e) => setPreferences({ defaultSortColumn: e.target.value })}
            className="w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          >
            <option value="updated_at">Last updated</option>
            <option value="created_at">Created</option>
            <option value="due_date">Due date</option>
            <option value="title">Title</option>
            <option value="priority">Priority</option>
            <option value="status">Status</option>
          </select>
        </div>

        <div className="pt-4 border-t border-zinc-700">
          <p className="text-sm text-zinc-500 mb-2">Data (Import/Export/Clear)</p>
          <p className="text-xs text-zinc-600">
            Use the backend API or database file directly for import/export. Clear data by deleting the backend SQLite file and restarting.
          </p>
        </div>
      </div>
    </div>
  );
}
