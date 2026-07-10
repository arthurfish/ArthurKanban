import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card, CardContent, Typography, IconButton, Box, Chip } from '@mui/material';
import { Delete as DeleteIcon, ArrowUpward as PriorityIcon } from '@mui/icons-material';
import type { Task } from '../types.ts';

interface SortableTaskCardProps {
  task: Task;
  onClick: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onPriorityChange?: (taskId: string) => void;
  readOnly?: boolean;
}

export function SortableTaskCard({ task, onClick, onDelete, onPriorityChange, readOnly }: SortableTaskCardProps) {
  const [hovered, setHovered] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(task.id);
  };

  const handlePriority = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onPriorityChange) onPriorityChange(task.id);
  };

  return (
    <Card
      ref={setNodeRef}
      data-taskid={task.id}
      data-testid="task-card"
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onClick(task.id)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="mb-2 cursor-grab relative"
      elevation={isDragging ? 4 : 1}
    >
      <CardContent className="p-3">
        <Typography variant="subtitle2" className="truncate" title={task.title}>
          {task.title}
        </Typography>
        <Typography variant="body2" className="text-slate-500 truncate text-xs mt-1" title={task.description}>
          {task.description || '无描述'}
        </Typography>
        <Box className="flex flex-wrap gap-1 mt-2">
          <Chip size="small" label={task.priority} color={task.priority === 'high' ? 'error' : task.priority === 'medium' ? 'warning' : 'success'} />
          {task.tags.map((tag) => (
            <Chip key={tag} size="small" label={tag} variant="outlined" />
          ))}
        </Box>
      </CardContent>
      {hovered && !readOnly && (
        <Box className="absolute bottom-2 right-2 flex gap-1 bg-white/80 rounded">
          <IconButton size="small" onClick={handlePriority} title="改变优先级">
            <PriorityIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={handleDelete} title="删除">
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>
      )}
    </Card>
  );
}
