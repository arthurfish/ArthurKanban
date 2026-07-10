import { useEffect } from 'react';
import { useStore } from '../store/useStore.ts';
import { useTasksContext } from '../context/TasksContext.tsx';
import type { TaskStatus } from '../types.ts';

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  return false;
}

export function useKeyboardShortcuts() {
  const { currentView, toggleFilterMenu, setFilterMenuOpen } = useStore();
  const { createTask } = useTasksContext();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Shortcut isolation: when the user is typing in an input, do not
      // trigger global shortcuts (the keypress should go to the input).
      if (isTypingTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === 'a') {
        // Only relevant in kanban view
        if (currentView !== 'kanban') return;
        e.preventDefault();
        const title = window.prompt('请输入任务标题');
        if (title && title.trim()) {
          createTask({ title: title.trim(), status: 'pending' as TaskStatus });
        }
      } else if (key === 'f') {
        e.preventDefault();
        setFilterMenuOpen(true);
      } else if (key === 's') {
        e.preventDefault();
        const input = document.querySelector('[data-testid="global-search-input"]') as HTMLInputElement | null;
        if (input) {
          input.focus();
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentView, toggleFilterMenu, setFilterMenuOpen, createTask]);
}
