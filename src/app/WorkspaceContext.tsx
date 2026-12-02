import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { WorkspaceContext, type WorkspaceContextValue } from './workspaceContextObject';
import type {
  ActiveNavSection,
  ActivityRecord,
  AppSettings,
  Collection,
  OpenMode,
  SiteDeckBackupPayload,
  ToastMessage,
  WebsiteEntry,
} from '../types/domain';
import {
  applyBackupImportToDB,
  buildBackupPayload,
  clearActivityHistoryInDB,
  clearAllWorkspaceDataInDB,
  DEFAULT_APP_SETTINGS,
  deleteCollectionFromDB,
  deleteManyWebsitesFromDB,
  deleteWebsiteFromDB,
  loadAllWorkspaceData,
  loadQuickLocalSnapshot,
  putCollectionToDB,
  putManyCollectionsToDB,
  putManyWebsitesToDB,
  putWebsiteToDB,
  recordActivityInDB,
  saveQuickLocalSnapshot,
  saveSettingsToDB,
} from '../storage/db';
import {
  acquireScreenWakeLock,
  launchExternalWebsite,
  playSleepTimerChime,
  releaseScreenWakeLock,
} from '../utils/pwa';
import {
  createDefaultCollections,
  createStarterEntryFromPreset,
  generateScaleBenchmarkEntries,
  isUntouchedRetiredStarter,
  OPTIONAL_STARTER_EXAMPLES,
  type StarterPreset,
} from '../utils/seedGenerator';
import { discoverWebsiteMetadata } from '../utils/metadata';
import { parseAndValidateBackupJson } from '../utils/validation';

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isHydrating, setIsHydrating] = useState(true);
  const [websites, setWebsites] = useState<WebsiteEntry[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [activity, setActivity] = useState<ActivityRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [hasLocalSnapshot, setHasLocalSnapshot] = useState(false);

  const [activeNav, setActiveNav] = useState<ActiveNavSection>('dashboard');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [activeViewerSiteId, setActiveViewerSiteId] = useState<string | null>(null);
  const [secondaryViewerSiteId, setSecondaryViewerSiteId] = useState<string | null>(null);

  const [isAddWizardOpen, setIsAddWizardOpen] = useState(false);
  const [wizardPrefillUrl, setWizardPrefillUrl] = useState('');
  const [editingWebsite, setEditingWebsite] = useState<WebsiteEntry | null>(null);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isInstallGuideOpen, setIsInstallGuideOpen] = useState(false);
  const [isCollectionsDialogOpen, setIsCollectionsDialogOpen] = useState(false);

  const [sleepTimerEndsAt, setSleepTimerEndsAt] = useState<number | null>(null);
  const [sleepTimerRemainingSec, setSleepTimerRemainingSec] = useState<number | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Hydrate from IndexedDB on startup
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await loadAllWorkspaceData();

        // Earlier versions pre-filled the library with general-purpose starter
        // apps (Wikipedia, ChatGPT, MDN, Gmail, Reddit, ...). This workspace is
        // music-only, so drop any of those that are still exactly as shipped.
        const retired = data.websites.filter(isUntouchedRetiredStarter);
        let websites = data.websites;
        let collections = data.collections;

        if (retired.length > 0) {
          const retiredIds = new Set(retired.map((w) => w.id));
          await deleteManyWebsitesFromDB([...retiredIds]);
          websites = websites.filter((w) => !retiredIds.has(w.id));

          // The "Deep Work" default collection only ever held those apps.
          const deepWork = collections.find((c) => c.id === 'col-focus');
          if (deepWork && !websites.some((w) => w.collectionIds.includes(deepWork.id))) {
            await deleteCollectionFromDB(deepWork.id);
            collections = collections.filter((c) => c.id !== deepWork.id);
          }
        }

        // First run: put the music services on screen. The flag makes this happen
        // once, so a service the user later removes stays removed.
        let settings = data.settings;
        if (!settings.starterServicesSeeded) {
          const existingUrls = new Set(websites.map((w) => w.url));
          const missing = OPTIONAL_STARTER_EXAMPLES.filter((preset) => {
            const meta = discoverWebsiteMetadata(preset.url, false);
            return meta !== null && !existingUrls.has(meta.normalizedUrl);
          }).map((preset, idx) =>
            createStarterEntryFromPreset(
              preset,
              websites.length + idx,
              data.settings.probeOriginFavicons,
            ),
          );

          if (missing.length > 0) {
            await putManyWebsitesToDB(missing);
            websites = [...websites, ...missing];
          }

          settings = { ...settings, starterServicesSeeded: true, onboardingCompleted: true };
          await saveSettingsToDB(settings);
        }

        if (!mounted) return;
        setWebsites(websites);
        setCollections(collections);
        setActivity(data.activity);
        setSettings(settings);
        setHasLocalSnapshot(data.hasLocalSnapshot);

        if (retired.length > 0) {
          pushToast({
            title: 'Music-only library',
            description: `Removed ${retired.map((w) => w.name).join(', ')}.`,
            variant: 'default',
          });
        }
      } catch {
        if (!mounted) return;
        pushToast({
          title: 'Running in Temporary Memory Mode',
          description: 'IndexedDB storage was restricted by browser settings.',
          variant: 'warning',
        });
      } finally {
        if (mounted) setIsHydrating(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [pushToast]);

  // Synchronize Theme, Accent Palette, and Reduce Transparency with document root
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.accent = settings.accentColor;

    if (settings.reduceTransparency) {
      root.classList.add('sd-solid-surfaces');
    } else {
      root.classList.remove('sd-solid-surfaces');
    }

    const applyTheme = () => {
      const systemDark =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark =
        settings.theme === 'dark' || (settings.theme === 'system' && systemDark);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();

    if (settings.theme === 'system' && typeof window.matchMedia === 'function') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => applyTheme();
      mql.addEventListener?.('change', handler);
      return () => mql.removeEventListener?.('change', handler);
    }
    return undefined;
  }, [settings.theme, settings.accentColor, settings.reduceTransparency]);

  // Global Screen Wake Lock management (either global setting or active viewer site preference)
  useEffect(() => {
    const activeSite = websites.find((w) => w.id === activeViewerSiteId);
    const shouldKeepAwake = settings.globalKeepAwake || Boolean(activeSite?.keepAwake);
    if (shouldKeepAwake) {
      void acquireScreenWakeLock();
    } else {
      void releaseScreenWakeLock();
    }
    return () => {
      void releaseScreenWakeLock();
    };
  }, [settings.globalKeepAwake, activeViewerSiteId, websites]);

  // Global keyboard shortcuts (Cmd/Ctrl+K Command Palette, Cmd/Ctrl+Shift+A Add Website)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setWizardPrefillUrl('');
        setIsAddWizardOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Sleep Timer countdown loop
  useEffect(() => {
    if (!sleepTimerEndsAt) {
      return;
    }

    const timer = window.setInterval(() => {
      const diff = Math.max(0, Math.ceil((sleepTimerEndsAt - Date.now()) / 1000));
      setSleepTimerRemainingSec(diff);
      if (diff <= 0) {
        setSleepTimerEndsAt(null);
        setSleepTimerRemainingSec(null);
        playSleepTimerChime();
        setActiveViewerSiteId(null);
        setSecondaryViewerSiteId(null);
        pushToast({
          title: 'Sleep Timer Completed',
          description: 'Active workspace viewer closed as scheduled.',
          variant: 'default',
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [sleepTimerEndsAt, pushToast]);

  const startSleepTimer = useCallback(
    (minutes: number) => {
      const clamped = Math.max(1, Math.min(720, minutes));
      setSleepTimerEndsAt(Date.now() + clamped * 60_000);
      setSleepTimerRemainingSec(clamped * 60);
      pushToast({
        title: `Sleep Timer Set (${clamped} min)`,
        description: 'Embedded workspace views will close automatically when time expires.',
        variant: 'success',
      });
    },
    [pushToast],
  );

  const cancelSleepTimer = useCallback(() => {
    setSleepTimerEndsAt(null);
    setSleepTimerRemainingSec(null);
    pushToast({ title: 'Sleep Timer Cancelled', variant: 'default' });
  }, [pushToast]);

  const openAddWizard = useCallback((prefillUrl = '') => {
    setWizardPrefillUrl(prefillUrl);
    setIsAddWizardOpen(true);
  }, []);

  const closeAddWizard = useCallback(() => {
    setIsAddWizardOpen(false);
    setWizardPrefillUrl('');
  }, []);

  const closeViewer = useCallback(() => {
    setActiveViewerSiteId(null);
    setSecondaryViewerSiteId(null);
  }, []);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettingsToDB(next);
      return next;
    });
  }, []);

  const completeOnboarding = useCallback(
    async (selectedPresets: StarterPreset[], workspaceNameOverride?: string) => {
      const defaultCols = collections.length === 0 ? createDefaultCollections() : [];
      if (defaultCols.length > 0) {
        await putManyCollectionsToDB(defaultCols);
        setCollections(defaultCols);
      }

      if (selectedPresets.length > 0) {
        const createdEntries = selectedPresets.map((preset, idx) => {
          const entry = createStarterEntryFromPreset(
            preset,
            websites.length + idx,
            settings.probeOriginFavicons,
          );
          if (preset.category === 'Media & Music' && defaultCols[0]) {
            entry.collectionIds = [defaultCols[0].id];
          } else if (defaultCols[1]) {
            entry.collectionIds = [defaultCols[1].id];
          }
          return entry;
        });
        await putManyWebsitesToDB(createdEntries);
        setWebsites((prev) => [...prev, ...createdEntries]);
      }

      setSettings((prev) => {
        const nextSettings: AppSettings = {
          ...prev,
          ...(workspaceNameOverride ? { workspaceName: workspaceNameOverride } : {}),
          onboardingCompleted: true,
        };
        void saveSettingsToDB(nextSettings);
        return nextSettings;
      });

      pushToast({
        title: 'Welcome to SiteDeck',
        description:
          selectedPresets.length > 0
            ? `Added ${selectedPresets.length} music ${selectedPresets.length === 1 ? 'app' : 'apps'} to your library.`
            : 'Your clean local-first workspace is ready.',
        variant: 'success',
      });
    },
    [collections.length, websites.length, settings.probeOriginFavicons, pushToast],
  );

  const saveNewWebsite = useCallback(
    async (
      input: Omit<
        WebsiteEntry,
        'id' | 'createdAt' | 'updatedAt' | 'sortOrder' | 'lastOpenedAt' | 'openCount'
      >,
    ): Promise<WebsiteEntry> => {
      const now = new Date().toISOString();
      const entry: WebsiteEntry = {
        ...input,
        id: crypto.randomUUID(),
        sortOrder: websites.length,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: null,
        openCount: 0,
      };
      await putWebsiteToDB(entry);
      setWebsites((prev) => [...prev, entry]);
      pushToast({
        title: `Added "${entry.name}"`,
        description: `${entry.domain} is ready in your library.`,
        variant: 'success',
      });
      return entry;
    },
    [websites.length, pushToast],
  );

  const updateWebsite = useCallback(
    async (id: string, updates: Partial<WebsiteEntry>) => {
      const existing = websites.find((w) => w.id === id);
      if (!existing) return;
      const updated: WebsiteEntry = {
        ...existing,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      await putWebsiteToDB(updated);
      setWebsites((prev) => prev.map((w) => (w.id === id ? updated : w)));
    },
    [websites],
  );

  const deleteWebsite = useCallback(
    async (id: string) => {
      const target = websites.find((w) => w.id === id);
      await deleteWebsiteFromDB(id);
      setWebsites((prev) => prev.filter((w) => w.id !== id));
      if (activeViewerSiteId === id) setActiveViewerSiteId(null);
      if (secondaryViewerSiteId === id) setSecondaryViewerSiteId(null);
      if (target) {
        pushToast({
          title: `Removed "${target.name}"`,
          description: 'Deleted from your local library.',
        });
      }
    },
    [websites, activeViewerSiteId, secondaryViewerSiteId, pushToast],
  );

  const duplicateWebsite = useCallback(
    async (id: string): Promise<WebsiteEntry | null> => {
      const source = websites.find((w) => w.id === id);
      if (!source) return null;
      const now = new Date().toISOString();
      const copy: WebsiteEntry = {
        ...source,
        id: crypto.randomUUID(),
        name: `${source.name} (Copy)`,
        sortOrder: websites.length,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: null,
        openCount: 0,
      };
      await putWebsiteToDB(copy);
      setWebsites((prev) => [...prev, copy]);
      pushToast({
        title: `Duplicated "${source.name}"`,
        description: 'Customize its name, icon, or launch URL for another profile.',
        variant: 'success',
      });
      return copy;
    },
    [websites, pushToast],
  );

  const toggleFavorite = useCallback(
    async (id: string) => {
      const site = websites.find((w) => w.id === id);
      if (!site) return;
      const nextFav = !site.isFavorite;
      await updateWebsite(id, { isFavorite: nextFav });
      pushToast({
        title: nextFav ? `Pinned "${site.name}" to Favorites` : `Removed "${site.name}" from Favorites`,
      });
    },
    [websites, updateWebsite, pushToast],
  );

  const reorderWebsites = useCallback(
    async (orderedIds: string[]) => {
      const indexMap = new Map(orderedIds.map((id, idx) => [id, idx]));
      const nextList = websites.map((site) => {
        const mapped = indexMap.get(site.id);
        return mapped !== undefined ? { ...site, sortOrder: mapped } : site;
      });
      nextList.sort((a, b) => a.sortOrder - b.sortOrder);
      setWebsites(nextList);
      await putManyWebsitesToDB(nextList);
    },
    [websites],
  );

  const launchWebsite = useCallback(
    async (site: WebsiteEntry, modeOverride?: OpenMode) => {
      const mode: OpenMode = modeOverride ?? site.openMode ?? settings.defaultOpenMode;
      const now = new Date().toISOString();
      const targetUrl = site.launchUrl || site.url;

      const updated: WebsiteEntry = {
        ...site,
        lastOpenedAt: now,
        openCount: (site.openCount || 0) + 1,
        updatedAt: now,
      };
      await putWebsiteToDB(updated);
      setWebsites((prev) => prev.map((w) => (w.id === site.id ? updated : w)));

      if (settings.recordLaunchHistory) {
        const record: ActivityRecord = {
          id: crypto.randomUUID(),
          websiteId: site.id,
          websiteName: site.name,
          domain: site.domain,
          url: targetUrl,
          modeUsed: mode,
          timestamp: now,
        };
        const nextActivity = await recordActivityInDB(record);
        setActivity(nextActivity);
      }

      if (mode === 'embedded') {
        setActiveViewerSiteId(site.id);
        return;
      }

      launchExternalWebsite(targetUrl, mode, {
        stripReferrer: site.stripReferrer ?? settings.stripReferrerByDefault,
        popupWidth: settings.popupWidth,
        popupHeight: settings.popupHeight,
        targetId: site.id,
      });

      if (mode === 'popup') {
        pushToast({
          title: `Opened "${site.name}" Window`,
          description: 'Launched in a standalone browser app window.',
        });
      }
    },
    [settings, pushToast],
  );

  const createCollection = useCallback(
    async (data: { name: string; description: string; icon: string; color: string }) => {
      const now = new Date().toISOString();
      const col: Collection = {
        id: crypto.randomUUID(),
        name: data.name.trim(),
        description: data.description.trim(),
        icon: data.icon || 'Folder',
        color: data.color || '#0EA5E9',
        sortOrder: collections.length,
        createdAt: now,
        updatedAt: now,
      };
      await putCollectionToDB(col);
      setCollections((prev) => [...prev, col]);
      pushToast({ title: `Created Collection "${col.name}"`, variant: 'success' });
      return col;
    },
    [collections.length, pushToast],
  );

  const updateCollection = useCallback(
    async (id: string, updates: Partial<Collection>) => {
      const existing = collections.find((c) => c.id === id);
      if (!existing) return;
      const updated: Collection = {
        ...existing,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      await putCollectionToDB(updated);
      setCollections((prev) => prev.map((c) => (c.id === id ? updated : c)));
    },
    [collections],
  );

  const deleteCollection = useCallback(
    async (id: string) => {
      const target = collections.find((c) => c.id === id);
      await deleteCollectionFromDB(id);
      setCollections((prev) => prev.filter((c) => c.id !== id));
      setWebsites((prev) =>
        prev.map((site) =>
          site.collectionIds.includes(id)
            ? { ...site, collectionIds: site.collectionIds.filter((cid) => cid !== id) }
            : site,
        ),
      );
      if (selectedCollectionId === id) {
        setSelectedCollectionId(null);
      }
      if (target) {
        pushToast({ title: `Deleted Collection "${target.name}"` });
      }
    },
    [collections, selectedCollectionId, pushToast],
  );

  const toggleWebsiteCollection = useCallback(
    async (websiteId: string, collectionId: string) => {
      const site = websites.find((w) => w.id === websiteId);
      if (!site) return;
      const hasCol = site.collectionIds.includes(collectionId);
      const nextCols = hasCol
        ? site.collectionIds.filter((id) => id !== collectionId)
        : [...site.collectionIds, collectionId];
      await updateWebsite(websiteId, { collectionIds: nextCols });
    },
    [websites, updateWebsite],
  );

  const exportConfigurationJson = useCallback((): string => {
    const payload: SiteDeckBackupPayload = buildBackupPayload(websites, collections, settings);
    return JSON.stringify(payload, null, 2);
  }, [websites, collections, settings]);

  const importConfigurationJson = useCallback(
    async (rawJson: string, mode: 'merge' | 'replace') => {
      const parsed = parseAndValidateBackupJson(rawJson);
      if (!parsed.success) {
        return { ok: false, error: parsed.error };
      }

      const summary = await applyBackupImportToDB(parsed.data, mode, settings);
      const reloaded = await loadAllWorkspaceData();
      setWebsites(reloaded.websites);
      setCollections(reloaded.collections);
      setSettings(reloaded.settings);

      pushToast({
        title: 'Configuration Imported',
        description: `Added ${summary.addedWebsites} websites and ${summary.addedCollections} collections${
          summary.skippedDuplicateWebsites > 0
            ? ` (${summary.skippedDuplicateWebsites} duplicates skipped)`
            : ''
        }.`,
        variant: 'success',
      });

      return { ok: true, summary };
    },
    [settings, pushToast],
  );

  const createQuickSnapshot = useCallback(async () => {
    const payload = buildBackupPayload(websites, collections, settings);
    await saveQuickLocalSnapshot(payload);
    setHasLocalSnapshot(true);
    pushToast({
      title: 'Local Backup Snapshot Saved',
      description: `Captured ${websites.length} websites and ${collections.length} collections.`,
      variant: 'success',
    });
  }, [websites, collections, settings, pushToast]);

  const restoreQuickSnapshot = useCallback(async (): Promise<boolean> => {
    const snap = await loadQuickLocalSnapshot();
    if (!snap) return false;
    await applyBackupImportToDB(snap, 'replace', settings);
    const reloaded = await loadAllWorkspaceData();
    setWebsites(reloaded.websites);
    setCollections(reloaded.collections);
    setSettings(reloaded.settings);
    pushToast({
      title: 'Restored Local Snapshot',
      description: `Restored ${reloaded.websites.length} saved websites.`,
      variant: 'success',
    });
    return true;
  }, [settings, pushToast]);

  const clearActivityHistory = useCallback(async () => {
    await clearActivityHistoryInDB();
    setActivity([]);
    pushToast({ title: 'Cleared Launch Activity History', variant: 'success' });
  }, [pushToast]);

  const clearAllLocalData = useCallback(async () => {
    await clearAllWorkspaceDataInDB();
    setWebsites([]);
    setCollections([]);
    setActivity([]);
    setHasLocalSnapshot(false);
    const resetState: AppSettings = { ...DEFAULT_APP_SETTINGS, onboardingCompleted: true };
    setSettings(resetState);
    await saveSettingsToDB(resetState);
    setActiveViewerSiteId(null);
    setSecondaryViewerSiteId(null);
    setSelectedCollectionId(null);
    pushToast({
      title: 'Cleared All Local Data',
      description: 'All saved websites, collections, and history have been removed.',
      variant: 'default',
    });
  }, [pushToast]);

  const resetSettingsToDefaults = useCallback(async () => {
    const resetState: AppSettings = {
      ...DEFAULT_APP_SETTINGS,
      onboardingCompleted: true,
    };
    setSettings(resetState);
    await saveSettingsToDB(resetState);
    pushToast({
      title: 'Settings Reset to Defaults',
      description: 'Your saved websites and collections were kept intact.',
      variant: 'success',
    });
  }, [pushToast]);

  const seedBenchmarkLibrary = useCallback(
    async (count = 100) => {
      const generated = generateScaleBenchmarkEntries(count, websites.length);
      await putManyWebsitesToDB(generated);
      setWebsites((prev) => [...prev, ...generated]);
      pushToast({
        title: `Generated ${count} Benchmark Websites`,
        description: 'Use search, views, and sorting to verify large-library speed.',
        variant: 'success',
      });
    },
    [websites.length, pushToast],
  );

  const removeBenchmarkLibrary = useCallback(async () => {
    const sampleIds = websites.filter((w) => w.isBenchmarkSample).map((w) => w.id);
    if (sampleIds.length === 0) return;
    await deleteManyWebsitesFromDB(sampleIds);
    const idSet = new Set(sampleIds);
    setWebsites((prev) => prev.filter((w) => !idSet.has(w.id)));
    pushToast({
      title: `Removed ${sampleIds.length} Benchmark Entries`,
      variant: 'default',
    });
  }, [websites, pushToast]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      isHydrating,
      websites,
      collections,
      activity,
      settings,
      hasLocalSnapshot,
      activeNav,
      setActiveNav,
      selectedCollectionId,
      setSelectedCollectionId,
      searchQuery,
      setSearchQuery,
      activeViewerSiteId,
      secondaryViewerSiteId,
      setSecondaryViewerSiteId,
      closeViewer,
      isAddWizardOpen,
      openAddWizard,
      closeAddWizard,
      wizardPrefillUrl,
      editingWebsite,
      setEditingWebsite,
      isCommandPaletteOpen,
      setIsCommandPaletteOpen,
      isInstallGuideOpen,
      setIsInstallGuideOpen,
      isCollectionsDialogOpen,
      setIsCollectionsDialogOpen,
      sleepTimerRemainingSec,
      startSleepTimer,
      cancelSleepTimer,
      toasts,
      pushToast,
      dismissToast,
      saveNewWebsite,
      updateWebsite,
      deleteWebsite,
      duplicateWebsite,
      toggleFavorite,
      reorderWebsites,
      launchWebsite,
      createCollection,
      updateCollection,
      deleteCollection,
      toggleWebsiteCollection,
      updateSettings,
      completeOnboarding,
      resetSettingsToDefaults,
      exportConfigurationJson,
      importConfigurationJson,
      createQuickSnapshot,
      restoreQuickSnapshot,
      clearActivityHistory,
      clearAllLocalData,
      seedBenchmarkLibrary,
      removeBenchmarkLibrary,
    }),
    [
      isHydrating,
      websites,
      collections,
      activity,
      settings,
      hasLocalSnapshot,
      activeNav,
      selectedCollectionId,
      searchQuery,
      activeViewerSiteId,
      secondaryViewerSiteId,
      closeViewer,
      isAddWizardOpen,
      openAddWizard,
      closeAddWizard,
      wizardPrefillUrl,
      editingWebsite,
      isCommandPaletteOpen,
      isInstallGuideOpen,
      isCollectionsDialogOpen,
      sleepTimerRemainingSec,
      startSleepTimer,
      cancelSleepTimer,
      toasts,
      pushToast,
      dismissToast,
      saveNewWebsite,
      updateWebsite,
      deleteWebsite,
      duplicateWebsite,
      toggleFavorite,
      reorderWebsites,
      launchWebsite,
      createCollection,
      updateCollection,
      deleteCollection,
      toggleWebsiteCollection,
      updateSettings,
      completeOnboarding,
      resetSettingsToDefaults,
      exportConfigurationJson,
      importConfigurationJson,
      createQuickSnapshot,
      restoreQuickSnapshot,
      clearActivityHistory,
      clearAllLocalData,
      seedBenchmarkLibrary,
      removeBenchmarkLibrary,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

