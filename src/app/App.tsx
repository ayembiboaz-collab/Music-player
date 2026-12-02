import React, { Suspense, lazy } from 'react';
import { MotionConfig } from 'framer-motion';
import { WorkspaceProvider } from './WorkspaceContext';
import { useWorkspace } from '../hooks/useWorkspace';
import { ErrorBoundary } from './ErrorBoundary';
import { AppNavigation } from '../components/AppNavigation';
import { DashboardView } from '../features/dashboard/DashboardView';
import { WebsiteWizardDialog } from '../features/websites/WebsiteWizardDialog';
import { CollectionsManagerDialog } from '../features/collections/CollectionsManagerDialog';
import { OnboardingModal } from '../features/onboarding/OnboardingModal';
import { IosInstallSheet } from '../features/onboarding/IosInstallSheet';
import { CommandPalette } from '../components/CommandPalette';
import { PwaStatusController } from '../components/PwaStatusController';
import { ToastViewport } from '../components/ui/ToastViewport';

const LazySettingsView = lazy(() =>
  import('../features/settings/SettingsView').then((m) => ({ default: m.SettingsView })),
);

const LazyWebsiteViewer = lazy(() =>
  import('../features/viewer/WebsiteViewer').then((m) => ({ default: m.WebsiteViewer })),
);

const LibrarySkeleton: React.FC = () => (
  <div className="space-y-6 pt-6 animate-pulse" aria-label="Loading workspace">
    <div className="h-9 w-56 rounded-2xl bg-slate-900/10 dark:bg-white/10" />
    <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="h-40 rounded-glass bg-slate-900/6 dark:bg-white/6" />
      ))}
    </div>
  </div>
);

const WorkspaceShell: React.FC = () => {
  const { isHydrating, activeNav, activeViewerSiteId, settings, toasts, dismissToast } =
    useWorkspace();

  const reducedMotionMode =
    settings.motionPreference === 'reduced'
      ? 'always'
      : settings.motionPreference === 'full'
        ? 'never'
        : 'user';

  return (
    <MotionConfig reducedMotion={reducedMotionMode}>
      <div className="min-h-dvh sd-ambient-canvas flex flex-col md:flex-row">
        <PwaStatusController />
        <AppNavigation />

        <main className="flex-1 min-w-0 px-safe sm:px-6 lg:px-8 py-4 max-w-7xl mx-auto w-full">
          {isHydrating ? (
            <LibrarySkeleton />
          ) : activeNav === 'settings' ? (
            <Suspense fallback={<LibrarySkeleton />}>
              <LazySettingsView />
            </Suspense>
          ) : (
            <DashboardView />
          )}
        </main>

        {activeViewerSiteId && (
          <Suspense fallback={null}>
            <LazyWebsiteViewer />
          </Suspense>
        )}

        <OnboardingModal />
        <IosInstallSheet />
        <WebsiteWizardDialog />
        <CollectionsManagerDialog />
        <CommandPalette />
        <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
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
