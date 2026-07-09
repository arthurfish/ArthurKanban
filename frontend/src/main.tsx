import ReactDOM from 'react-dom/client';
import { TasksProvider } from './context/TasksContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import App from './App.tsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <TasksProvider>
    <ToastProvider>
      <App />
    </ToastProvider>
  </TasksProvider>
);
