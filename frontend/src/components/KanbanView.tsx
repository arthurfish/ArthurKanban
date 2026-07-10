import { useMemo, useState, useCallback, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { Box, IconButton, useMediaQuery, useTheme } from '@mui/material';
import { ChevronLeft as ChevronLeftIcon, ChevronRight as ChevronRightIcon } from '@mui/icons-material';
import { Lane } from './Lane.tsx';
import { SortableTaskCard } from './SortableTaskCard.tsx';
import { useTasksContext } from '../context/TasksContext.tsx';
import { useStore } from '../store/useStore.ts';
import { useToast } from '../context/ToastContext.tsx';
import { useFilteredTasks, groupByLane } from '../hooks/taskHelpers.ts';
import type { Task, TaskStatus } from '../types.ts';

const LANES: { id: TaskStatus; title: string }[] = [
  { id: 'pending', title: 'Pending' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'completed', title: 'Completed' },
];

export function KanbanView() {
  const { tasks, createTask, moveTask, deleteTask } = useTasksContext();
  const { notifyDeleted } = useToast();
  const { searchQuery, filterPriorities, filterTags, isOffline } = useStore();
  const filteredTasks = useFilteredTasks(tasks, searchQuery, filterPriorities, filterTags);
  const [tasksByLane, setTasksByLane] = useState<Record<TaskStatus, Task[]>>(groupByLane(filteredTasks));
  const [activeId, setActiveId] = useState<string | null>(null);
  const openDetail = useStore((s) => s.openTaskDetail);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [mobileLaneIndex, setMobileLaneIndex] = useState(0);

  useEffect(() => {
    setTasksByLane(groupByLane(filteredTasks));
  }, [filteredTasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const allTasksMap = useMemo(() => {
    const map = new Map<string, Task>();
    for (const task of filteredTasks) map.set(task.id, task);
    return map;
  }, [filteredTasks]);

  const findContainer = useCallback(
    (id: string): TaskStatus | undefined => {
      if (LANES.some((l) => l.id === id)) return id as TaskStatus;
      for (const lane of LANES) {
        if (tasksByLane[lane.id].some((t) => t.id === id)) return lane.id;
      }
      return undefined;
    },
    [tasksByLane]
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    const activeId = active.id as string;
    const overId = over.id as string;
    if (activeId === overId) return;
    const activeContainer = findContainer(activeId);
    const overContainer = findContainer(overId);
    if (!activeContainer || !overContainer) return;

    setTasksByLane((prev) => {
      if (activeContainer === overContainer) {
        const items = [...prev[activeContainer]];
        const oldIndex = items.findIndex((t) => t.id === activeId);
        const newIndex = items.findIndex((t) => t.id === overId);
        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return prev;
        const reordered = arrayMove(items, oldIndex, newIndex).map((t, i) => ({ ...t, order: i }));
        return { ...prev, [activeContainer]: reordered };
      }
      const sourceItems = [...prev[activeContainer]].filter((t) => t.id !== activeId);
      const destItems = [...prev[overContainer]];
      const movedTask = allTasksMap.get(activeId);
      if (!movedTask) return prev;
      const overIndexInDest = destItems.findIndex((t) => t.id === overId);
      const overIndex = overIndexInDest !== -1 ? overIndexInDest : destItems.length;
      destItems.splice(overIndex, 0, { ...movedTask, status: overContainer });
      return {
        ...prev,
        [activeContainer]: sourceItems.map((t, i) => ({ ...t, order: i })),
        [overContainer]: destItems.map((t, i) => ({ ...t, order: i })),
      };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active } = event;
    setActiveId(null);
    const activeId = active.id as string;

    // Determine the active task's current container and order in local state
    // (updated by handleDragOver). This is where the user visually dropped it.
    const activeContainer = findContainer(activeId);
    if (!activeContainer) return;

    const movedTask = allTasksMap.get(activeId);
    if (!movedTask) return;

    const destList = tasksByLane[activeContainer];
    const movedIndex = destList.findIndex((t) => t.id === activeId);
    const finalOrder = movedIndex !== -1 ? movedIndex : destList.length;

    // Only persist if the status or order actually changed
    if (movedTask.status === activeContainer && movedTask.order === finalOrder) {
      return;
    }

    moveTask({
      id: activeId,
      newStatus: activeContainer,
      newOrder: finalOrder,
    });
  }

  function handleAddTask(status: TaskStatus) {
    if (isOffline) return;
    const title = window.prompt('请输入任务标题');
    if (!title || !title.trim()) return;
    createTask({ title: title.trim(), status });
  }

  function handleClearLane(status: TaskStatus) {
    if (isOffline) return;
    if (!window.confirm('确定要清空该泳道吗？')) return;
    for (const task of tasksByLane[status]) {
      deleteTask({ id: task.id });
    }
  }

  async function handleDeleteTask(taskId: string) {
    if (isOffline) return;
    const task = tasks.find((t) => t.id === taskId);
    await deleteTask({ id: taskId });
    if (task) notifyDeleted(task);
  }

  const activeTask = activeId ? allTasksMap.get(activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <Box className="flex h-full items-start p-4 overflow-x-auto">
        {isMobile ? (
          <Box className="flex flex-col w-full h-full">
            <Box className="flex justify-between items-center mb-2">
              <IconButton
                disabled={mobileLaneIndex === 0}
                onClick={() => setMobileLaneIndex((i) => Math.max(0, i - 1))}
              >
                <ChevronLeftIcon />
              </IconButton>
              <span>{LANES[mobileLaneIndex].title}</span>
              <IconButton
                disabled={mobileLaneIndex === LANES.length - 1}
                onClick={() => setMobileLaneIndex((i) => Math.min(LANES.length - 1, i + 1))}
              >
                <ChevronRightIcon />
              </IconButton>
            </Box>
            <Box className="flex-1">
              <Lane
                id={LANES[mobileLaneIndex].id}
                title={LANES[mobileLaneIndex].title}
                tasks={tasksByLane[LANES[mobileLaneIndex].id]}
                onTaskClick={openDetail}
                onAddTask={handleAddTask}
                onClearLane={handleClearLane}
                onDeleteTask={handleDeleteTask}
                readOnly={isOffline}
              />
            </Box>
          </Box>
        ) : (
          LANES.map((lane) => (
            <Lane
              key={lane.id}
              id={lane.id}
              title={lane.title}
              tasks={tasksByLane[lane.id]}
              onTaskClick={openDetail}
              onAddTask={handleAddTask}
              onClearLane={handleClearLane}
              onDeleteTask={handleDeleteTask}
              readOnly={isOffline}
            />
          ))
        )}
      </Box>
      <DragOverlay>{activeTask ? <SortableTaskCard task={activeTask} onClick={() => {}} onDelete={() => {}} /> : null}</DragOverlay>
    </DndContext>
  );
}
