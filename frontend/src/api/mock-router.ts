import type { Task, TaskStatus } from '../types.ts';

let mockTasks: Task[] = [];
let idCounter = 1;

export function createMockRouter() {
  return {
    task: {
      getAll: {
        query: async (): Promise<Task[]> => {
          return mockTasks;
        },
      },
      create: {
        mutate: async (input: any): Promise<Task> => {
          const task: Task = {
            id: `mock-${idCounter++}`,
            title: input.title,
            description: input.description ?? '',
            status: (input.status as TaskStatus) ?? 'pending',
            priority: input.priority ?? 'medium',
            created_at: Date.now(),
            updated_at: Date.now(),
            tags: input.tags ?? [],
            order: mockTasks.filter((t) => t.status === (input.status ?? 'pending')).length,
          };
          mockTasks.push(task);
          return task;
        },
      },
      update: {
        mutate: async (input: any): Promise<Task> => {
          const idx = mockTasks.findIndex((t) => t.id === input.id);
          if (idx === -1) throw new Error('Task not found');
          const task = { ...mockTasks[idx], ...input, updated_at: Date.now() };
          mockTasks[idx] = task;
          return task;
        },
      },
      move: {
        mutate: async (_input: any): Promise<{ success: boolean }> => {
          return { success: true };
        },
      },
      delete: {
        mutate: async (input: any): Promise<{ success: boolean }> => {
          mockTasks = mockTasks.filter((t) => t.id !== input.id);
          return { success: true };
        },
      },
    },
  };
}
