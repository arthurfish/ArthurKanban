import React from 'react';
import type { Task } from '../types';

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

interface TaskCardOverlayProps {
  task: Task;
}

export function TaskCardOverlay({ task }: TaskCardOverlayProps) {
  return (
    <div
      style={{
        width: '280px',
        padding: '12px 16px',
        backgroundColor: '#ffffff',
        borderRadius: '8px',
        boxShadow: '0 12px 30px rgba(0,0,0,0.2)',
        border: '2px solid #6366f1',
        opacity: 0.9,
      }}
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
