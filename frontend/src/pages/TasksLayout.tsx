import { Outlet } from 'react-router-dom';
import { TaskList } from './TaskList';
import { useResizableSplit } from '../hooks/use_resizable_split';

export function TasksLayout() {
  const { containerRef, topPercent, dragging, handleDividerMouseDown } = useResizableSplit();

  return (
    <div ref={containerRef} className="flex flex-col flex-1 min-h-0 relative">
      <div
        id="task-list-pane"
        className="min-h-0 overflow-auto border-b border-zinc-800 focus-within:bg-zinc-900/80 transition-colors shrink-0"
        style={{ height: `${topPercent}%` }}
      >
        <TaskList />
      </div>
      <div
        role="separator"
        aria-label="Resize panes"
        className={`h-1.5 shrink-0 cursor-row-resize bg-zinc-700 hover:bg-zinc-600 active:bg-zinc-500 select-none ${dragging ? 'bg-zinc-500' : ''}`}
        onMouseDown={handleDividerMouseDown}
      />
      <div
        id="task-detail-pane-wrapper"
        className="min-h-0 overflow-auto focus-within:bg-zinc-900/80 transition-colors flex-1"
      >
        <Outlet />
      </div>
    </div>
  );
}
