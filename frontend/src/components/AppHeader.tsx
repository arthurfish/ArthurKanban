import { useState, useMemo, useRef } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  TextField,
  Avatar,
  IconButton,
  Menu,
  MenuItem,
  Button,
  InputAdornment,
  ListItemText,
  Popover,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  ViewList as ViewListIcon,
  Search as SearchIcon,
  FilterList as FilterListIcon,
  Sort as SortIcon,
  AccountCircle,
} from '@mui/icons-material';
import { useStore } from '../store/useStore.ts';
import { useTasksContext } from '../context/TasksContext.tsx';
import type { Task, TaskPriority, TaskSortOption } from '../types.ts';

export function AppHeader() {
  const { currentView, searchQuery, setSearchQuery, filterPriorities, filterTags, setViewMode, setTableSort, tableSortBy, tableSortDesc, openTaskDetail, togglePriorityFilter, toggleTagFilter } = useStore();
  const { tasks } = useTasksContext();

  const [filterAnchor, setFilterAnchor] = useState<null | HTMLElement>(null);
  const [sortAnchor, setSortAnchor] = useState<null | HTMLElement>(null);
  const [searchResultsOpen, setSearchResultsOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    (tasks as Task[]).forEach((t) => t.tags.forEach((tag) => set.add(tag)));
    return Array.from(set);
  }, [tasks]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return (tasks as Task[]).filter(
      (t) =>
        t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
    );
  }, [tasks, searchQuery]);

  return (
    <AppBar position="static" className="z-50">
      <Toolbar className="gap-4">
        <DashboardIcon className="text-white" />
        <Typography variant="h6" component="div" className="flex-shrink-0">
          ArthurKanban
        </Typography>

        <Box className="flex-1" />

        <Box className="flex items-center gap-2">
          {currentView === 'table' && (
            <>
              <Button
                startIcon={<SortIcon />}
                color="inherit"
                onClick={(e) => setSortAnchor(e.currentTarget)}
              >
                切换排序方式
              </Button>
              <Menu
                anchorEl={sortAnchor}
                open={Boolean(sortAnchor)}
                onClose={() => setSortAnchor(null)}
              >
                {(['priority', 'updated_at', 'created_at'] as TaskSortOption[]).map((s) => (
                  <MenuItem
                    key={s}
                    selected={tableSortBy === s}
                    onClick={() => {
                      setTableSort(s, tableSortBy === s ? !tableSortDesc : true);
                      setSortAnchor(null);
                    }}
                  >
                    <ListItemText primary={s} />
                  </MenuItem>
                ))}
              </Menu>
            </>
          )}

          <Button
            startIcon={<FilterListIcon />}
            color="inherit"
            onClick={(e) => setFilterAnchor(e.currentTarget)}
          >
            筛选
          </Button>
          <Menu
            anchorEl={filterAnchor}
            open={Boolean(filterAnchor)}
            onClose={() => setFilterAnchor(null)}
          >
            <Typography variant="subtitle2" className="px-4 pt-2">
              优先级
            </Typography>
            {(['low', 'medium', 'high'] as TaskPriority[]).map((p) => (
              <MenuItem
                key={p}
                onClick={() => togglePriorityFilter(p)}
                selected={filterPriorities.includes(p)}
              >
                {p}
              </MenuItem>
            ))}
            <Typography variant="subtitle2" className="px-4 pt-2">
              Tags
            </Typography>
            {allTags.map((tag) => (
              <MenuItem
                key={tag}
                onClick={() => toggleTagFilter(tag)}
                selected={filterTags.includes(tag)}
              >
                {tag}
              </MenuItem>
            ))}
          </Menu>
        </Box>

        <Box className="relative w-64">
          <TextField
            ref={searchRef}
            placeholder="搜索"
            size="small"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchResultsOpen(true);
            }}
            onFocus={() => setSearchResultsOpen(true)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon className="text-white" />
                </InputAdornment>
              ),
            }}
            className="w-full"
            sx={{ input: { color: 'white' } }}
          />
          <Popover
            open={searchResultsOpen && searchResults.length > 0}
            anchorEl={searchRef.current}
            onClose={() => setSearchResultsOpen(false)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            transformOrigin={{ vertical: 'top', horizontal: 'center' }}
            disableAutoFocus
            disableEnforceFocus
          >
            <Box className="max-h-80 overflow-auto w-96">
              {searchResults.map((task) => (
                <Box
                  key={task.id}
                  className="p-3 border-b cursor-pointer hover:bg-slate-100"
                  onClick={() => {
                    openTaskDetail(task.id);
                    setSearchResultsOpen(false);
                  }}
                >
                  <Typography variant="subtitle2" className="truncate">
                    {task.title}
                  </Typography>
                  <Typography variant="body2" className="text-slate-500 truncate">
                    {task.description}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Popover>
        </Box>

        <IconButton color="inherit" onClick={() => setViewMode(currentView === 'kanban' ? 'table' : 'kanban')}>
          {currentView === 'kanban' ? <ViewListIcon /> : <DashboardIcon />}
        </IconButton>

        <Avatar className="ml-2">
          <AccountCircle />
        </Avatar>
      </Toolbar>
    </AppBar>
  );
}
