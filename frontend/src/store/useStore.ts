import { create } from 'zustand';
import type { AppUIState, AppUIActions, TaskPriority, ThemeMode } from '../types.ts';

export const useStore = create<AppUIState & AppUIActions>((set) => ({
  currentView: 'kanban',
  activeTaskId: null,
  searchQuery: '',
  filterPriorities: [],
  filterTags: [],
  tableSortBy: 'priority',
  tableSortDesc: true,

  themeMode: 'light',
  isFilterMenuOpen: false,
  isOffline: false,

  setViewMode: (mode) => set({ currentView: mode }),
  openTaskDetail: (taskId) => set({ activeTaskId: taskId }),
  closeTaskDetail: () => set({ activeTaskId: null }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  togglePriorityFilter: (priority) =>
    set((state) => ({
      filterPriorities: state.filterPriorities.includes(priority)
        ? state.filterPriorities.filter((p) => p !== priority)
        : [...state.filterPriorities, priority],
    })),
  toggleTagFilter: (tag) =>
    set((state) => ({
      filterTags: state.filterTags.includes(tag)
        ? state.filterTags.filter((t) => t !== tag)
        : [...state.filterTags, tag],
    })),
  setTableSort: (sortBy, isDesc) => set({ tableSortBy: sortBy, tableSortDesc: isDesc }),

  setThemeMode: (mode: ThemeMode) => set({ themeMode: mode }),
  toggleTheme: () => set((state) => ({ themeMode: state.themeMode === 'light' ? 'dark' : 'light' })),
  setFilterMenuOpen: (open) => set({ isFilterMenuOpen: open }),
  toggleFilterMenu: () => set((state) => ({ isFilterMenuOpen: !state.isFilterMenuOpen })),
  setOffline: (offline) => set({ isOffline: offline }),
}));
