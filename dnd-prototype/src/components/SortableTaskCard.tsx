import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Task } from '../types';

interface SortableTaskCardProps {
  task: Task;
  onClick: (taskId: string) => void;
}

const PRIORITY_COLORS: Record<string, string> = {
  high: '#ef4444',
  medium: '#f59e0b',
  low: '#22c55e',
};

const PRIORITY_LABELS: Record<string, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

export function SortableTaskCard({ task, onClick }: SortableTaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    width: '280px',
    padding: '12px 16px',
    marginBottom: '8px',
    backgroundColor: isDragging ? '#e0e7ff' : '#ffffff',
    borderRadius: '8px',
    boxShadow: isDragging
      ? '0 8px 25px rgba(0,0,0,0.15)'
      : '0 1px 3px rgba(0,0,0,0.1)',
    cursor: 'grab',
    border: '1px solid #e2e8f0',
    position: 'relative' as const,
    zIndex: isDragging ? 999 : 'auto',
    userSelect: 'none' as const,
  };

  const handleClick = (e: React.MouseEvent) => {
    // Only open detail if it's a click, not a drag
    if (!isDragging) {
      onClick(task.id);
    }
  };

  return (
    <div
      ref={setNodeRef}
      data-taskid={task.id}
      data-testid="task-card"
      style={style}
      {...attributes}
      {...listeners}
      onClick={handleClick}
    >
      <div
        style={{
          fontSize: '14px',
          fontWeight: 600,
          color: '#1e293b',
          marginBottom: '6px',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {task.title}
      </div>
      {task.description && (
        <div
          style={{
            fontSize: '12px',
            color: '#64748b',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            marginBottom: '8px',
          }}
        >
          {task.description}
        </div>
      )}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            display: 'inline-block',
            padding: '2px 8px',
            borderRadius: '12px',
            fontSize: '11px',
            fontWeight: 500,
            color: '#fff',
            backgroundColor: PRIORITY_COLORS[task.priority],
          }}
        >
          {PRIORITY_LABELS[task.priority]}
        </span>
        {task.tags.map((tag) => (
          <span
            key={tag}
            style={{
              display: 'inline-block',
              padding: '2px 8px',
              borderRadius: '12px',
              fontSize: '11px',
              color: '#475569',
              backgroundColor: '#f1f5f9',
              border: '1px solid #e2e8f0',
            }}
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}
