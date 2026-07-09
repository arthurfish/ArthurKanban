import { Box, ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import { AppHeader } from './components/AppHeader.tsx';
import { KanbanView } from './components/KanbanView.tsx';
import { TaskTableView } from './components/TaskTableView.tsx';
import { TaskDetail } from './components/TaskDetail.tsx';
import { useStore } from './store/useStore.ts';

const theme = createTheme({
  palette: {
    mode: 'light',
  },
});

function App() {
  const { currentView, activeTaskId } = useStore();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50">
        <AppHeader />
        <Box className="flex-1 overflow-hidden">
          {currentView === 'kanban' ? <KanbanView /> : <TaskTableView />}
        </Box>
        {activeTaskId && <TaskDetail taskId={activeTaskId} />}
      </Box>
    </ThemeProvider>
  );
}

export default App;
