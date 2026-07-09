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

export type TaskViewMode = 'kanban' | 'table';
export type TaskSortOption = 'priority' | 'updated_at' | 'created_at';

export interface AppUIState {
  currentView: TaskViewMode;
  activeTaskId: string | null;
  searchQuery: string;
  filterPriorities: TaskPriority[];
  filterTags: string[];
  tableSortBy: TaskSortOption;
  tableSortDesc: boolean;
}

export interface AppUIActions {
  setViewMode: (mode: TaskViewMode) => void;
  openTaskDetail: (taskId: string) => void;
  closeTaskDetail: () => void;
  setSearchQuery: (query: string) => void;
  togglePriorityFilter: (priority: TaskPriority) => void;
  toggleTagFilter: (tag: string) => void;
  setTableSort: (sortBy: TaskSortOption, isDesc: boolean) => void;
}
