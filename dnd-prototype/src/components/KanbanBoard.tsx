import React, { useState, useCallback, useMemo } from 'react';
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
import { Lane } from './Lane';
import { TaskCardOverlay } from './TaskCardOverlay';
import { LANES, INITIAL_TASKS } from '../data';
import type { Task, TaskStatus } from '../types';

export function KanbanBoard() {
  // State: tasks grouped by status
  const [tasksByLane, setTasksByLane] = useState<Record<TaskStatus, Task[]>>(
    () => {
      const initial: Record<TaskStatus, Task[]> = {
        pending: [],
        in_progress: [],
        completed: [],
      };
      for (const task of INITIAL_TASKS) {
        initial[task.status].push(task);
      }
      // Sort each lane by order
      for (const key of Object.keys(initial) as TaskStatus[]) {
        initial[key].sort((a, b) => a.order - b.order);
      }
      return initial;
    }
  );

  // Active (currently dragged) task id
  const [activeId, setActiveId] = useState<string | null>(null);

  // Log of drag operations for debugging
  const [dragLog, setDragLog] = useState<string[]>([]);

  // Detail modal state
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);

  // Sensors: pointer with distance constraint to distinguish click from drag
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  // Flatten all tasks for quick lookup
  const allTasks = useMemo(() => {
    const map = new Map<string, Task>();
    for (const lane of Object.values(tasksByLane)) {
      for (const task of lane) {
        map.set(task.id, task);
      }
    }
    return map;
  }, [tasksByLane]);

  // Helper: find which lane a given item-id belongs to
  const findContainer = useCallback(
    (id: string): TaskStatus | undefined => {
      // Check if id is a lane id itself
      if (LANES.some((l) => l.id === id)) {
        return id as TaskStatus;
      }
      // Otherwise, find which lane contains this task
      for (const lane of LANES) {
        if (tasksByLane[lane.id].some((t) => t.id === id)) {
          return lane.id;
        }
      }
      return undefined;
    },
    [tasksByLane]
  );

  const addLog = useCallback((msg: string) => {
    setDragLog((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev].slice(0, 20));
  }, []);

  // === Drag event handlers ===

  function handleDragStart(event: DragStartEvent) {
    const { active } = event;
    setActiveId(active.id as string);
    addLog(`开始拖拽: ${active.id}`);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // Don't do anything if dragging over itself
    if (activeId === overId) return;

    const activeContainer = findContainer(activeId);
    const overContainer = findContainer(overId);

    if (!activeContainer || !overContainer) return;

    setTasksByLane((prev) => {
      // Case 1: Same container — reorder within the same lane
      if (activeContainer === overContainer) {
        const items = [...prev[activeContainer]];
        const oldIndex = items.findIndex((t) => t.id === activeId);
        const newIndex = items.findIndex((t) => t.id === overId);

        if (oldIndex === -1 || newIndex === -1) return prev;
        if (oldIndex === newIndex) return prev;

        const reordered = arrayMove(items, oldIndex, newIndex).map(
          (t, i) => ({ ...t, order: i })
        );

        return {
          ...prev,
          [activeContainer]: reordered,
        };
      }

      // Case 2: Cross-container — move from one lane to another
      const sourceItems = [...prev[activeContainer]];
      const destItems = [...prev[overContainer]];

      const activeIndex = sourceItems.findIndex((t) => t.id === activeId);
      if (activeIndex === -1) return prev;

      // Remove from source
      const [movedTask] = sourceItems.splice(activeIndex, 1);

      // Update the task's status
      movedTask.status = overContainer;

      // Determine insertion index in destination
      let overIndex: number;
      const overIndexInDest = destItems.findIndex((t) => t.id === overId);

      if (overIndexInDest !== -1) {
        // Over is a task in the destination lane
        overIndex = overIndexInDest;
      } else {
        // Over is the container itself — append to end
        overIndex = destItems.length;
      }

      // Insert at the correct position
      destItems.splice(overIndex, 0, movedTask);

      // Re-index orders
      const updatedSource = sourceItems.map((t, i) => ({ ...t, order: i }));
      const updatedDest = destItems.map((t, i) => ({ ...t, order: i }));

      addLog(`跨泳道移动: ${activeId} from ${activeContainer} to ${overContainer}`);

      return {
        ...prev,
        [activeContainer]: updatedSource,
        [overContainer]: updatedDest,
      };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);

    if (!over) {
      addLog(`拖拽结束(取消): ${active.id}`);
      return;
    }

    const activeId = active.id as string;
    const overId = over.id as string;

    addLog(`拖拽完成: ${activeId} -> over ${overId}`);

    // Final reorder in case onDragOver missed the last position
    const activeContainer = findContainer(activeId);
    const overContainer = findContainer(overId);

    if (!activeContainer || !overContainer) return;

    // If same container and over a task, do final reorder
    if (activeContainer === overContainer && activeId !== overId) {
      setTasksByLane((prev) => {
        const items = [...prev[activeContainer]];
        const oldIndex = items.findIndex((t) => t.id === activeId);
        const newIndex = items.findIndex((t) => t.id === overId);

        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex)
          return prev;

        const reordered = arrayMove(items, oldIndex, newIndex).map(
          (t, i) => ({ ...t, order: i })
        );

        return {
          ...prev,
          [activeContainer]: reordered,
        };
      });
    }
  }

  // Get the active task for the drag overlay
  const activeTask = activeId ? allTasks.get(activeId) : null;

  // Detail modal task
  const detailTask = detailTaskId ? allTasks.get(detailTaskId) : null;

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header
        style={{
          padding: '16px 24px',
          backgroundColor: '#1e293b',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '22px' }}>📋</span>
          <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>
            ArthurKanban — dnd-kit 原型测试
          </h1>
        </div>
        <div style={{ fontSize: '13px', color: '#94a3b8' }}>
          拖拽卡片到不同泳道或重新排序
        </div>
      </header>

      {/* Main content */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          overflow: 'hidden',
        }}
      >
        {/* Kanban area */}
        <div
          style={{
            flex: 1,
            padding: '20px',
            overflowX: 'auto',
            overflowY: 'hidden',
          }}
        >
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div
              style={{
                display: 'flex',
                gap: '16px',
                height: '100%',
                alignItems: 'flex-start',
              }}
            >
              {LANES.map((lane) => (
                <Lane
                  key={lane.id}
                  id={lane.id}
                  title={lane.title}
                  tasks={tasksByLane[lane.id]}
                  onTaskClick={(id) => setDetailTaskId(id)}
                />
              ))}
            </div>

            <DragOverlay>
              {activeTask ? <TaskCardOverlay task={activeTask} /> : null}
            </DragOverlay>
          </DndContext>
        </div>

        {/* Debug sidebar */}
        <div
          style={{
            width: '320px',
            flexShrink: 0,
            backgroundColor: '#1e293b',
            color: '#e2e8f0',
            padding: '16px',
            overflowY: 'auto',
            fontSize: '12px',
            fontFamily: 'monospace',
          }}
        >
          <h3 style={{ margin: '0 0 12px', fontSize: '14px', color: '#94a3b8' }}>
            📊 拖拽日志 & 状态
          </h3>

          {/* Current state */}
          <div style={{ marginBottom: '16px' }}>
            {LANES.map((lane) => (
              <div key={lane.id} style={{ marginBottom: '8px' }}>
                <div style={{ color: '#94a3b8', fontWeight: 600 }}>
                  {lane.title}:
                </div>
                {tasksByLane[lane.id].map((t) => (
                  <div key={t.id} style={{ paddingLeft: '8px', color: '#cbd5e1' }}>
                    [{t.order}] {t.title}
                  </div>
                ))}
              </div>
            ))}
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #334155', margin: '12px 0' }} />

          {/* MoveTaskInput simulation */}
          <div style={{ marginBottom: '12px' }}>
            <h4 style={{ margin: '0 0 8px', color: '#94a3b8', fontSize: '13px' }}>
              📝 MoveTaskInput 模拟:
            </h4>
            <div style={{ color: '#67e8f9', whiteSpace: 'pre-wrap' }}>
              {activeTask
                ? JSON.stringify(
                    {
                      id: activeTask.id,
                      newStatus: activeTask.status,
                      newOrder: activeTask.order,
                    },
                    null,
                    2
                  )
                : '(无拖拽进行中)'}
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #334155', margin: '12px 0' }} />

          {/* Drag log */}
          <h4 style={{ margin: '0 0 8px', color: '#94a3b8', fontSize: '13px' }}>
            📜 拖拽事件日志:
          </h4>
          {dragLog.length === 0 ? (
            <div style={{ color: '#64748b' }}>尚无拖拽操作</div>
          ) : (
            dragLog.map((log, i) => (
              <div
                key={i}
                style={{
                  padding: '2px 0',
                  color: i === 0 ? '#67e8f9' : '#64748b',
                  borderBottom: '1px solid #1e293b',
                }}
              >
                {log}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Task Detail Modal */}
      {detailTask && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            paddingTop: '80px',
            zIndex: 1000,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailTaskId(null);
          }}
        >
          <div
            style={{
              backgroundColor: '#fff',
              borderRadius: '12px',
              padding: '24px',
              width: '500px',
              maxHeight: '70vh',
              overflow: 'auto',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '16px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '20px', color: '#1e293b' }}>
                {detailTask.title}
              </h2>
              <button
                onClick={() => setDetailTaskId(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '20px',
                  cursor: 'pointer',
                  color: '#94a3b8',
                  padding: '4px',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginBottom: '12px' }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '4px 12px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: 500,
                  color: '#fff',
                  backgroundColor:
                    detailTask.status === 'pending'
                      ? '#6366f1'
                      : detailTask.status === 'in_progress'
                      ? '#f59e0b'
                      : '#22c55e',
                }}
              >
                {detailTask.status}
              </span>
              <span
                style={{
                  display: 'inline-block',
                  marginLeft: '8px',
                  padding: '4px 12px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: 500,
                  color: '#fff',
                  backgroundColor:
                    detailTask.priority === 'high'
                      ? '#ef4444'
                      : detailTask.priority === 'medium'
                      ? '#f59e0b'
                      : '#22c55e',
                }}
              >
                {detailTask.priority}
              </span>
            </div>

            <div style={{ marginBottom: '12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {detailTask.tags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '16px',
                    fontSize: '12px',
                    color: '#475569',
                    backgroundColor: '#f1f5f9',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            <div
              style={{
                padding: '16px',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                color: '#334155',
                fontSize: '14px',
                lineHeight: 1.6,
              }}
            >
              {detailTask.description || '无描述'}
            </div>

            <div
              style={{
                marginTop: '16px',
                padding: '12px',
                backgroundColor: '#f1f5f9',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#64748b',
                fontFamily: 'monospace',
              }}
            >
              <div>ID: {detailTask.id}</div>
              <div>Status: {detailTask.status}</div>
              <div>Order: {detailTask.order}</div>
              <div>Created: {new Date(detailTask.created_at).toLocaleString()}</div>
              <div>Updated: {new Date(detailTask.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
