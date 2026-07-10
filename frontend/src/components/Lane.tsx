import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Box, Typography, IconButton, Menu, MenuItem, Button, Paper } from '@mui/material';
import { MoreVert as MoreVertIcon, Add as AddIcon } from '@mui/icons-material';
import { SortableTaskCard } from './SortableTaskCard.tsx';
import type { Task, TaskStatus } from '../types.ts';

interface LaneProps {
  id: TaskStatus;
  title: string;
  tasks: Task[];
  onTaskClick: (taskId: string) => void;
  onAddTask: (status: TaskStatus) => void;
  onClearLane: (status: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
  readOnly?: boolean;
}

const LANETITLES: Record<TaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function Lane({ id, title, tasks, onTaskClick, onAddTask, onClearLane, onDeleteTask, readOnly }: LaneProps) {
  const { setNodeRef } = useDroppable({ id });
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const taskIds = tasks.map((t) => t.id);

  return (
    <Paper
      data-laneid={id}
      data-testid="lane"
      className="flex flex-col flex-shrink-0 w-80 h-full max-h-full mx-2 bg-slate-100 dark:bg-slate-800"
      elevation={2}
    >
      <Box className="flex items-center justify-between p-3 border-b border-slate-200 dark:border-slate-700">
        <Typography variant="subtitle1" className="font-bold">
          {LANETITLES[id] || title}
        </Typography>
        <Box className="flex items-center gap-2">
          <Typography variant="body2" className="text-slate-500 dark:text-slate-400">
            {tasks.length}
          </Typography>
          <IconButton size="small" onClick={(e) => setAnchorEl(e.currentTarget)} disabled={readOnly}>
            <MoreVertIcon fontSize="small" />
          </IconButton>
          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
            <MenuItem disabled={readOnly} onClick={() => { onAddTask(id); setAnchorEl(null); }}>添加任务</MenuItem>
            <MenuItem disabled={readOnly} onClick={() => { onClearLane(id); setAnchorEl(null); }}>清空任务</MenuItem>
          </Menu>
        </Box>
      </Box>

      <Box ref={setNodeRef} className="flex-1 overflow-y-auto p-2 min-h-0">
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} onClick={onTaskClick} onDelete={onDeleteTask} readOnly={readOnly} />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <Box className="h-20 flex items-center justify-center border-2 border-dashed border-slate-300 rounded text-slate-400 text-sm">
            拖拽任务到这里
          </Box>
        )}
      </Box>

      <Box className="p-2 border-t border-slate-200 dark:border-slate-700">
        <Button
          fullWidth
          startIcon={<AddIcon />}
          variant="outlined"
          size="small"
          onClick={() => onAddTask(id)}
          disabled={readOnly}
        >
          添加卡片
        </Button>
      </Box>
    </Paper>
  );
}
