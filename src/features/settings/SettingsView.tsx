import React, { useState, useEffect } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import {
  Sliders,
  Palette,
  LayoutGrid,
  Globe,
  ShieldCheck,
  Database,
  Info,
  Download,
  Upload,
  Trash2,
  RotateCcw,
  Check,
  Beaker,
} from 'lucide-react';
import type {
  ActivityEntry,
  AppSettings,
  Collection,
  IconShape,
  LibraryViewMode,
  MotionPreference,
  OpenMode,
  SortOrder,
  ThemeMode,
  WebsiteEntry,
} from '../../types/models';
import type { DeviceCapabilities } from '../../services/capabilities';
import {
  estimateStorageUsage,
  createExportBackup,
  importBackupJson,
  type ImportResultSummary,
} from '../../storage/db';
import { GlassSwitch } from '../../components/ui/GlassSwitch';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { cn, formatBytes } from '../../utils/cn';

const ACCENT_PRESETS = [
  { label: 'Sky Glass', value: '#0ea5e9' },
  { label: 'Indigo Aura', value: '#6366f1' },
  { label: 'Emerald Mint', value: '#10b981' },
  { label: 'Rose Quartz', value: '#f43f5e' },
  { label: 'Violet Pulse', value: '#8b5cf6' },
  { label: 'Amber Sun', value: '#f59e0b' },
];

interface SettingsViewProps {
  settings: AppSettings;
  websites: WebsiteEntry[];
  collections: Collection[];
  activity: ActivityEntry[];
  capabilities: DeviceCapabilities;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onResetSettings: () => Promise<void>;
  onClearHistory: () => Promise<void>;
  onClearAllData: () => Promise<void>;
  onReloadWorkspace: () => Promise<void>;
  onGenerateDemoScaleLibrary: (count: number) => Promise<void>;
  onNotify: (title: string, description?: string, variant?: 'success' | 'error' | 'info') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  websites,
  collections,
  activity,
  capabilities,
  onUpdateSettings,
  onResetSettings,
  onClearHistory,
  onClearAllData,
  onReloadWorkspace,
  onGenerateDemoScaleLibrary,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState('general');
  const [workspaceNameDraft, setWorkspaceNameDraft] = useState<string | null>(null);
  const currentWorkspaceNameDraft = workspaceNameDraft ?? settings.workspaceName;
  const [storageStats, setStorageStats] = useState<{
    usedBytes: number;
    quotaBytes: number | null;
    serializedBytes: number;
  } | null>(null);

  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [lastImportSummary, setLastImportSummary] = useState<ImportResultSummary | null>(null);

  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmResetSettings, setConfirmResetSettings] = useState(false);

  useEffect(() => {
    void estimateStorageUsage().then(setStorageStats);
  }, [websites.length, collections.length, activity.length, activeTab]);

  const handleExportJson = () => {
    const payload = createExportBackup({
      settings,
      collections,
      websites,
      activity,
    });
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `sitedeck-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify(
      'Backup Exported',
      `Saved ${websites.length} websites and ${collections.length} collections to JSON.`,
      'success',
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const rawText = await file.text();
      const summary = await importBackupJson(rawText, importMode, skipDuplicates);
      setLastImportSummary(summary);
      await onReloadWorkspace();
      onNotify(
        'Configuration Imported',
        `Imported ${summary.importedWebsites} websites (${summary.skippedDuplicates} duplicates skipped).`,
        'success',
      );
    } catch (err) {
      onNotify(
        'Import Failed',
        err instanceof Error ? err.message : 'Unable to parse backup file.',
        'error',
      );
    }
  };

  const tabs = [
    { id: 'general', label: 'General', Icon: Sliders },
    { id: 'appearance', label: 'Appearance', Icon: Palette },
    { id: 'library', label: 'Library', Icon: LayoutGrid },
    { id: 'browser', label: 'Browser', Icon: Globe },
    { id: 'privacy', label: 'Privacy', Icon: ShieldCheck },
    { id: 'storage', label: 'Storage', Icon: Database },
    { id: 'about', label: 'About', Icon: Info },
  ] as const;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-[var(--sd-text-secondary)]">
          Customize your personal SiteDeck workspace, Liquid Glass appearance, viewer behavior,
          privacy rules, and local backups.
        </p>
      </div>

      <Tabs.Root
        value={activeTab}
        onValueChange={setActiveTab}
        className="grid gap-6 lg:grid-cols-[220px_1fr]"
      >
        <Tabs.List
          aria-label="Settings sections"
          className="liquid-glass flex gap-1.5 overflow-x-auto rounded-2xl p-2 lg:flex-col lg:self-start lg:rounded-3xl lg:p-3"
        >
          {tabs.map((tab) => {
            const Icon = tab.Icon;
            return (
              <Tabs.Trigger
                key={tab.id}
                value={tab.id}
                className={cn(
                  'flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition focus:outline-none lg:text-sm',
                  activeTab === tab.id
                    ? 'bg-[var(--sd-accent)] text-white shadow-sm'
                    : 'text-[var(--sd-text-secondary)] hover:bg-black/5 hover:text-[var(--sd-text-primary)] dark:hover:bg-white/5',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </Tabs.Trigger>
            );
          })}
        </Tabs.List>

        <div className="min-w-0">
          {/* GENERAL */}
          <Tabs.Content value="general" className="liquid-glass space-y-5 rounded-3xl p-6 focus:outline-none">
            <div>
              <h2 className="text-lg font-bold">General Preferences</h2>
              <p className="text-xs text-[var(--sd-text-muted)]">
                Workspace identity, startup screen, and Home Screen helpers.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="settings-workspace-name"
                  className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                >
                  Workspace Title
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="settings-workspace-name"
                    type="text"
                    maxLength={60}
                    value={currentWorkspaceNameDraft}
                    onChange={(e) => setWorkspaceNameDraft(e.target.value)}
                    className="flex-1 rounded-xl border border-[var(--sd-glass-border)] bg-black/[0.03] px-3.5 py-2 text-sm focus:border-[var(--sd-accent)] focus:outline-none dark:bg-white/[0.05]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = currentWorkspaceNameDraft.trim() || 'My SiteDeck';
                      setWorkspaceNameDraft(null);
                      void onUpdateSettings({ workspaceName: clean });
                      onNotify('Workspace Updated', `Renamed workspace to "${clean}".`);
                    }}
                    className="rounded-xl bg-[var(--sd-accent)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Save
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="settings-startup-screen"
                    className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                  >
                    Default Startup View
                  </label>
                  <select
                    id="settings-startup-screen"
                    value={settings.defaultStartupScreen}
                    onChange={(e) =>
                      void onUpdateSettings({
                        defaultStartupScreen: e.target.value as AppSettings['defaultStartupScreen'],
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-[var(--sd-bg-primary)] px-3.5 py-2.5 text-sm"
                  >
                    <option value="dashboard">Main Library Dashboard</option>
                    <option value="favorites">Favorites View</option>
                    <option value="recent">Recently Opened</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="settings-language"
                    className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                  >
                    Interface Language
                  </label>
                  <select
                    id="settings-language"
                    value={settings.language}
                    onChange={(e) =>
                      void onUpdateSettings({ language: e.target.value as 'en' })
                    }
                    className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-[var(--sd-bg-primary)] px-3.5 py-2.5 text-sm"
                  >
                    <option value="en">English (International)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3 border-t border-[var(--sd-glass-border)] pt-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">Show Welcome Hero Area</p>
                    <p className="text-xs text-[var(--sd-text-muted)]">
                      Display workspace summary and quick stats at the top of the dashboard.
                    </p>
                  </div>
                  <GlassSwitch
                    checked={settings.showWelcomeBanner}
                    onCheckedChange={(v) => void onUpdateSettings({ showWelcomeBanner: v })}
                    ariaLabel="Show welcome hero area"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">Show Home Screen Install Tip</p>
                    <p className="text-xs text-[var(--sd-text-muted)]">
                      Show quick PWA setup prompt when not running in standalone mode.
                    </p>
                  </div>
                  <GlassSwitch
                    checked={settings.showInstallBanner}
                    onCheckedChange={(v) => void onUpdateSettings({ showInstallBanner: v })}
                    ariaLabel="Show install banner"
                  />
                </div>
              </div>

              <div className="border-t border-[var(--sd-glass-border)] pt-4">
                <button
                  type="button"
                  onClick={() => setConfirmResetSettings(true)}
                  className="liquid-glass-pill inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[var(--sd-text-secondary)] hover:text-[var(--sd-text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Settings to Defaults (Keep Saved Websites)
                </button>
              </div>
            </div>
          </Tabs.Content>

          {/* APPEARANCE */}
          <Tabs.Content value="appearance" className="liquid-glass space-y-5 rounded-3xl p-6 focus:outline-none">
            <div>
              <h2 className="text-lg font-bold">Liquid Glass Appearance</h2>
              <p className="text-xs text-[var(--sd-text-muted)]">
                Theme mode, accent lighting, icon geometry, and motion behavior.
              </p>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[var(--sd-text-secondary)]">
                Color Theme
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'system', label: 'System Auto' },
                    { id: 'dark', label: 'Dark Glass' },
                    { id: 'light', label: 'Daylight Frost' },
                  ] as { id: ThemeMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => void onUpdateSettings({ themeMode: m.id })}
                    className={cn(
                      'rounded-2xl border px-3 py-3 text-xs font-semibold transition',
                      settings.themeMode === m.id
                        ? 'border-[var(--sd-accent)] bg-[var(--sd-accent)]/15 text-[var(--sd-accent)]'
                        : 'border-[var(--sd-glass-border)] text-[var(--sd-text-secondary)]',
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[var(--sd-text-secondary)]">
                System Accent Color
              </span>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {ACCENT_PRESETS.map((p) => {
                  const active = settings.accentColor.toLowerCase() === p.value.toLowerCase();
                  return (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => void onUpdateSettings({ accentColor: p.value })}
                      title={p.label}
                      aria-label={p.label}
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-full border-2 transition',
                        active ? 'scale-110 border-white shadow-md' : 'border-transparent',
                      )}
                      style={{ backgroundColor: p.value }}
                    >
                      {active && <Check className="h-4 w-4 text-white" />}
                    </button>
                  );
                })}
                <input
                  type="color"
                  aria-label="Custom system accent color"
                  value={settings.accentColor}
                  onChange={(e) => void onUpdateSettings({ accentColor: e.target.value })}
                  className="h-9 w-9 cursor-pointer rounded-lg border-0 bg-transparent"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-icon-shape"
                  className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                >
                  App Icon Shape
                </label>
                <select
                  id="settings-icon-shape"
                  value={settings.iconShape}
                  onChange={(e) =>
                    void onUpdateSettings({ iconShape: e.target.value as IconShape })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-[var(--sd-bg-primary)] px-3.5 py-2.5 text-sm"
                >
                  <option value="squircle">Apple Squircle</option>
                  <option value="rounded">Soft Rounded Square</option>
                  <option value="circle">Circular Badge</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="settings-motion"
                  className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                >
                  Animation & Motion
                </label>
                <select
                  id="settings-motion"
                  value={settings.motionPreference}
                  onChange={(e) =>
                    void onUpdateSettings({
                      motionPreference: e.target.value as MotionPreference,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-[var(--sd-bg-primary)] px-3.5 py-2.5 text-sm"
                >
                  <option value="system">Follow System Accessibility</option>
                  <option value="smooth">Fluid Transitions</option>
                  <option value="reduced">Reduced Motion</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[var(--sd-glass-border)] pt-4">
              <div>
                <p className="text-sm font-medium">Ambient Aurora Lighting</p>
                <p className="text-xs text-[var(--sd-text-muted)]">
                  Subtle atmospheric backdrop behind translucent Liquid Glass surfaces.
                </p>
              </div>
              <GlassSwitch
                checked={settings.ambientBackground}
                onCheckedChange={(v) => void onUpdateSettings({ ambientBackground: v })}
                ariaLabel="Ambient aurora lighting"
              />
            </div>
          </Tabs.Content>

          {/* LIBRARY */}
          <Tabs.Content value="library" className="liquid-glass space-y-5 rounded-3xl p-6 focus:outline-none">
            <div>
              <h2 className="text-lg font-bold">Library & Organization</h2>
              <p className="text-xs text-[var(--sd-text-muted)]">
                Default layout density, sorting, card details, and scale testing.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-default-view"
                  className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                >
                  Default Library View Mode
                </label>
                <select
                  id="settings-default-view"
                  value={settings.libraryViewMode}
                  onChange={(e) =>
                    void onUpdateSettings({
                      libraryViewMode: e.target.value as LibraryViewMode,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-[var(--sd-bg-primary)] px-3.5 py-2.5 text-sm"
                >
                  <option value="large-grid">Large App Cards</option>
                  <option value="compact-grid">Compact Icon Grid (Springboard)</option>
                  <option value="list">Detailed List View</option>
                  <option value="categorized">Categorized Sections</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="settings-default-sort"
                  className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                >
                  Default Sort Order
                </label>
                <select
                  id="settings-default-sort"
                  value={settings.defaultSortOrder}
                  onChange={(e) =>
                    void onUpdateSettings({ defaultSortOrder: e.target.value as SortOrder })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-[var(--sd-bg-primary)] px-3.5 py-2.5 text-sm"
                >
                  <option value="manual">Manual Drag & Drop Order</option>
                  <option value="alphabetical">Alphabetical (A–Z)</option>
                  <option value="recent-opened">Recently Opened</option>
                  <option value="recent-added">Recently Added</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--sd-glass-border)] pt-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Show Website Domains on Cards</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Display clean hostname subtitles below app names.
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.showDomainsOnCards}
                  onCheckedChange={(v) => void onUpdateSettings({ showDomainsOnCards: v })}
                  ariaLabel="Show website domains on cards"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Show Custom Descriptions on Cards</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Display optional notes/subtitles on Large Grid and List cards.
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.showDescriptionsOnCards}
                  onCheckedChange={(v) => void onUpdateSettings({ showDescriptionsOnCards: v })}
                  ariaLabel="Show descriptions on cards"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Show Favorites Spotlight Row</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Highlight starred apps at the top of the main dashboard.
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.showFavoritesSection}
                  onCheckedChange={(v) => void onUpdateSettings({ showFavoritesSection: v })}
                  ariaLabel="Show favorites spotlight"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Show Recently Opened Row</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Quick-resume strip for your most recently launched websites.
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.showRecentSection}
                  onCheckedChange={(v) => void onUpdateSettings({ showRecentSection: v })}
                  ariaLabel="Show recently opened row"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Confirm Before Deleting Websites</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Ask for confirmation before removing an app from your library.
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.confirmBeforeDelete}
                  onCheckedChange={(v) => void onUpdateSettings({ confirmBeforeDelete: v })}
                  ariaLabel="Confirm before deleting websites"
                />
              </div>
            </div>
          </Tabs.Content>

          {/* BROWSER & VIEWER */}
          <Tabs.Content value="browser" className="liquid-glass space-y-5 rounded-3xl p-6 focus:outline-none">
            <div>
              <h2 className="text-lg font-bold">Browser & Viewer Engine</h2>
              <p className="text-xs text-[var(--sd-text-muted)]">
                Control how new websites open and how blocked iframes are handled.
              </p>
            </div>

            <div>
              <label
                htmlFor="settings-open-mode"
                className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
              >
                Default Launch Behavior for New Websites
              </label>
              <select
                id="settings-open-mode"
                value={settings.defaultOpenMode}
                onChange={(e) =>
                  void onUpdateSettings({ defaultOpenMode: e.target.value as OpenMode })
                }
                className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-[var(--sd-bg-primary)] px-3.5 py-2.5 text-sm"
              >
                <option value="smart">
                  Smart App View (Viewer shell + automatic fallback for frame-blocked origins)
                </option>
                <option value="embedded">
                  Embedded Viewer First (Always open SiteDeck Viewer shell)
                </option>
                <option value="new-tab">
                  Direct New Tab / Window (Fastest for sites requiring first-party OAuth/DRM)
                </option>
                <option value="same-tab">Current Tab Navigation</option>
              </select>
            </div>

            <div className="space-y-3 border-t border-[var(--sd-glass-border)] pt-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Automatic Frame-Block Detection</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Show an instant Direct Launch card instead of a blank error box for sites known
                    to block iframes (Spotify, YouTube, Gmail, Netflix, ChatGPT, GitHub).
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.autoFallbackBlockedEmbeds}
                  onCheckedChange={(v) =>
                    void onUpdateSettings({ autoFallbackBlockedEmbeds: v })
                  }
                  ariaLabel="Automatic frame-block detection"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Compact Viewer Toolbar</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Minimize viewer header height to maximize website screen space.
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.viewerCompactChrome}
                  onCheckedChange={(v) => void onUpdateSettings({ viewerCompactChrome: v })}
                  ariaLabel="Compact viewer toolbar"
                />
              </div>
            </div>
          </Tabs.Content>

          {/* PRIVACY */}
          <Tabs.Content value="privacy" className="liquid-glass space-y-5 rounded-3xl p-6 focus:outline-none">
            <div>
              <h2 className="text-lg font-bold">Privacy & Security Controls</h2>
              <p className="text-xs text-[var(--sd-text-muted)]">
                100% local-first workspace. Zero analytics, zero advertising SDKs, zero server sync.
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs leading-relaxed text-[var(--sd-text-secondary)]">
              <p className="font-semibold text-emerald-600 dark:text-emerald-300">
                Transparent Web Platform Security Disclosure
              </p>
              <p className="mt-1">
                SiteDeck never asks for or stores your third-party passwords. When you sign in to
                Spotify, Google, YouTube, or any service, authentication occurs directly with that
                website. Note that as a standard web PWA, SiteDeck cannot act as a system-wide
                network ad blocker inside external websites—instead, it provides real URL tracker
                stripping, referrer suppression, and strict iframe sandboxing below.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Strip Tracking Parameters on Launch</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Automatically remove utm_source, utm_campaign, fbclid, gclid, and msclkid from
                    saved and launched URLs.
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.stripTrackingParametersGlobal}
                  onCheckedChange={(v) =>
                    void onUpdateSettings({ stripTrackingParametersGlobal: v })
                  }
                  ariaLabel="Strip tracking parameters globally"
                />
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-[var(--sd-glass-border)] pt-3">
                <div>
                  <p className="text-sm font-medium">Suppress Referrer Header on Launches</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Open external tabs with noopener,noreferrer so target sites cannot inspect your
                    SiteDeck host URL.
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.enforceNoReferrerExternal}
                  onCheckedChange={(v) =>
                    void onUpdateSettings({ enforceNoReferrerExternal: v })
                  }
                  ariaLabel="Suppress referrer header"
                />
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-[var(--sd-glass-border)] pt-3">
                <div>
                  <p className="text-sm font-medium">Strict Embedded Iframe Sandbox</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Restrict embedded pages from navigating top-level SiteDeck state unexpectedly.
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.strictIframeSandbox}
                  onCheckedChange={(v) => void onUpdateSettings({ strictIframeSandbox: v })}
                  ariaLabel="Strict iframe sandbox"
                />
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-[var(--sd-glass-border)] pt-3">
                <div>
                  <p className="text-sm font-medium">Fetch Direct Website Favicons</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Disable to render 100% offline monogram/glyph icons without making icon requests
                    to saved domains.
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.fetchRemoteFavicons}
                  onCheckedChange={(v) => void onUpdateSettings({ fetchRemoteFavicons: v })}
                  ariaLabel="Fetch remote favicons"
                />
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-[var(--sd-glass-border)] pt-3">
                <div>
                  <p className="text-sm font-medium">Record Local Recent Launch History</p>
                  <p className="text-xs text-[var(--sd-text-muted)]">
                    Keep timestamps of recently opened websites on this device.
                  </p>
                </div>
                <GlassSwitch
                  checked={settings.recordRecentActivity}
                  onCheckedChange={(v) => void onUpdateSettings({ recordRecentActivity: v })}
                  ariaLabel="Record local launch history"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-[var(--sd-glass-border)] pt-4">
              <button
                type="button"
                onClick={() => setConfirmClearHistory(true)}
                className="liquid-glass-pill inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[var(--sd-text-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear Recent Activity History
              </button>

              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All Local Workspace Data
              </button>
            </div>
          </Tabs.Content>

          {/* STORAGE, BACKUP & RESTORE */}
          <Tabs.Content value="storage" className="liquid-glass space-y-5 rounded-3xl p-6 focus:outline-none">
            <div>
              <h2 className="text-lg font-bold">Local Storage, Backup & Restore</h2>
              <p className="text-xs text-[var(--sd-text-muted)]">
                IndexedDB storage metrics and Zod-validated JSON configuration portability.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="liquid-glass-pill rounded-2xl p-4">
                <p className="text-xs text-[var(--sd-text-muted)]">Saved Websites</p>
                <p className="mt-1 text-2xl font-bold">{websites.length}</p>
              </div>
              <div className="liquid-glass-pill rounded-2xl p-4">
                <p className="text-xs text-[var(--sd-text-muted)]">Library Payload</p>
                <p className="mt-1 text-2xl font-bold">
                  {formatBytes(storageStats?.serializedBytes ?? 0)}
                </p>
              </div>
              <div className="liquid-glass-pill rounded-2xl p-4">
                <p className="text-xs text-[var(--sd-text-muted)]">Origin Storage Used</p>
                <p className="mt-1 text-2xl font-bold">
                  {formatBytes(storageStats?.usedBytes ?? 0)}
                </p>
                {storageStats?.quotaBytes && (
                  <p className="text-[11px] text-[var(--sd-text-muted)]">
                    of {formatBytes(storageStats.quotaBytes)} browser quota
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--sd-glass-border)] bg-black/[0.02] p-4 dark:bg-white/[0.03]">
              <h3 className="text-sm font-bold">Export Backup (JSON)</h3>
              <p className="mt-1 text-xs text-[var(--sd-text-secondary)]">
                Exports your saved websites, custom icons, collections, notes, and preferences.
                Never includes browser cookies or third-party credentials.
              </p>
              <button
                type="button"
                onClick={handleExportJson}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[var(--sd-accent)] px-4 py-2.5 text-xs font-semibold text-white shadow-sm"
              >
                <Download className="h-4 w-4" />
                Export SiteDeck JSON Backup
              </button>
            </div>

            <div className="rounded-2xl border border-[var(--sd-glass-border)] bg-black/[0.02] p-4 dark:bg-white/[0.03]">
              <h3 className="text-sm font-bold">Import & Restore Configuration</h3>
              <p className="mt-1 text-xs text-[var(--sd-text-secondary)]">
                Every imported file is validated against SiteDeck’s schema and safe HTTP/HTTPS URL
                rules before modifying IndexedDB.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === 'merge'}
                    onChange={() => setImportMode('merge')}
                  />
                  <span>Merge with existing library</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                  />
                  <span>Replace entire workspace</span>
                </label>
              </div>

              {importMode === 'merge' && (
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-[var(--sd-text-secondary)]">
                    Skip duplicate entries (matching name + launch URL)
                  </span>
                  <GlassSwitch
                    checked={skipDuplicates}
                    onCheckedChange={setSkipDuplicates}
                    ariaLabel="Skip duplicates during import"
                  />
                </div>
              )}

              <div className="mt-4">
                <label className="liquid-glass-pill inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-[var(--sd-text-primary)] hover:border-[var(--sd-accent)]">
                  <Upload className="h-4 w-4 text-[var(--sd-accent)]" />
                  <span>Select Backup JSON File</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    aria-label="Import backup JSON file"
                    onChange={(e) => void handleImportFile(e)}
                    className="sr-only"
                  />
                </label>
              </div>

              {lastImportSummary && (
                <div className="mt-3 rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-300">
                  Imported {lastImportSummary.importedWebsites} websites and{' '}
                  {lastImportSummary.importedCollections} collections (
                  {lastImportSummary.skippedDuplicates} duplicates skipped).
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--sd-glass-border)] bg-black/[0.02] p-4 dark:bg-white/[0.03]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-bold">
                    <Beaker className="h-4 w-4 text-[var(--sd-accent)]" />
                    Large Library Benchmark Utility
                  </h3>
                  <p className="mt-1 text-xs text-[var(--sd-text-secondary)]">
                    Populate 100 synthetic website entries to verify smooth rendering, instant
                    filtering, and IndexedDB responsiveness at scale.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void onGenerateDemoScaleLibrary(100)}
                  className="liquid-glass-pill shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  Add 100 Test Entries
                </button>
              </div>
            </div>
          </Tabs.Content>

          {/* ABOUT */}
          <Tabs.Content value="about" className="liquid-glass space-y-5 rounded-3xl p-6 focus:outline-none">
            <div>
              <h2 className="text-lg font-bold">About SiteDeck</h2>
              <p className="text-xs text-[var(--sd-text-muted)]">
                Version 1.0.0 · Personal Website-Wrapper Platform & Progressive Web App
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="liquid-glass-pill rounded-2xl p-4">
                <p className="font-semibold text-[var(--sd-text-primary)]">Runtime Capabilities</p>
                <ul className="mt-2 space-y-1.5 text-[var(--sd-text-secondary)]">
                  <li>
                    Display Mode:{' '}
                    <strong>{capabilities.isStandalone ? 'Standalone App' : 'Browser Tab'}</strong>
                  </li>
                  <li>
                    Service Worker:{' '}
                    <strong>{capabilities.supportsServiceWorker ? 'Supported' : 'Unavailable'}</strong>
                  </li>
                  <li>
                    Screen Wake Lock API:{' '}
                    <strong>{capabilities.supportsWakeLock ? 'Supported' : 'Unsupported'}</strong>
                  </li>
                  <li>
                    Fullscreen API:{' '}
                    <strong>{capabilities.supportsFullscreen ? 'Supported' : 'Managed by OS'}</strong>
                  </li>
                  <li>
                    Media Session API:{' '}
                    <strong>{capabilities.supportsMediaSession ? 'Supported' : 'Unsupported'}</strong>
                  </li>
                </ul>
              </div>

              <div className="liquid-glass-pill rounded-2xl p-4">
                <p className="font-semibold text-[var(--sd-text-primary)]">
                  Platform Architecture & Honesty
                </p>
                <p className="mt-2 leading-relaxed text-[var(--sd-text-secondary)]">
                  SiteDeck is built with React, TypeScript, Vite, Tailwind CSS, Radix UI
                  primitives, IndexedDB (`idb`), `@dnd-kit`, and `vite-plugin-pwa`. Native-only OS
                  features such as isolated per-entry `WKWebsiteDataStore` cookie jars, background
                  lock-screen audio for cross-origin tabs, and `WKContentRuleList` network ad
                  filtering are documented in `docs/FEATURE-COMPATIBILITY.md` and
                  `docs/NATIVE-IOS-ROADMAP.md`.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-black/[0.03] p-4 text-xs leading-relaxed text-[var(--sd-text-secondary)] dark:bg-white/[0.04]">
              <p className="font-semibold text-[var(--sd-text-primary)]">
                Open-Source Acknowledgments
              </p>
              <p className="mt-1">
                Powered by open-source MIT/Apache-2.0 libraries: React, TypeScript, Vite, Tailwind
                CSS, Radix UI, Lucide Icons, idb, Zod, dnd-kit, and Workbox. SiteDeck is an
                independent personal workspace and is not affiliated with Spotify, Google, YouTube,
                Netflix, Discord, OpenAI, or Apple.
              </p>
            </div>
          </Tabs.Content>
        </div>
      </Tabs.Root>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={confirmClearHistory}
        onOpenChange={setConfirmClearHistory}
        title="Clear Recent Launch History?"
        description="This resets open counts and recently opened timestamps across your library. Your saved websites, icons, and collections will remain untouched."
        confirmLabel="Clear History"
        onConfirm={() => void onClearHistory()}
      />

      <ConfirmDialog
        open={confirmClearAll}
        onOpenChange={setConfirmClearAll}
        title="Clear All Local Workspace Data?"
        description="This permanently removes all saved websites, custom icons, collections, and notes stored in this browser's IndexedDB. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Erase Workspace"
        onConfirm={() => void onClearAllData()}
      />

      <ConfirmDialog
        open={confirmResetSettings}
        onOpenChange={setConfirmResetSettings}
        title="Reset App Preferences?"
        description="Restores theme, layout, viewer, and privacy settings to their factory defaults without deleting your saved websites."
        confirmLabel="Reset Settings"
        destructive={false}
        onConfirm={() => void onResetSettings()}
      />
    </div>
  );
};
