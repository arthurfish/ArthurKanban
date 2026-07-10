import { Alert } from '@mui/material';
import { useStore } from '../store/useStore.ts';

export function OfflineBanner() {
  const isOffline = useStore((s) => s.isOffline);
  if (!isOffline) return null;
  return (
    <Alert severity="warning" className="rounded-none" data-testid="offline-banner">
      当前处于离线状态，仅可查看，不可修改。
    </Alert>
  );
}
