import { useState, useMemo } from 'react';
import {
  Box,
  Modal,
  Paper,
  Typography,
  TextField,
  Chip,
  Button,
  IconButton,
  Menu,
  MenuItem,
} from '@mui/material';
import { Close as CloseIcon, Save as SaveIcon, Cancel as CancelIcon } from '@mui/icons-material';
import { useTasksContext } from '../context/TasksContext.tsx';
import { useStore } from '../store/useStore.ts';
import type { Task, TaskPriority } from '../types.ts';

interface TaskDetailProps {
  taskId: string;
}

export function TaskDetail({ taskId }: TaskDetailProps) {
  const { tasks, updateTask } = useTasksContext();
  const closeDetail = useStore((s) => s.closeTaskDetail);

  const task = useMemo(() => tasks.find((t) => t.id === taskId), [tasks, taskId]);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState('');
  const [editingDesc, setEditingDesc] = useState(false);
  const [descValue, setDescValue] = useState('');
  const [priorityAnchor, setPriorityAnchor] = useState<null | HTMLElement>(null);
  const [newTag, setNewTag] = useState('');

  if (!task) return null;

  const handleTitleSave = () => {
    const trimmed = titleValue.trim();
    if (!trimmed) {
      setEditingTitle(false);
      return;
    }
    updateTask({ id: task.id, title: trimmed });
    setEditingTitle(false);
  };

  const handleDescSave = () => {
    updateTask({ id: task.id, description: descValue });
    setEditingDesc(false);
  };

  const handlePriorityChange = (priority: TaskPriority) => {
    updateTask({ id: task.id, priority });
    setPriorityAnchor(null);
  };

  const handleAddTag = () => {
    const trimmed = newTag.trim();
    if (!trimmed) return;
    if (task.tags.includes(trimmed)) return;
    updateTask({ id: task.id, tags: [...task.tags, trimmed] });
    setNewTag('');
  };

  const handleRemoveTag = (tag: string) => {
    updateTask({ id: task.id, tags: task.tags.filter((t) => t !== tag) });
  };

  return (
    <Modal open onClose={closeDetail} className="flex items-center justify-center">
      <Paper className="w-[600px] max-h-[80vh] overflow-auto p-6 outline-none m-4">
        <Box className="flex justify-between items-start mb-4">
          {editingTitle ? (
            <TextField
              autoFocus
              fullWidth
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              onBlur={handleTitleSave}
              onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
            />
          ) : (
            <Typography
              variant="h5"
              className="font-bold cursor-pointer"
              onClick={() => {
                setTitleValue(task.title);
                setEditingTitle(true);
              }}
            >
              {task.title}
            </Typography>
          )}
          <IconButton onClick={closeDetail}>
            <CloseIcon />
          </IconButton>
        </Box>

        <Box className="flex items-center gap-2 mb-4">
          <Chip
            label={task.priority}
            color={task.priority === 'high' ? 'error' : task.priority === 'medium' ? 'warning' : 'success'}
            onClick={(e: any) => setPriorityAnchor(e.currentTarget)}
          />
          <Menu
            anchorEl={priorityAnchor}
            open={Boolean(priorityAnchor)}
            onClose={() => setPriorityAnchor(null)}
          >
            {(['low', 'medium', 'high'] as TaskPriority[]).map((p) => (
              <MenuItem key={p} onClick={() => handlePriorityChange(p)}>
                {p}
              </MenuItem>
            ))}
          </Menu>
        </Box>

        <Box className="flex flex-wrap gap-1 mb-4 items-center">
          {task.tags.map((tag) => (
            <Chip key={tag} label={tag} variant="outlined" onDelete={() => handleRemoveTag(tag)} />
          ))}
          <TextField
            size="small"
            placeholder="添加标签"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
          />
        </Box>

        <Box>
          {editingDesc ? (
            <Box>
              <TextField
                autoFocus
                multiline
                fullWidth
                value={descValue}
                onChange={(e) => setDescValue(e.target.value)}
              />
              <Box className="flex gap-2 mt-2">
                <Button variant="contained" size="small" startIcon={<SaveIcon />} onClick={handleDescSave}>
                  保存
                </Button>
                <Button variant="outlined" size="small" startIcon={<CancelIcon />} onClick={() => setEditingDesc(false)}>
                  取消
                </Button>
              </Box>
            </Box>
          ) : (
            <Typography
              variant="body1"
              className="whitespace-pre-wrap cursor-pointer min-h-[60px] p-2 bg-slate-50 rounded"
              onClick={() => {
                setDescValue(task.description);
                setEditingDesc(true);
              }}
            >
              {task.description || '点击编辑描述'}
            </Typography>
          )}
        </Box>
      </Paper>
    </Modal>
  );
}
