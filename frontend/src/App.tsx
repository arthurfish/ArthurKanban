import { useEffect, useMemo } from 'react';
import { Box, ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import { AppHeader } from './components/AppHeader.tsx';
import { KanbanView } from './components/KanbanView.tsx';
import { TaskTableView } from './components/TaskTableView.tsx';
import { StatisticsView } from './components/StatisticsView.tsx';
import { TaskDetail } from './components/TaskDetail.tsx';
import { OfflineBanner } from './components/OfflineBanner.tsx';
import { useStore } from './store/useStore.ts';
import { useTasksContext } from './context/TasksContext.tsx';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts.ts';

function App() {
  const { currentView, activeTaskId, themeMode, setOffline } = useStore();
  const { refetch } = useTasksContext();

  // Sync Tailwind `dark` class on <html> with themeMode
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [themeMode]);

  // Track online/offline status -> AppUIState.isOffline
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener('online', () => {
      setOffline(false);
      refetch();
    });
    window.addEventListener('offline', () => setOffline(true));
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, [setOffline, refetch]);

  // MUI theme follows themeMode
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: themeMode,
        },
      }),
    [themeMode]
  );

  useKeyboardShortcuts();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-900">
        <AppHeader />
        <OfflineBanner />
        <Box className="flex-1 overflow-hidden">
          {currentView === 'kanban' && <KanbanView />}
          {currentView === 'table' && <TaskTableView />}
          {currentView === 'statistics' && <StatisticsView />}
        </Box>
        {activeTaskId && <TaskDetail taskId={activeTaskId} />}
      </Box>
    </ThemeProvider>
  );
}

export default App;
