import { useMemo } from 'react';
import type { Task, TaskStatus, TaskPriority, TaskSortOption } from '../types.ts';

export function useFilteredTasks(tasks: Task[], searchQuery: string, filterPriorities: TaskPriority[], filterTags: string[]) {
  return useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (q && !t.title.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) return false;
      if (filterPriorities.length > 0 && !filterPriorities.includes(t.priority)) return false;
      if (filterTags.length > 0 && !filterTags.some((tag) => t.tags.includes(tag))) return false;
      return true;
    });
  }, [tasks, searchQuery, filterPriorities, filterTags]);
}

export function groupByLane(tasks: Task[]) {
  const groups: Record<TaskStatus, Task[]> = {
    pending: [],
    in_progress: [],
    completed: [],
  };
  for (const t of tasks) {
    groups[t.status].push(t);
  }
  for (const k of Object.keys(groups) as TaskStatus[]) {
    groups[k].sort((a, b) => a.order - b.order);
  }
  return groups;
}

const PRIORITY_VALUE: Record<TaskPriority, number> = { low: 0, medium: 1, high: 2 };

export function sortTableTasks(tasks: Task[], sortBy: TaskSortOption, desc: boolean) {
  const sorted = [...tasks];
  sorted.sort((a, b) => {
    let diff = 0;
    if (sortBy === 'priority') diff = PRIORITY_VALUE[a.priority] - PRIORITY_VALUE[b.priority];
    else if (sortBy === 'created_at') diff = a.created_at - b.created_at;
    else if (sortBy === 'updated_at') diff = a.updated_at - b.updated_at;
    return desc ? -diff : diff;
  });
  return sorted;
}
