import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { trpc } from '../api/trpc-client.ts';
import type { Task, TaskStatus, TaskPriority } from '../types.ts';

interface TasksContextValue {
  tasks: Task[];
  isLoading: boolean;
  refetch: () => Promise<void>;
  createTask: (input: { id?: string; title: string; status?: TaskStatus; description?: string; priority?: TaskPriority; tags?: string[] }) => Promise<Task>;
  updateTask: (input: { id: string; title?: string; description?: string; priority?: TaskPriority; tags?: string[] }) => Promise<Task>;
  moveTask: (input: { id: string; newStatus: TaskStatus; newOrder: number }) => Promise<void>;
  deleteTask: (input: { id: string }) => Promise<Task | undefined>;
}

const TasksContext = createContext<TasksContextValue | null>(null);

export function TasksProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = (await trpc.task.getAll.query()) as Task[];
      setTasks(data);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const createTask = async (input: { id?: string; title: string; status?: TaskStatus; description?: string; priority?: TaskPriority; tags?: string[] }) => {
    const created = (await trpc.task.create.mutate(input)) as Task;
    setTasks((prev) => [...prev, created]);
    return created;
  };

  const updateTask = async (input: { id: string; title?: string; description?: string; priority?: TaskPriority; tags?: string[] }) => {
    const updated = (await trpc.task.update.mutate(input)) as Task;
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    return updated;
  };

  const moveTask = async (input: { id: string; newStatus: TaskStatus; newOrder: number }) => {
    await trpc.task.move.mutate(input);
    await fetchTasks();
  };

  const deleteTask = async (input: { id: string }) => {
    const task = tasks.find((t) => t.id === input.id);
    await trpc.task.delete.mutate(input);
    setTasks((prev) => prev.filter((t) => t.id !== input.id));
    return task;
  };

  return (
    <TasksContext.Provider
      value={{ tasks, isLoading, refetch: fetchTasks, createTask, updateTask, moveTask, deleteTask }}
    >
      {children}
    </TasksContext.Provider>
  );
}

export function useTasksContext() {
  const ctx = useContext(TasksContext);
  if (!ctx) throw new Error('useTasksContext must be used within TasksProvider');
  return ctx;
}
