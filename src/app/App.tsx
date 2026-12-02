import React from 'react';
import { WorkspaceProvider } from './WorkspaceContext';
import { useWorkspace } from '../hooks/useWorkspace';
import { ErrorBoundary } from './ErrorBoundary';
import { PwaStatusController } from '../components/PwaStatusController';
import { ToastViewport } from '../components/ui/ToastViewport';
import { MusicHubView } from '../features/hub/MusicHubView';

const WorkspaceShell: React.FC = () => {
  const { toasts, dismissToast } = useWorkspace();

  return (
    <>
      <PwaStatusController />
      <MusicHubView />
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <WorkspaceShell />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
};
