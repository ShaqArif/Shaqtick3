import { useEffect } from 'react';

export function TaskListPlaceholder() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        const listPane = document.getElementById('task-list-pane');
        const listFocusable = listPane?.querySelector<HTMLElement>('[tabindex="0"]');
        if (listFocusable) listFocusable.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div
      id="task-detail-pane"
      className="p-6 text-zinc-500 text-center outline-none"
      tabIndex={0}
    >
      Select a task or press Ctrl+N to create a new one. Ctrl+Shift+L to switch focus.
    </div>
  );
}
