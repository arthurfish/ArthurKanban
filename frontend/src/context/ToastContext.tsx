import { useState, createContext, useContext, useCallback } from 'react';
import { Snackbar, Button } from '@mui/material';
import type { Task } from '../types.ts';
import { useTasksContext } from './TasksContext.tsx';

interface DeletedTaskInfo {
  id: string;
  task: Task;
}

const ToastContext = createContext<{
  notifyDeleted: (task: Task) => void;
} | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<DeletedTaskInfo[]>([]);
  const { createTask } = useTasksContext();

  const notifyDeleted = useCallback((task: Task) => {
    setItems((prev) => [...prev, { id: `${task.id}-${Date.now()}`, task }]);
  }, []);

  const remove = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleUndo = (info: DeletedTaskInfo) => {
    createTask({
      id: info.task.id,
      title: info.task.title,
      description: info.task.description,
      status: info.task.status,
      priority: info.task.priority,
      tags: info.task.tags,
    });
    setItems((prev) => prev.filter((i) => i.id !== info.id));
  };

  return (
    <ToastContext.Provider value={{ notifyDeleted }}>
      {children}
      {items.map((item) => (
        <Snackbar
          key={item.id}
          open
          autoHideDuration={5000}
          onClose={() => remove(item.id)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          message="任务已删除"
          action={
            <Button color="inherit" size="small" onClick={() => handleUndo(item)}>
              撤销
            </Button>
          }
        />
      ))}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
