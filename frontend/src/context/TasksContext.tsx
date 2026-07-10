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

function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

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
    const status = input.status ?? 'pending';
    const tempId = input.id ?? generateId();
    const now = Date.now();
    const order = tasks.filter((t) => t.status === status).length;

    const optimisticTask: Task = {
      id: tempId,
      title: input.title,
      description: input.description ?? '',
      status,
      priority: input.priority ?? 'medium',
      created_at: now,
      updated_at: now,
      tags: input.tags ?? [],
      order,
    };

    setTasks((prev) => [...prev, optimisticTask]);

    try {
      const created = (await trpc.task.create.mutate({ ...input, id: tempId })) as Task;
      setTasks((prev) => prev.map((t) => (t.id === tempId ? created : t)));
      return created;
    } catch (error) {
      setTasks((prev) => prev.filter((t) => t.id !== tempId));
      throw error;
    }
  };

  const updateTask = async (input: { id: string; title?: string; description?: string; priority?: TaskPriority; tags?: string[] }) => {
    const previous = tasks.find((t) => t.id === input.id);
    if (!previous) {
      throw new Error('Task not found');
    }

    const optimisticTask: Task = { ...previous, ...input, updated_at: Date.now() };
    setTasks((prev) => prev.map((t) => (t.id === input.id ? optimisticTask : t)));

    try {
      const updated = (await trpc.task.update.mutate(input)) as Task;
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      return updated;
    } catch (error) {
      setTasks((prev) => prev.map((t) => (t.id === input.id ? (previous as Task) : t)));
      throw error;
    }
  };

  const moveTask = async (input: { id: string; newStatus: TaskStatus; newOrder: number }) => {
    const previous = tasks.find((t) => t.id === input.id);
    if (!previous) {
      throw new Error('Task not found');
    }

    const optimisticTask: Task = { ...previous, status: input.newStatus, order: input.newOrder, updated_at: Date.now() };
    setTasks((prev) => {
      const reordered = prev.map((t) => (t.id === input.id ? optimisticTask : t));
      return reordered;
    });

    try {
      await trpc.task.move.mutate(input);
      await fetchTasks();
    } catch (error) {
      setTasks((prev) => prev.map((t) => (t.id === input.id ? (previous as Task) : t)));
      throw error;
    }
  };

  const deleteTask = async (input: { id: string }) => {
    const task = tasks.find((t) => t.id === input.id);
    if (!task) {
      return undefined;
    }

    setTasks((prev) => prev.filter((t) => t.id !== input.id));

    try {
      await trpc.task.delete.mutate(input);
      return task;
    } catch (error) {
      setTasks((prev) => [...prev, task]);
      throw error;
    }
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
