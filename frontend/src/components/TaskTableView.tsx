import { useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Box,
  Typography,
} from '@mui/material';
import { Delete as DeleteIcon } from '@mui/icons-material';
import { useTasksContext } from '../context/TasksContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { useStore } from '../store/useStore.ts';
import { useFilteredTasks, sortTableTasks } from '../hooks/taskHelpers.ts';
import type { Task, TaskStatus } from '../types.ts';

const STATUS_TITLES: Record<TaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function TaskTableView() {
  const { tasks, deleteTask } = useTasksContext();
  const { notifyDeleted } = useToast();
  const isOffline = useStore((s) => s.isOffline);
  const { searchQuery, filterPriorities, filterTags, tableSortBy, tableSortDesc, openTaskDetail } = useStore();
  const filteredTasks = useFilteredTasks(tasks, searchQuery, filterPriorities, filterTags);
  const sortedTasks = useMemo(
    () => sortTableTasks(filteredTasks, tableSortBy, tableSortDesc),
    [filteredTasks, tableSortBy, tableSortDesc]
  );

  if (sortedTasks.length === 0) {
    return (
      <Box className="h-full flex items-center justify-center text-slate-400">
        <Typography variant="h6">暂无数据</Typography>
      </Box>
    );
  }

  return (
    <TableContainer component={Paper} className="h-full">
      <Table stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell>标题</TableCell>
            <TableCell>优先级</TableCell>
            <TableCell>泳道</TableCell>
            <TableCell>Tags</TableCell>
            <TableCell>描述</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {sortedTasks.map((task) => (
            <TableRow
              key={task.id}
              hover
              onClick={() => openTaskDetail(task.id)}
              className="cursor-pointer"
            >
              <TableCell className="truncate max-w-xs" title={task.title}>
                {task.title}
              </TableCell>
              <TableCell>
                <Chip
                  size="small"
                  label={task.priority}
                  color={task.priority === 'high' ? 'error' : task.priority === 'medium' ? 'warning' : 'success'}
                />
              </TableCell>
              <TableCell>{STATUS_TITLES[task.status]}</TableCell>
              <TableCell className="truncate max-w-xs">
                {task.tags.join(', ')}
              </TableCell>
              <TableCell className="truncate max-w-md" title={task.description}>
                {task.description}
              </TableCell>
              <TableCell>
                <IconButton
                  size="small"
                  disabled={isOffline}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteTask({ id: task.id });
                    notifyDeleted(task);
                  }}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
