import { z } from 'zod';

export const TaskStatus = z.enum(['pending', 'in_progress', 'completed']);
export const TaskPriority = z.enum(['low', 'medium', 'high']);

export type TaskStatus = z.infer<typeof TaskStatus>;
export type TaskPriority = z.infer<typeof TaskPriority>;

export const Task = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).transform((s) => s.trim()),
  description: z.string(),
  status: TaskStatus,
  priority: TaskPriority,
  created_at: z.number().int(),
  updated_at: z.number().int(),
  tags: z.array(z.string()),
  order: z.number().int().nonnegative(),
});

export type Task = z.infer<typeof Task>;

export const createTaskSchema = z
  .object({
    id: z.string().uuid().optional(),
    title: z.string().min(1).transform((s) => s.trim()),
    description: z.string().optional().default(''),
    status: TaskStatus.optional().default('pending'),
    priority: TaskPriority.optional().default('medium'),
    tags: z.array(z.string()).optional().default([]),
  })
  .strict();

export const updateTaskSchema = z
  .object({
    id: z.string().uuid(),
    title: z.string().min(1).transform((s) => s.trim()).optional(),
    description: z.string().optional(),
    priority: TaskPriority.optional(),
    tags: z.array(z.string()).optional(),
  });

export const moveTaskSchema = z
  .object({
    id: z.string().uuid(),
    newStatus: TaskStatus,
    newOrder: z.number().int().nonnegative(),
  })
  .strict();

export const deleteTaskSchema = z
  .object({
    id: z.string().uuid(),
  })
  .strict();

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type DeleteTaskInput = z.infer<typeof deleteTaskSchema>;
