import { useState, useMemo, useRef, useEffect } from 'react';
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
  Tooltip,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  ViewList as ViewListIcon,
  BarChart as BarChartIcon,
  Search as SearchIcon,
  FilterList as FilterListIcon,
  Sort as SortIcon,
  AccountCircle,
  LightMode as LightModeIcon,
  DarkMode as DarkModeIcon,
} from '@mui/icons-material';
import { useStore } from '../store/useStore.ts';
import { useTasksContext } from '../context/TasksContext.tsx';
import type { Task, TaskPriority, TaskSortOption, TaskViewMode } from '../types.ts';

const VIEW_CYCLE: TaskViewMode[] = ['kanban', 'table', 'statistics'];

const VIEW_ICON: Record<TaskViewMode, React.ReactNode> = {
  kanban: <DashboardIcon />,
  table: <ViewListIcon />,
  statistics: <BarChartIcon />,
};

export function AppHeader() {
  const {
    currentView,
    searchQuery,
    setSearchQuery,
    filterPriorities,
    filterTags,
    setViewMode,
    setTableSort,
    tableSortBy,
    tableSortDesc,
    openTaskDetail,
    togglePriorityFilter,
    toggleTagFilter,
    themeMode,
    toggleTheme,
    isFilterMenuOpen,
    setFilterMenuOpen,
  } = useStore();
  const { tasks } = useTasksContext();

  const [sortAnchor, setSortAnchor] = useState<null | HTMLElement>(null);
  const [searchResultsOpen, setSearchResultsOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);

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

  // When the store says the filter menu should be open (e.g. via shortcut "f"),
  // anchor it to the filter button.
  useEffect(() => {
    if (isFilterMenuOpen && filterButtonRef.current) {
      // MUI Menu open is driven by filterAnchor; set it via clicking programmatically is messy,
      // so we drive the Menu with isFilterMenuOpen directly below.
    }
  }, [isFilterMenuOpen]);

  const cycleView = () => {
    const idx = VIEW_CYCLE.indexOf(currentView);
    const next = VIEW_CYCLE[(idx + 1) % VIEW_CYCLE.length];
    setViewMode(next);
  };

  return (
    <AppBar position="static" className="z-50" data-testid="app-header">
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
            ref={filterButtonRef}
            startIcon={<FilterListIcon />}
            color="inherit"
            onClick={() => setFilterMenuOpen(true)}
            data-testid="filter-menu-button"
          >
            筛选
          </Button>
          <Menu
            anchorEl={filterButtonRef.current}
            open={isFilterMenuOpen}
            onClose={() => setFilterMenuOpen(false)}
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
            inputRef={searchRef}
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
            inputProps={{ 'data-testid': 'global-search-input' }}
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

        <Tooltip title="切换深色/浅色模式">
          <IconButton color="inherit" onClick={toggleTheme} data-testid="theme-toggle">
            {themeMode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
          </IconButton>
        </Tooltip>

        <IconButton color="inherit" onClick={cycleView} data-testid="view-toggle">
          {VIEW_ICON[currentView]}
        </IconButton>

        <Avatar className="ml-2">
          <AccountCircle />
        </Avatar>
      </Toolbar>
    </AppBar>
  );
}
