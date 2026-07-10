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

export type TaskViewMode = 'kanban' | 'table' | 'statistics';
export type TaskSortOption = 'priority' | 'updated_at' | 'created_at';
export type ThemeMode = 'light' | 'dark';

export interface AppUIState {
  // AppUIState 是真理的唯一来源
  currentView: TaskViewMode;
  activeTaskId: string | null;
  searchQuery: string;
  filterPriorities: TaskPriority[];
  filterTags: string[];
  tableSortBy: TaskSortOption;
  tableSortDesc: boolean;

  // 深色模式
  themeMode: ThemeMode;

  // 筛选菜单开关（由快捷键 f / 按钮控制）
  isFilterMenuOpen: boolean;

  // 离线只读模式
  isOffline: boolean;
}

export interface AppUIActions {
  setViewMode: (mode: TaskViewMode) => void;
  openTaskDetail: (taskId: string) => void;
  closeTaskDetail: () => void;
  setSearchQuery: (query: string) => void;
  togglePriorityFilter: (priority: TaskPriority) => void;
  toggleTagFilter: (tag: string) => void;
  setTableSort: (sortBy: TaskSortOption, isDesc: boolean) => void;

  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  setFilterMenuOpen: (open: boolean) => void;
  toggleFilterMenu: () => void;
  setOffline: (offline: boolean) => void;
}
