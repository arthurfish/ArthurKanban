import React from 'react';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { SortableTaskCard } from './SortableTaskCard';
import type { Task, TaskStatus } from '../types';

interface LaneProps {
  id: TaskStatus;
  title: string;
  tasks: Task[];
  onTaskClick: (taskId: string) => void;
}

const LANE_COLORS: Record<TaskStatus, string> = {
  pending: '#6366f1',
  in_progress: '#f59e0b',
  completed: '#22c55e',
};

export function Lane({ id, title, tasks, onTaskClick }: LaneProps) {
  const { setNodeRef } = useDroppable({
    id,
  });

  const taskIds = tasks.map((t) => t.id);

  return (
    <div
      data-laneid={id}
      data-testid="lane"
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: '0 0 310px',
        minWidth: '310px',
        maxHeight: '100%',
        backgroundColor: '#f8fafc',
        borderRadius: '12px',
        padding: '12px',
        border: '1px solid #e2e8f0',
      }}
    >
      {/* Lane Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 4px',
          marginBottom: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: LANE_COLORS[id],
            }}
          />
          <span
            style={{
              fontSize: '15px',
              fontWeight: 700,
              color: '#1e293b',
            }}
          >
            {title}
          </span>
          <span
            style={{
              fontSize: '13px',
              color: '#94a3b8',
              fontWeight: 500,
            }}
          >
            {tasks.length}
          </span>
        </div>
      </div>

      {/* Task list area - this is the droppable zone */}
      <div
        ref={setNodeRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          minHeight: '100px',
          paddingBottom: '8px',
        }}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              onClick={onTaskClick}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '80px',
              border: '2px dashed #cbd5e1',
              borderRadius: '8px',
              color: '#94a3b8',
              fontSize: '13px',
            }}
          >
            拖拽任务到这里
          </div>
        )}
      </div>

      {/* Lane Footer - Add card button */}
      <div style={{ padding: '4px 0' }}>
        <button
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            width: '100%',
            padding: '8px 12px',
            backgroundColor: 'transparent',
            border: '1px dashed #cbd5e1',
            borderRadius: '8px',
            color: '#64748b',
            fontSize: '13px',
            cursor: 'pointer',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#f1f5f9';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
        >
          <span style={{ fontSize: '18px', lineHeight: 1 }}>+</span>
          添加卡片
        </button>
      </div>
    </div>
  );
}
