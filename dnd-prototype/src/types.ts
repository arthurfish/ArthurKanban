export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  created_at: number;
  updated_at: number;
  tags: string[];
  order: number;
}

export interface Lane {
  id: TaskStatus;
  title: string;
}
