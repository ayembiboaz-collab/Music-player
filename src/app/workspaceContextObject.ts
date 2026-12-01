import { createContext } from 'react';
import type {
  ActiveNavSection,
  ActivityRecord,
  AppSettings,
  Collection,
  OpenMode,
  ToastMessage,
  WebsiteEntry,
} from '../types/domain';
import type { ImportSummary } from '../storage/db';
import type { StarterPreset } from '../utils/seedGenerator';

export interface WorkspaceContextValue {
  isHydrating: boolean;
  websites: WebsiteEntry[];
  collections: Collection[];
  activity: ActivityRecord[];
  settings: AppSettings;
  hasLocalSnapshot: boolean;

  activeNav: ActiveNavSection;
  setActiveNav: (section: ActiveNavSection) => void;
  selectedCollectionId: string | null;
  setSelectedCollectionId: (id: string | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  activeViewerSiteId: string | null;
  secondaryViewerSiteId: string | null;
  setSecondaryViewerSiteId: (id: string | null) => void;
  closeViewer: () => void;

  isAddWizardOpen: boolean;
  openAddWizard: (prefillUrl?: string) => void;
  closeAddWizard: () => void;
  wizardPrefillUrl: string;
  editingWebsite: WebsiteEntry | null;
  setEditingWebsite: (site: WebsiteEntry | null) => void;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (open: boolean) => void;
  isInstallGuideOpen: boolean;
  setIsInstallGuideOpen: (open: boolean) => void;
  isCollectionsDialogOpen: boolean;
  setIsCollectionsDialogOpen: (open: boolean) => void;

  sleepTimerRemainingSec: number | null;
  startSleepTimer: (minutes: number) => void;
  cancelSleepTimer: () => void;

  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  saveNewWebsite: (
    entry: Omit<
      WebsiteEntry,
      'id' | 'createdAt' | 'updatedAt' | 'sortOrder' | 'lastOpenedAt' | 'openCount'
    >,
  ) => Promise<WebsiteEntry>;
  updateWebsite: (id: string, updates: Partial<WebsiteEntry>) => Promise<void>;
  deleteWebsite: (id: string) => Promise<void>;
  duplicateWebsite: (id: string) => Promise<WebsiteEntry | null>;
  toggleFavorite: (id: string) => Promise<void>;
  reorderWebsites: (orderedIds: string[]) => Promise<void>;
  launchWebsite: (site: WebsiteEntry, modeOverride?: OpenMode) => Promise<void>;

  createCollection: (data: {
    name: string;
    description: string;
    icon: string;
    color: string;
  }) => Promise<Collection>;
  updateCollection: (id: string, updates: Partial<Collection>) => Promise<void>;
  deleteCollection: (id: string) => Promise<void>;
  toggleWebsiteCollection: (websiteId: string, collectionId: string) => Promise<void>;

  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  completeOnboarding: (selectedPresets: StarterPreset[], workspaceName?: string) => Promise<void>;
  resetSettingsToDefaults: () => Promise<void>;

  exportConfigurationJson: () => string;
  importConfigurationJson: (
    rawJson: string,
    mode: 'merge' | 'replace',
  ) => Promise<{ ok: boolean; error?: string; summary?: ImportSummary }>;
  createQuickSnapshot: () => Promise<void>;
  restoreQuickSnapshot: () => Promise<boolean>;
  clearActivityHistory: () => Promise<void>;
  clearAllLocalData: () => Promise<void>;
  seedBenchmarkLibrary: (count?: number) => Promise<void>;
  removeBenchmarkLibrary: () => Promise<void>;
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);
