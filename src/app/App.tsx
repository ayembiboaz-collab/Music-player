import React, { useEffect, useRef, useState, useCallback, lazy, Suspense } from 'react';
import type {
  ActiveNavSection,
  ActivityEntry,
  AppSettings,
  Collection,
  LibraryViewMode,
  SortOrder,
  WebsiteCategory,
  WebsiteEntry,
} from '../types/models';
import {
  clearAllWorkspaceData,
  clearRecentHistory,
  generateSyntheticWebsites,
  getDefaultSettings,
  loadWorkspaceSnapshot,
  logWebsiteLaunch,
  removeCollection,
  removeWebsite,
  saveSettings,
  saveWebsiteOrder,
  upsertCollection,
  upsertWebsite,
} from '../storage/db';
import {
  detectDeviceCapabilities,
  type BeforeInstallPromptEvent,
  type DeviceCapabilities,
} from '../services/capabilities';
import { stripTrackingFromUrl } from '../utils/url';
import { createId } from '../utils/cn';
import { AppShell } from './AppShell';
import { DashboardView } from '../features/dashboard/DashboardView';
import { OnboardingModal } from '../features/onboarding/OnboardingModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ToastViewport } from '../components/ui/ToastViewport';
import { buildToast, type ToastMessage } from '../components/ui/toastUtils';

const SettingsView = lazy(() =>
  import('../features/settings/SettingsView').then((m) => ({ default: m.SettingsView })),
);
const InstallGuidePanel = lazy(() =>
  import('../features/onboarding/InstallGuidePanel').then((m) => ({
    default: m.InstallGuidePanel,
  })),
);
const WebsiteStudioDialog = lazy(() =>
  import('../features/websites/WebsiteStudioDialog').then((m) => ({
    default: m.WebsiteStudioDialog,
  })),
);
const CollectionDialog = lazy(() =>
  import('../features/collections/CollectionDialog').then((m) => ({
    default: m.CollectionDialog,
  })),
);
const WebsiteViewer = lazy(() =>
  import('../features/viewer/WebsiteViewer').then((m) => ({ default: m.WebsiteViewer })),
);

export const App: React.FC = () => {
  const [hydrated, setHydrated] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(() => getDefaultSettings());
  const [websites, setWebsites] = useState<WebsiteEntry[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);

  const [activeSection, setActiveSection] = useState<ActiveNavSection>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<WebsiteCategory | 'all'>('all');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | 'all'>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('manual');
  const [viewMode, setViewMode] = useState<LibraryViewMode>('large-grid');

  // Dialog & Viewer States
  const [studioOpen, setStudioOpen] = useState(false);
  const [editingWebsite, setEditingWebsite] = useState<WebsiteEntry | null>(null);
  const [collectionDialogOpen, setCollectionDialogOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<Collection | null>(null);
  const [pendingDeleteWebsite, setPendingDeleteWebsite] = useState<WebsiteEntry | null>(null);
  const [activeViewerEntryId, setActiveViewerEntryId] = useState<string | null>(null);

  // System & PWA States
  const [capabilities, setCapabilities] = useState<DeviceCapabilities>(() =>
    detectDeviceCapabilities(),
  );
  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true,
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const notify = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
      setToasts((prev) => [...prev, buildToast(title, description, variant)]);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const reloadWorkspace = useCallback(async () => {
    const snap = await loadWorkspaceSnapshot();
    setSettings(snap.settings);
    setCollections(snap.collections);
    setWebsites(snap.websites);
    setActivity(snap.activity);
    setSortOrder(snap.settings.defaultSortOrder);
    setViewMode(snap.settings.libraryViewMode);
    return snap;
  }, []);

  // Hydrate workspace from IndexedDB on startup + support ?launch=<id> deep links
  useEffect(() => {
    let mounted = true;
    void loadWorkspaceSnapshot().then((snap) => {
      if (!mounted) return;
      setSettings(snap.settings);
      setCollections(snap.collections);
      setWebsites(snap.websites);
      setActivity(snap.activity);
      setSortOrder(snap.settings.defaultSortOrder);
      setViewMode(snap.settings.libraryViewMode);
      setActiveSection(snap.settings.defaultStartupScreen);
      setHydrated(true);

      const params = new URLSearchParams(window.location.search);
      const launchId = params.get('launch');
      if (launchId) {
        const target = snap.websites.find((w) => w.id === launchId);
        if (target) {
          setActiveViewerEntryId(target.id);
        }
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Theme & Accent synchronization
  const resolvedDark =
    settings.themeMode === 'dark' ||
    (settings.themeMode === 'system' && systemPrefersDark);

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.setProperty('--sd-accent', settings.accentColor);
    root.dataset.motion = settings.motionPreference;
  }, [resolvedDark, settings.accentColor, settings.motionPreference]);

  // Listen to OS dark mode, online/offline, and PWA beforeinstallprompt
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const onThemeChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq?.addEventListener?.('change', onThemeChange);

    const refreshCaps = () => setCapabilities(detectDeviceCapabilities());
    window.addEventListener('online', refreshCaps);
    window.addEventListener('offline', refreshCaps);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    return () => {
      mq?.removeEventListener?.('change', onThemeChange);
      window.removeEventListener('online', refreshCaps);
      window.removeEventListener('offline', refreshCaps);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  // Global Keyboard Shortcuts (/ or Cmd+K for search, Alt+N for Add Website, Escape to exit viewer)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveViewerEntryId(null);
        setActiveSection('dashboard');
        window.setTimeout(() => searchInputRef.current?.focus(), 20);
        return;
      }

      if (!inEditable && e.key === '/') {
        e.preventDefault();
        setActiveViewerEntryId(null);
        setActiveSection('dashboard');
        window.setTimeout(() => searchInputRef.current?.focus(), 20);
        return;
      }

      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setEditingWebsite(null);
        setStudioOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleUpdateSettings = async (partial: Partial<AppSettings>) => {
    const next = await saveSettings({ ...settings, ...partial });
    setSettings(next);
    if (partial.libraryViewMode) {
      setViewMode(partial.libraryViewMode);
    }
    if (partial.defaultSortOrder) {
      setSortOrder(partial.defaultSortOrder);
    }
  };

  const handleCompleteOnboarding = async (
    workspaceName: string,
    starterWebsites: WebsiteEntry[],
  ) => {
    const nextSettings = await saveSettings({
      ...settings,
      workspaceName,
      onboardingCompleted: true,
    });
    setSettings(nextSettings);

    if (starterWebsites.length > 0) {
      for (const site of starterWebsites) {
        await upsertWebsite(site);
      }
      const snap = await loadWorkspaceSnapshot();
      setWebsites(snap.websites);
      notify(
        'Workspace Ready',
        `Added ${starterWebsites.length} starter websites to ${workspaceName}.`,
      );
    } else {
      notify('Workspace Ready', `Welcome to ${workspaceName}. Add any URL whenever you're ready.`);
    }
  };

  const handleSaveWebsite = async (entry: WebsiteEntry, isEdit: boolean) => {
    const saved = await upsertWebsite(entry);
    setWebsites((prev) => {
      if (isEdit) {
        return prev.map((w) => (w.id === saved.id ? saved : w));
      }
      return [...prev, saved];
    });
    notify(
      isEdit ? 'Website Updated' : 'Website Saved',
      isEdit ? `Updated ${saved.name}.` : `${saved.name} is now in your SiteDeck library.`,
    );
  };

  const handleToggleFavorite = async (entry: WebsiteEntry) => {
    const updated: WebsiteEntry = {
      ...entry,
      isFavorite: !entry.isFavorite,
      updatedAt: new Date().toISOString(),
    };
    await upsertWebsite(updated);
    setWebsites((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
    notify(
      updated.isFavorite ? 'Added to Favorites' : 'Removed from Favorites',
      updated.name,
      'info',
    );
  };

  const handleDuplicateWebsite = async (entry: WebsiteEntry) => {
    const now = new Date().toISOString();
    const copy: WebsiteEntry = {
      ...entry,
      id: createId('site'),
      name: `${entry.name} Copy`,
      sortIndex: websites.length,
      openCount: 0,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: null,
    };
    const saved = await upsertWebsite(copy);
    setWebsites((prev) => [...prev, saved]);
    notify(
      'Entry Duplicated',
      `Created "${saved.name}". Customize its launch URL, icon, or notes independently.`,
    );
  };

  const executeDeleteWebsite = async (entry: WebsiteEntry) => {
    await removeWebsite(entry.id);
    setWebsites((prev) => prev.filter((w) => w.id !== entry.id));
    if (activeViewerEntryId === entry.id) {
      setActiveViewerEntryId(null);
    }
    notify('Website Deleted', `Removed ${entry.name} from your library.`, 'info');
  };

  const handleRequestDeleteWebsite = (entry: WebsiteEntry) => {
    if (settings.confirmBeforeDelete) {
      setPendingDeleteWebsite(entry);
    } else {
      void executeDeleteWebsite(entry);
    }
  };

  const handleReorderWebsites = async (reordered: WebsiteEntry[]) => {
    const indexed = reordered.map((w, idx) => ({ ...w, sortIndex: idx }));
    setWebsites(indexed);
    await saveWebsiteOrder(indexed);
  };

  const openExternalUrl = async (
    entry: WebsiteEntry,
    target: 'new-tab' | 'same-tab',
    overrideUrl?: string,
  ) => {
    const rawTarget = overrideUrl || entry.launchUrl || entry.url;
    const finalUrl =
      entry.stripTrackingParams || settings.stripTrackingParametersGlobal
        ? stripTrackingFromUrl(rawTarget)
        : rawTarget;

    const { updatedEntry, activityItem } = await logWebsiteLaunch(
      entry,
      target,
      settings.recordRecentActivity,
    );
    setWebsites((prev) => prev.map((w) => (w.id === updatedEntry.id ? updatedEntry : w)));
    if (activityItem) {
      setActivity((prev) => [activityItem, ...prev].slice(0, 100));
    }

    if (target === 'same-tab') {
      window.location.assign(finalUrl);
      return;
    }

    const features = settings.enforceNoReferrerExternal ? 'noopener,noreferrer' : 'noopener';
    const opened = window.open(finalUrl, '_blank', features);
    if (!opened) {
      notify(
        'Pop-up Blocked by Browser',
        'Allow pop-ups for SiteDeck or use Open in Current Window.',
        'error',
      );
    }
  };

  const handleLaunchWebsite = async (entry: WebsiteEntry) => {
    if (entry.openMode === 'new-tab') {
      await openExternalUrl(entry, 'new-tab');
      return;
    }
    if (entry.openMode === 'same-tab') {
      await openExternalUrl(entry, 'same-tab');
      return;
    }

    // 'smart' or 'embedded' -> Open inside SiteDeck's Dedicated Website Viewer
    const { updatedEntry, activityItem } = await logWebsiteLaunch(
      entry,
      'embedded',
      settings.recordRecentActivity,
    );
    setWebsites((prev) => prev.map((w) => (w.id === updatedEntry.id ? updatedEntry : w)));
    if (activityItem) {
      setActivity((prev) => [activityItem, ...prev].slice(0, 100));
    }
    setActiveViewerEntryId(updatedEntry.id);
  };

  const handleOpenInViewerExplicit = async (entry: WebsiteEntry) => {
    const { updatedEntry, activityItem } = await logWebsiteLaunch(
      entry,
      'embedded',
      settings.recordRecentActivity,
    );
    setWebsites((prev) => prev.map((w) => (w.id === updatedEntry.id ? updatedEntry : w)));
    if (activityItem) {
      setActivity((prev) => [activityItem, ...prev].slice(0, 100));
    }
    setActiveViewerEntryId(updatedEntry.id);
  };

  const handleSaveCollection = async (col: Collection) => {
    const saved = await upsertCollection(col);
    setCollections((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved];
    });
    notify('Collection Saved', `Saved "${saved.name}".`);
  };

  const handleDeleteCollection = async (collectionId: string) => {
    await removeCollection(collectionId);
    const snap = await loadWorkspaceSnapshot();
    setCollections(snap.collections);
    setWebsites(snap.websites);
    if (selectedCollectionId === collectionId) {
      setSelectedCollectionId('all');
    }
    notify('Collection Removed', 'Websites in that collection were kept in your library.', 'info');
  };

  const handleTriggerNativeInstall = async () => {
    if (!deferredInstallPrompt) return;
    await deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredInstallPrompt(null);
      notify('SiteDeck Installed', 'Launch SiteDeck anytime from your device.');
    }
  };

  const handleGenerateScaleEntries = async (count: number) => {
    const batch = generateSyntheticWebsites(count, websites.length);
    for (const item of batch) {
      await upsertWebsite(item);
    }
    const snap = await loadWorkspaceSnapshot();
    setWebsites(snap.websites);
    notify(
      'Scale Benchmark Ready',
      `Added ${count} test websites (${snap.websites.length} total in IndexedDB).`,
    );
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <div className="liquid-glass flex items-center gap-3 rounded-2xl px-5 py-3.5 text-sm font-medium">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--sd-accent)] border-t-transparent" />
          <span>Loading your SiteDeck workspace…</span>
        </div>
      </div>
    );
  }

  const activeViewerEntry = activeViewerEntryId
    ? websites.find((w) => w.id === activeViewerEntryId) ?? null
    : null;

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          if (sec !== 'collections' && sec !== 'dashboard') {
            setSelectedCollectionId('all');
          }
        }}
        settings={settings}
        collections={collections}
        selectedCollectionId={selectedCollectionId}
        onSelectCollectionFromSidebar={(colId) => {
          setActiveSection('dashboard');
          setSelectedCollectionId(colId);
        }}
        capabilities={capabilities}
        resolvedDark={resolvedDark}
        onToggleQuickTheme={() =>
          void handleUpdateSettings({ themeMode: resolvedDark ? 'light' : 'dark' })
        }
        onOpenAddWebsite={() => {
          setEditingWebsite(null);
          setStudioOpen(true);
        }}
        onOpenNewCollection={() => {
          setEditingCollection(null);
          setCollectionDialogOpen(true);
        }}
      >
        <Suspense
          fallback={
            <div className="liquid-glass mx-auto max-w-md rounded-2xl p-6 text-center text-xs font-medium text-[var(--sd-text-secondary)]">
              Loading module…
            </div>
          }
        >
        {activeSection === 'settings' ? (
          <SettingsView
            settings={settings}
            websites={websites}
            collections={collections}
            activity={activity}
            capabilities={capabilities}
            onUpdateSettings={handleUpdateSettings}
            onResetSettings={async () => {
              const defaults = {
                ...getDefaultSettings(),
                onboardingCompleted: true,
                workspaceName: settings.workspaceName,
              };
              const saved = await saveSettings(defaults);
              setSettings(saved);
              setSortOrder(saved.defaultSortOrder);
              setViewMode(saved.libraryViewMode);
              notify('Settings Reset', 'Restored default preferences.');
            }}
            onClearHistory={async () => {
              await clearRecentHistory();
              await reloadWorkspace();
              notify('History Cleared', 'Cleared recent launch timestamps.');
            }}
            onClearAllData={async () => {
              await clearAllWorkspaceData();
              await reloadWorkspace();
              notify('Workspace Cleared', 'Removed all saved websites and reset collections.');
            }}
            onReloadWorkspace={async () => {
              await reloadWorkspace();
            }}
            onGenerateDemoScaleLibrary={handleGenerateScaleEntries}
            onNotify={notify}
          />
        ) : activeSection === 'install' ? (
          <InstallGuidePanel
            capabilities={capabilities}
            deferredInstallPrompt={deferredInstallPrompt}
            onTriggerNativeInstall={handleTriggerNativeInstall}
          />
        ) : (
          <DashboardView
            activeSection={activeSection}
            websites={websites}
            collections={collections}
            settings={settings}
            capabilities={capabilities}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onSelectedCategoryChange={setSelectedCategory}
            selectedCollectionId={selectedCollectionId}
            onSelectedCollectionChange={setSelectedCollectionId}
            sortOrder={sortOrder}
            onSortOrderChange={(nextOrder) => {
              setSortOrder(nextOrder);
              void handleUpdateSettings({ defaultSortOrder: nextOrder });
            }}
            viewMode={viewMode}
            onViewModeChange={(nextMode) => {
              setViewMode(nextMode);
              void handleUpdateSettings({ libraryViewMode: nextMode });
            }}
            searchInputRef={searchInputRef}
            onOpenAddWebsite={() => {
              setEditingWebsite(null);
              setStudioOpen(true);
            }}
            onOpenCreateCollection={() => {
              setEditingCollection(null);
              setCollectionDialogOpen(true);
            }}
            onEditCollection={(col) => {
              setEditingCollection(col);
              setCollectionDialogOpen(true);
            }}
            onOpenInstallGuide={() => setActiveSection('install')}
            onDismissInstallBanner={() => void handleUpdateSettings({ showInstallBanner: false })}
            onLaunch={(entry) => void handleLaunchWebsite(entry)}
            onLaunchNewTab={(entry) => void openExternalUrl(entry, 'new-tab')}
            onOpenInViewer={(entry) => void handleOpenInViewerExplicit(entry)}
            onToggleFavorite={(entry) => void handleToggleFavorite(entry)}
            onEditWebsite={(entry) => {
              setEditingWebsite(entry);
              setStudioOpen(true);
            }}
            onDuplicateWebsite={(entry) => void handleDuplicateWebsite(entry)}
            onDeleteWebsite={handleRequestDeleteWebsite}
            onReorderWebsites={handleReorderWebsites}
          />
        )}
        </Suspense>
      </AppShell>

      <Suspense fallback={null}>
        {/* Dedicated Website Viewer Overlay */}
        {activeViewerEntry && (
          <WebsiteViewer
            entry={activeViewerEntry}
            settings={settings}
            capabilities={capabilities}
            onCloseToLibrary={() => {
              setActiveViewerEntryId(null);
              if (window.location.search.includes('launch=')) {
                const clean = new URL(window.location.href);
                clean.searchParams.delete('launch');
                window.history.replaceState({}, '', clean.toString());
              }
            }}
            onEditEntry={(entry) => {
              setEditingWebsite(entry);
              setStudioOpen(true);
            }}
            onUpdateEntry={async (updated) => {
              const saved = await upsertWebsite(updated);
              setWebsites((prev) => prev.map((w) => (w.id === saved.id ? saved : w)));
            }}
            onOpenExternal={(entry, target, customUrl) =>
              void openExternalUrl(entry, target, customUrl)
            }
            onNotify={notify}
          />
        )}

        {/* Multi-Step Add / Edit Website Studio */}
        {studioOpen && (
          <WebsiteStudioDialog
            open={studioOpen}
            onOpenChange={(open) => {
              setStudioOpen(open);
              if (!open) setEditingWebsite(null);
            }}
            editingEntry={editingWebsite}
            collections={collections}
            existingWebsites={websites}
            settings={settings}
            defaultCollectionId={selectedCollectionId}
            onSave={handleSaveWebsite}
          />
        )}

        {/* Collection Create / Edit Dialog */}
        {collectionDialogOpen && (
          <CollectionDialog
            open={collectionDialogOpen}
            onOpenChange={(open) => {
              setCollectionDialogOpen(open);
              if (!open) setEditingCollection(null);
            }}
            editingCollection={editingCollection}
            existingCount={collections.length}
            onSave={handleSaveCollection}
            onDelete={handleDeleteCollection}
          />
        )}
      </Suspense>

      {/* Delete Website Confirmation */}
      <ConfirmDialog
        open={Boolean(pendingDeleteWebsite)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteWebsite(null);
        }}
        title={`Delete ${pendingDeleteWebsite?.name ?? 'Website'}?`}
        description={`This removes "${pendingDeleteWebsite?.name ?? ''}" and its local notes from your SiteDeck library.`}
        confirmLabel="Delete Website"
        onConfirm={() => {
          if (pendingDeleteWebsite) {
            void executeDeleteWebsite(pendingDeleteWebsite);
          }
        }}
      />

      {/* First-Run Onboarding */}
      <OnboardingModal
        open={!settings.onboardingCompleted}
        settings={settings}
        onComplete={handleCompleteOnboarding}
      />

      {/* Toast Notification Stack */}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};
