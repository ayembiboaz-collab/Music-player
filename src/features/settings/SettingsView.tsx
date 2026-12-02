import React, { useEffect, useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import {
  CheckCircle2,
  Database,
  Download,
  Globe,
  HardDrive,
  Info,
  Layers,
  Palette,
  RotateCcw,
  Shield,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import type {
  AccentPalette,
  IconShapeStyle,
  LibraryViewMode,
  MotionPreference,
  OpenMode,
  SortMode,
  ThemeMode,
} from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { Switch } from '../../components/ui/Switch';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  detectRuntimeCapabilities,
  estimateStorageUsage,
  formatBytes,
} from '../../utils/pwa';
import { cn } from '../../utils/cn';

const ACCENT_SWATCHES: Array<{ id: AccentPalette; label: string; hex: string }> = [
  { id: 'ocean', label: 'Ocean', hex: '#0EA5E9' },
  { id: 'indigo', label: 'Indigo', hex: '#6366F1' },
  { id: 'violet', label: 'Violet', hex: '#8B5CF6' },
  { id: 'emerald', label: 'Emerald', hex: '#10B981' },
  { id: 'amber', label: 'Amber', hex: '#F59E0B' },
  { id: 'rose', label: 'Rose', hex: '#F43F5E' },
  { id: 'slate', label: 'Slate', hex: '#64748B' },
];

export const SettingsView: React.FC = () => {
  const {
    websites,
    collections,
    activity,
    settings,
    hasLocalSnapshot,
    updateSettings,
    updateWebsite,
    setIsInstallGuideOpen,
    setIsCollectionsDialogOpen,
    exportConfigurationJson,
    importConfigurationJson,
    createQuickSnapshot,
    restoreQuickSnapshot,
    clearActivityHistory,
    clearAllLocalData,
    resetSettingsToDefaults,
    seedBenchmarkLibrary,
    removeBenchmarkLibrary,
    pushToast,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState('general');
  const [storageEst, setStorageEst] = useState<{ usageBytes: number; quotaBytes: number } | null>(
    null,
  );
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importJsonText, setImportJsonText] = useState('');
  const [importError, setImportError] = useState('');

  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState(false);
  const [confirmResetSettingsOpen, setConfirmResetSettingsOpen] = useState(false);

  const caps = detectRuntimeCapabilities();
  const benchmarkCount = websites.filter((w) => w.isBenchmarkSample).length;

  useEffect(() => {
    void estimateStorageUsage().then(setStorageEst);
  }, [websites.length, collections.length, activity.length, activeTab]);

  const handleDownloadExport = () => {
    const json = exportConfigurationJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const datePart = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sitedeck-backup-${datePart}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Exported Configuration JSON',
      description: `Saved ${websites.length} websites and ${collections.length} collections.`,
      variant: 'success',
    });
  };

  const handleCopyExportJson = async () => {
    const json = exportConfigurationJson();
    try {
      await navigator.clipboard.writeText(json);
      pushToast({ title: 'Copied Backup JSON to Clipboard', variant: 'success' });
    } catch {
      setImportJsonText(json);
      pushToast({ title: 'Loaded Backup JSON Into Text Box Below' });
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        setImportError('');
        const res = await importConfigurationJson(reader.result, importMode);
        if (!res.ok) {
          setImportError(res.error ?? 'Failed to validate import file.');
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePasteImport = async () => {
    if (!importJsonText.trim()) {
      setImportError('Paste a valid SiteDeck JSON configuration first.');
      return;
    }
    setImportError('');
    const res = await importConfigurationJson(importJsonText, importMode);
    if (!res.ok) {
      setImportError(res.error ?? 'Failed to import JSON.');
    } else {
      setImportJsonText('');
    }
  };

  const tabItems = [
    { id: 'general', label: 'General', Icon: Sliders },
    { id: 'appearance', label: 'Appearance', Icon: Palette },
    { id: 'library', label: 'Library', Icon: Layers },
    { id: 'browser', label: 'Browser', Icon: Globe },
    { id: 'privacy', label: 'Privacy', Icon: Shield },
    { id: 'storage', label: 'Storage', Icon: HardDrive },
    { id: 'about', label: 'About', Icon: Info },
  ];

  return (
    <div className="space-y-6 pb-safe-nav md:pb-12 pt-safe">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Workspace Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Configure appearance, library behavior, viewer preferences, privacy, and local backups
        </p>
      </div>

      <Tabs.Root value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <Tabs.List
          aria-label="Settings Sections"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {tabItems.map(({ id, label, Icon }) => (
            <Tabs.Trigger
              key={id}
              value={id}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium shrink-0 transition-all focus:outline-none',
                activeTab === id
                  ? 'bg-accent text-white shadow-sm'
                  : 'liquid-glass-pill text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white',
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {/* 1. GENERAL */}
        <Tabs.Content value="general" className="space-y-4 focus:outline-none">
          <div className="liquid-glass rounded-glass-lg p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              General Preferences
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="settings-workspace-name"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Workspace Display Name
                </label>
                <input
                  id="settings-workspace-name"
                  type="text"
                  maxLength={50}
                  value={settings.workspaceName}
                  onChange={(e) => void updateSettings({ workspaceName: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-locale"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Regional Formatting (Locale)
                </label>
                <select
                  id="settings-locale"
                  value={settings.locale}
                  onChange={(e) =>
                    void updateSettings({
                      locale: e.target.value as 'en-AU' | 'en-US' | 'en-GB',
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                >
                  <option value="en-AU">English (Australia)</option>
                  <option value="en-GB">English (United Kingdom)</option>
                  <option value="en-US">English (United States)</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-200/60 dark:border-white/10">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Confirm Before Deleting Websites
                  </div>
                  <div className="text-xs text-slate-500">
                    Ask for confirmation before removing a saved website card
                  </div>
                </div>
                <Switch
                  checked={settings.confirmBeforeDelete}
                  onCheckedChange={(v) => void updateSettings({ confirmBeforeDelete: v })}
                  aria-label="Confirm before deleting websites"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200/50 dark:border-white/10">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Show Home Screen Installation Banner
                  </div>
                  <div className="text-xs text-slate-500">
                    Display setup guidance when SiteDeck is opened in a standard browser tab
                  </div>
                </div>
                <Switch
                  checked={settings.showInstallBanner}
                  onCheckedChange={(v) => void updateSettings({ showInstallBanner: v })}
                  aria-label="Show Home Screen installation banner"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <Button variant="glass" onClick={() => setIsInstallGuideOpen(true)}>
                <Smartphone className="w-4 h-4 text-accent" />
                iPhone Home Screen Setup Guide
              </Button>
              <Button
                variant="subtle"
                onClick={() => void updateSettings({ onboardingCompleted: false })}
              >
                <Sparkles className="w-4 h-4" />
                Re-open Welcome Tour
              </Button>
            </div>
          </div>
        </Tabs.Content>

        {/* 2. APPEARANCE */}
        <Tabs.Content value="appearance" className="space-y-4 focus:outline-none">
          <div className="liquid-glass rounded-glass-lg p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Liquid Glass Theme & Visual System
            </h2>

            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Theme Mode
              </span>
              <div className="grid grid-cols-3 gap-2.5 max-w-md">
                {(
                  [
                    { id: 'system', label: 'System Auto' },
                    { id: 'light', label: 'Light Glass' },
                    { id: 'dark', label: 'Dark Glass' },
                  ] as Array<{ id: ThemeMode; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void updateSettings({ theme: item.id })}
                    className={cn(
                      'py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all',
                      settings.theme === item.id
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300',
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Accent Color Tint
              </span>
              <div className="flex flex-wrap gap-2">
                {ACCENT_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => void updateSettings({ accentColor: swatch.id })}
                    className={cn(
                      'flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-medium transition-all',
                      settings.accentColor === swatch.id
                        ? 'border-slate-900 dark:border-white bg-slate-900/5 dark:bg-white/10 text-slate-900 dark:text-white font-semibold'
                        : 'border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300',
                    )}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    {swatch.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="settings-view-mode"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Default Library Card Layout
                </label>
                <select
                  id="settings-view-mode"
                  value={settings.viewMode}
                  onChange={(e) =>
                    void updateSettings({ viewMode: e.target.value as LibraryViewMode })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                >
                  <option value="large-grid">Large Icon Grid</option>
                  <option value="compact-grid">Compact Icon Grid</option>
                  <option value="list">Detailed List View</option>
                  <option value="categorized">Categorized Sections</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="settings-icon-style"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  App Icon Shape
                </label>
                <select
                  id="settings-icon-style"
                  value={settings.iconStyle}
                  onChange={(e) =>
                    void updateSettings({ iconStyle: e.target.value as IconShapeStyle })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                >
                  <option value="squircle">iOS Continuous Squircle</option>
                  <option value="rounded">Rounded Tile</option>
                  <option value="circle">Circular</option>
                  <option value="glass-tinted">Liquid Glass Tinted</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 items-center pt-2 border-t border-slate-200/60 dark:border-white/10">
              <div>
                <label
                  htmlFor="settings-motion"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Motion & Transitions
                </label>
                <select
                  id="settings-motion"
                  value={settings.motionPreference}
                  onChange={(e) =>
                    void updateSettings({
                      motionPreference: e.target.value as MotionPreference,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                >
                  <option value="system">Respect OS Reduced-Motion</option>
                  <option value="full">Fluid Transitions</option>
                  <option value="reduced">Minimal Motion</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 sm:pt-5">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Reduce Glass Transparency
                  </div>
                  <div className="text-xs text-slate-500">
                    Use opaque high-contrast surfaces instead of frosted blur
                  </div>
                </div>
                <Switch
                  checked={settings.reduceTransparency}
                  onCheckedChange={(v) => void updateSettings({ reduceTransparency: v })}
                  aria-label="Reduce Glass Transparency"
                />
              </div>
            </div>
          </div>
        </Tabs.Content>

        {/* 3. LIBRARY */}
        <Tabs.Content value="library" className="space-y-4 focus:outline-none">
          <div className="liquid-glass rounded-glass-lg p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Library & Organization
            </h2>

            <div className="max-w-sm">
              <label
                htmlFor="settings-default-sort"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Default Library Sorting
              </label>
              <select
                id="settings-default-sort"
                value={settings.defaultSort}
                onChange={(e) => void updateSettings({ defaultSort: e.target.value as SortMode })}
                className="w-full h-10 px-3 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              >
                <option value="manual">Manual Drag-and-Drop Order</option>
                <option value="alphabetical">Alphabetical (A–Z)</option>
                <option value="recent-opened">Recently Opened</option>
                <option value="recent-added">Recently Added</option>
                <option value="most-used">Most Frequently Opened</option>
              </select>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-200/60 dark:border-white/10">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Prioritize Favorites When Sorting
                  </div>
                  <div className="text-xs text-slate-500">
                    Keep starred websites grouped at the top in alphabetical and activity sorts
                  </div>
                </div>
                <Switch
                  checked={settings.groupFavoritesFirst}
                  onCheckedChange={(v) => void updateSettings({ groupFavoritesFirst: v })}
                  aria-label="Prioritize Favorites When Sorting"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200/50 dark:border-white/10">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Show Custom Descriptions on Cards
                  </div>
                  <div className="text-xs text-slate-500">
                    Display optional descriptions in Large Grid and List views
                  </div>
                </div>
                <Switch
                  checked={settings.showDescriptions}
                  onCheckedChange={(v) => void updateSettings({ showDescriptions: v })}
                  aria-label="Show Custom Descriptions on Cards"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200/50 dark:border-white/10">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Show Website Domains
                  </div>
                  <div className="text-xs text-slate-500">
                    Display clean domain hostnames underneath app titles
                  </div>
                </div>
                <Switch
                  checked={settings.showDomainBadges}
                  onCheckedChange={(v) => void updateSettings({ showDomainBadges: v })}
                  aria-label="Show Website Domains"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200/50 dark:border-white/10">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Show Recent Activity Badges
                  </div>
                  <div className="text-xs text-slate-500">
                    Highlight websites opened within the past 24 hours
                  </div>
                </div>
                <Switch
                  checked={settings.showActivityIndicators}
                  onCheckedChange={(v) => void updateSettings({ showActivityIndicators: v })}
                  aria-label="Show Recent Activity Badges"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200/60 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Spaces & Collections ({collections.length})
                </div>
                <div className="text-xs text-slate-500">
                  Create, rename, or recolor custom collections
                </div>
              </div>
              <Button variant="glass" onClick={() => setIsCollectionsDialogOpen(true)}>
                Manage Collections
              </Button>
            </div>

            {/* Large Library Scale Verification Tool */}
            <div className="rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Large-Library Scale Test Utility
                </div>
                <div className="text-xs text-slate-500">
                  Generate 100 sample website entries to test search, view switching, and rendering
                  speed—and remove them cleanly in one tap.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="glass" size="sm" onClick={() => void seedBenchmarkLibrary(100)}>
                  + Generate 100 Test Sites
                </Button>
                {benchmarkCount > 0 && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => void removeBenchmarkLibrary()}
                  >
                    Remove {benchmarkCount} Test Sites
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Tabs.Content>

        {/* 4. BROWSER & VIEWER */}
        <Tabs.Content value="browser" className="space-y-4 focus:outline-none">
          <div className="liquid-glass rounded-glass-lg p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Browser & Website Viewer Behavior
            </h2>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="settings-open-mode"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Default Opening Mode
                </label>
                <select
                  id="settings-open-mode"
                  value={settings.defaultOpenMode}
                  onChange={(e) =>
                    void updateSettings({ defaultOpenMode: e.target.value as OpenMode })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                >
                  <option value="embedded">Embedded App View</option>
                  <option value="popup">Standalone App Window</option>
                  <option value="new-tab">New Browser Tab</option>
                  <option value="same-tab">Current Browser Tab</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="settings-popup-width"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  App Window Width (px)
                </label>
                <input
                  id="settings-popup-width"
                  type="number"
                  min={360}
                  max={2560}
                  value={settings.popupWidth}
                  onChange={(e) =>
                    void updateSettings({
                      popupWidth: Math.max(360, Math.min(2560, Number(e.target.value) || 1200)),
                    })
                  }
                  className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-popup-height"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  App Window Height (px)
                </label>
                <input
                  id="settings-popup-height"
                  type="number"
                  min={480}
                  max={1600}
                  value={settings.popupHeight}
                  onChange={(e) =>
                    void updateSettings({
                      popupHeight: Math.max(480, Math.min(1600, Number(e.target.value) || 800)),
                    })
                  }
                  className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-embed-timeout"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Embedded Frame Assist Prompt Delay ({(settings.embedFallbackTimeoutMs / 1000).toFixed(1)}s)
              </label>
              <input
                id="settings-embed-timeout"
                type="range"
                min={1500}
                max={10000}
                step={500}
                value={settings.embedFallbackTimeoutMs}
                onChange={(e) =>
                  void updateSettings({ embedFallbackTimeoutMs: Number(e.target.value) })
                }
                className="w-full max-w-md accent-sky-500"
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-200/60 dark:border-white/10">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Auto-Minimize Viewer Top Bar
                  </div>
                  <div className="text-xs text-slate-500">
                    Start Embedded App View with the toolbar collapsed into a minimal corner pill
                  </div>
                </div>
                <Switch
                  checked={settings.autoCollapseToolbar}
                  onCheckedChange={(v) => void updateSettings({ autoCollapseToolbar: v })}
                  aria-label="Auto-Minimize Viewer Top Bar"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200/50 dark:border-white/10">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Keep Screen Awake Across Entire Workspace
                  </div>
                  <div className="text-xs text-slate-500">
                    {caps.supportsWakeLock
                      ? 'Supported by your browser (Screen Wake Lock API)'
                      : 'Not exposed by this browser version'}
                  </div>
                </div>
                <Switch
                  checked={settings.globalKeepAwake}
                  disabled={!caps.supportsWakeLock}
                  onCheckedChange={(v) => void updateSettings({ globalKeepAwake: v })}
                  aria-label="Keep Screen Awake Across Entire Workspace"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-200/60 dark:border-white/10">
              <div className="text-xs text-slate-500">
                Reset remembered per-website embed status overrides ({websites.filter((w) => w.embedStatus !== 'unknown').length} saved)
              </div>
              <Button
                variant="subtle"
                size="sm"
                onClick={() => {
                  websites.forEach((w) => {
                    if (w.embedStatus !== 'unknown') {
                      void updateWebsite(w.id, { embedStatus: 'unknown' });
                    }
                  });
                  pushToast({ title: 'Reset Embed Compatibility Memory' });
                }}
              >
                Reset Overrides
              </Button>
            </div>
          </div>
        </Tabs.Content>

        {/* 5. PRIVACY & SECURITY */}
        <Tabs.Content value="privacy" className="space-y-4 focus:outline-none">
          <div className="liquid-glass rounded-glass-lg p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Privacy & Security Controls
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                SiteDeck contains zero analytics, zero advertising SDKs, and zero server-side
                telemetry. Note that a web PWA cannot act as a system-wide network ad-blocker for
                external websites—use browser content blockers (or Safari Extensions on iOS) for
                network-level ad filtering.
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-200/60 dark:border-white/10">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Strip Referrer on External Navigation
                  </div>
                  <div className="text-xs text-slate-500">
                    Enables <code>rel=&quot;noopener noreferrer&quot;</code> by default so destination sites
                    cannot inspect your launcher origin
                  </div>
                </div>
                <Switch
                  checked={settings.stripReferrerByDefault}
                  onCheckedChange={(v) => void updateSettings({ stripReferrerByDefault: v })}
                  aria-label="Strip Referrer on External Navigation"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200/50 dark:border-white/10">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Restrictive Sandbox on Embedded Frames
                  </div>
                  <div className="text-xs text-slate-500">
                    Applies HTML5 iframe sandbox permissions to prevent top-frame navigation hijacks
                  </div>
                </div>
                <Switch
                  checked={settings.sandboxEmbeddedFrames}
                  onCheckedChange={(v) => void updateSettings({ sandboxEmbeddedFrames: v })}
                  aria-label="Restrictive Sandbox on Embedded Frames"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200/50 dark:border-white/10">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Load Favicons Directly From Target Websites
                  </div>
                  <div className="text-xs text-slate-500">
                    Turn off to render 100% offline local monograms/glyphs with zero icon requests
                  </div>
                </div>
                <Switch
                  checked={settings.probeOriginFavicons}
                  onCheckedChange={(v) => void updateSettings({ probeOriginFavicons: v })}
                  aria-label="Load Favicons Directly From Target Websites"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200/50 dark:border-white/10">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Record Local Launch Activity Log
                  </div>
                  <div className="text-xs text-slate-500">
                    Keep a local timestamp history ({activity.length} entries stored locally)
                  </div>
                </div>
                <Switch
                  checked={settings.recordLaunchHistory}
                  onCheckedChange={(v) => void updateSettings({ recordLaunchHistory: v })}
                  aria-label="Record Local Launch Activity Log"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200/60 dark:border-white/10 flex flex-wrap gap-3">
              <Button variant="glass" onClick={() => void clearActivityHistory()}>
                <RotateCcw className="w-4 h-4" />
                Clear Activity History ({activity.length})
              </Button>
              <Button variant="danger" onClick={() => setConfirmClearAllOpen(true)}>
                <Trash2 className="w-4 h-4" />
                Clear All Local Data…
              </Button>
            </div>
          </div>
        </Tabs.Content>

        {/* 6. STORAGE & BACKUP */}
        <Tabs.Content value="storage" className="space-y-4 focus:outline-none">
          <div className="liquid-glass rounded-glass-lg p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-accent" />
                  IndexedDB Storage & Portability
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {websites.length} websites · {collections.length} collections · {activity.length}{' '}
                  history records
                </p>
              </div>
              {storageEst && (
                <div className="px-3.5 py-2 rounded-2xl bg-slate-900/[0.04] dark:bg-white/[0.06] text-xs font-mono text-slate-700 dark:text-slate-200">
                  Used: {formatBytes(storageEst.usageBytes)}
                  {storageEst.quotaBytes > 0
                    ? ` / ${formatBytes(storageEst.quotaBytes)}`
                    : ''}
                </div>
              )}
            </div>

            {/* Export & Quick Snapshot */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl p-4 bg-white/65 dark:bg-slate-900/55 border border-slate-200/60 dark:border-white/10 space-y-3">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Export Configuration (.json)
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Exports websites, custom icons, collections, and settings. Passwords and browser
                  cookies are never included.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" size="sm" onClick={handleDownloadExport}>
                    <Download className="w-3.5 h-3.5" />
                    Download JSON
                  </Button>
                  <Button variant="glass" size="sm" onClick={() => void handleCopyExportJson()}>
                    Copy JSON
                  </Button>
                </div>
              </div>

              <div className="rounded-2xl p-4 bg-white/65 dark:bg-slate-900/55 border border-slate-200/60 dark:border-white/10 space-y-3">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Instant Local Snapshot
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Save a restore point inside IndexedDB before reorganizing or testing imports.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => void createQuickSnapshot()}
                  >
                    Save Snapshot
                  </Button>
                  <Button
                    variant="subtle"
                    size="sm"
                    disabled={!hasLocalSnapshot}
                    onClick={() => void restoreQuickSnapshot()}
                  >
                    Restore Snapshot
                  </Button>
                </div>
              </div>
            </div>

            {/* Import Configuration */}
            <div className="rounded-2xl p-4 bg-white/65 dark:bg-slate-900/55 border border-slate-200/60 dark:border-white/10 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    Import Configuration (.json)
                  </div>
                  <div className="text-xs text-slate-500">
                    Validated strictly with Zod schemas and safe HTTP/HTTPS URL checks
                  </div>
                </div>

                <div className="inline-flex rounded-full p-1 bg-slate-900/5 dark:bg-white/10 text-xs">
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={cn(
                      'px-3 py-1 rounded-full font-medium transition-colors',
                      importMode === 'merge'
                        ? 'bg-accent text-white'
                        : 'text-slate-600 dark:text-slate-300',
                    )}
                  >
                    Merge (Skip Exact Duplicates)
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={cn(
                      'px-3 py-1 rounded-full font-medium transition-colors',
                      importMode === 'replace'
                        ? 'bg-accent text-white'
                        : 'text-slate-600 dark:text-slate-300',
                    )}
                  >
                    Replace Library
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 h-9 rounded-full bg-accent text-white text-xs font-semibold cursor-pointer hover:brightness-110">
                  <Upload className="w-3.5 h-3.5" />
                  Select JSON Backup File
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileImport}
                    aria-label="Import JSON Backup File"
                    className="sr-only"
                  />
                </label>
                <span className="text-xs text-slate-400">or paste JSON below:</span>
              </div>

              <textarea
                rows={3}
                aria-label="Paste Backup JSON"
                value={importJsonText}
                onChange={(e) => setImportJsonText(e.target.value)}
                placeholder='{"schemaVersion": 2, "app": "SiteDeck", ...}'
                className="w-full p-3 rounded-xl bg-white/85 dark:bg-slate-950/70 border border-slate-200/80 dark:border-white/15 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/50"
              />

              {importError && (
                <p role="alert" className="text-xs text-rose-500 font-medium">
                  {importError}
                </p>
              )}

              <div className="flex justify-end">
                <Button variant="glass" size="sm" onClick={() => void handlePasteImport()}>
                  Validate & Import Pasted JSON
                </Button>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/60 dark:border-white/10 flex flex-wrap justify-between items-center gap-3">
              <div className="text-xs text-slate-500">
                Restore all visual and behavioral settings to factory defaults without deleting your
                saved websites.
              </div>
              <Button variant="subtle" size="sm" onClick={() => setConfirmResetSettingsOpen(true)}>
                Reset Settings Only
              </Button>
            </div>
          </div>
        </Tabs.Content>

        {/* 7. ABOUT & CAPABILITIES */}
        <Tabs.Content value="about" className="space-y-4 focus:outline-none">
          <div className="liquid-glass rounded-glass-lg p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  SiteDeck v1.0.0
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Personal Website-Wrapper Platform & Progressive Web App
                </p>
              </div>
            </div>

            {/* Runtime Browser Capabilities Matrix */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Detected Runtime Platform Capabilities
              </h3>
              <div className="grid sm:grid-cols-2 gap-2">
                {[
                  { label: 'Standalone Web-App Display Mode', ok: caps.isStandalone },
                  { label: 'IndexedDB Structured Storage', ok: caps.supportsIndexedDB },
                  { label: 'Service Worker Offline App Shell', ok: caps.supportsServiceWorker },
                  { label: 'Screen Wake Lock API', ok: caps.supportsWakeLock },
                  { label: 'Media Session Standard', ok: caps.supportsMediaSession },
                  { label: 'Storage Quota Estimation API', ok: caps.supportsStorageEstimate },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/60 dark:bg-slate-900/50 border border-slate-200/60 dark:border-white/10 text-xs"
                  >
                    <span className="text-slate-700 dark:text-slate-200 font-medium">
                      {row.label}
                    </span>
                    {row.ok ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <XCircle className="w-3.5 h-3.5" />
                        Browser Tab / N/A
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/10 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="font-semibold text-slate-900 dark:text-white">
                Transparent Web Platform Architecture
              </div>
              <p>
                As a standards-compliant Web PWA, SiteDeck respects website{' '}
                <code>X-Frame-Options</code> / <code>frame-ancestors</code> headers and browser
                cookie partitioning. Features such as per-entry isolated cookie stores (
                <code>WKWebsiteDataStore</code>), network content rule blockers (
                <code>WKContentRuleListStore</code>), and cross-origin Lock Screen Now Playing
                controls require a native SwiftUI + WKWebView companion, documented in{' '}
                <code>docs/NATIVE-IOS-ROADMAP.md</code>.
              </p>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                Open-Source Licenses & Acknowledgments
              </div>
              <p>
                Built with React, TypeScript, Vite, Tailwind CSS, Radix UI Primitives, Lucide Icons,
                dnd-kit, idb, React Hook Form, Zod, Framer Motion, and Workbox (MIT / Apache-2.0 /
                ISC open-source licenses).
              </p>
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>

      <ConfirmDialog
        open={confirmClearAllOpen}
        onOpenChange={setConfirmClearAllOpen}
        title="Erase Entire Local Workspace?"
        description="This permanently deletes all saved websites, custom icons, collections, snapshots, and activity history stored in this browser. Export a JSON backup first if you want a copy."
        confirmLabel="Erase All Local Data"
        onConfirm={() => void clearAllLocalData()}
      />

      <ConfirmDialog
        open={confirmResetSettingsOpen}
        onOpenChange={setConfirmResetSettingsOpen}
        title="Reset Settings to Factory Defaults?"
        description="Your saved websites and collections will be preserved, while theme, layout, and viewer preferences return to defaults."
        confirmLabel="Reset Settings"
        variant="primary"
        onConfirm={() => void resetSettingsToDefaults()}
      />
    </div>
  );
};
