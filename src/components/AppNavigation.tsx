import React, { useState } from 'react';
import {
  Clock,
  Command,
  FolderKanban,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Smartphone,
  Star,
  Timer,
} from 'lucide-react';
import { useWorkspace } from '../hooks/useWorkspace';
import type { ActiveNavSection } from '../types/domain';
import { cn } from '../utils/cn';
import { formatCountdown } from '../utils/format';
import { GLYPH_REGISTRY } from './ui/GlyphLibrary';
import { SleepTimerDialog } from './SleepTimerDialog';

export const AppNavigation: React.FC = () => {
  const {
    websites,
    collections,
    settings,
    updateSettings,
    activeNav,
    setActiveNav,
    selectedCollectionId,
    setSelectedCollectionId,
    openAddWizard,
    setIsCommandPaletteOpen,
    setIsInstallGuideOpen,
    setIsCollectionsDialogOpen,
    sleepTimerRemainingSec,
  } = useWorkspace();

  const [sleepDialogOpen, setSleepDialogOpen] = useState(false);

  const collapsed = settings.sidebarCollapsed;
  const favCount = websites.filter((w) => w.isFavorite).length;
  const recentCount = websites.filter((w) => Boolean(w.lastOpenedAt)).length;

  const navItems: Array<{
    id: ActiveNavSection;
    label: string;
    Icon: typeof Layers;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Library', Icon: Layers, badge: websites.length },
    { id: 'favorites', label: 'Favorites', Icon: Star, badge: favCount },
    { id: 'recent', label: 'Recent', Icon: Clock, badge: recentCount },
    { id: 'collections', label: 'Collections', Icon: FolderKanban, badge: collections.length },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  const handleSelectNav = (id: ActiveNavSection) => {
    if (id !== 'collections') {
      setSelectedCollectionId(null);
    }
    setActiveNav(id);
  };

  return (
    <>
      {/* Desktop Inset Floating Liquid Glass Sidebar */}
      <aside
        aria-label="Primary Workspace Navigation"
        className={cn(
          'hidden md:flex flex-col shrink-0 sticky top-4 h-[calc(100dvh-2rem)] my-4 ml-4 rounded-glass-xl liquid-glass transition-all duration-200 z-30',
          collapsed ? 'w-[76px] p-3' : 'w-64 p-4',
        )}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-2 mb-5 px-1">
          <button
            type="button"
            onClick={() => handleSelectNav('dashboard')}
            className="flex items-center gap-2.5 min-w-0 text-left focus:outline-none"
          >
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0 border border-white/30">
              <Layers className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  {settings.workspaceName || 'SiteDeck'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  SiteDeck Workspace
                </div>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => void updateSettings({ sidebarCollapsed: !collapsed })}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Add Website Primary Glass Action */}
        <button
          type="button"
          onClick={() => openAddWizard()}
          className={cn(
            'mb-4 flex items-center justify-center gap-2 rounded-2xl bg-accent text-white font-medium shadow-md shadow-accent/25 hover:brightness-110 active:scale-[0.98] transition-all h-10 border border-white/25',
            collapsed ? 'px-0' : 'px-4 text-sm',
          )}
          title="Add Website (⌘⇧A)"
        >
          <Plus className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Add Website</span>}
        </button>

        {/* Quick Command Trigger */}
        {!collapsed && (
          <button
            type="button"
            onClick={() => setIsCommandPaletteOpen(true)}
            className="mb-4 flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.1] text-xs text-slate-500 dark:text-slate-400 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Command className="w-3.5 h-3.5" />
              Quick Switch…
            </span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/70 dark:bg-slate-800">
              ⌘K
            </kbd>
          </button>
        )}

        {/* Primary Sections */}
        <nav className="space-y-1">
          {navItems.map(({ id, label, Icon, badge }) => {
            const active =
              activeNav === id && (id !== 'collections' || selectedCollectionId === null);
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectNav(id)}
                title={collapsed ? label : undefined}
                className={cn(
                  'w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-medium transition-all',
                  active
                    ? 'bg-accent/15 text-accent font-semibold shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/8 hover:text-slate-900 dark:hover:text-white',
                  collapsed && 'justify-center px-0',
                )}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </span>
                {!collapsed && typeof badge === 'number' && badge > 0 && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-900/6 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Collections Spaces List */}
        {!collapsed && (
          <div className="mt-5 pt-4 border-t border-slate-200/60 dark:border-white/10 flex-1 overflow-y-auto min-h-0">
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Spaces & Collections
              </span>
              <button
                type="button"
                onClick={() => setIsCollectionsDialogOpen(true)}
                className="text-[11px] font-medium text-accent hover:underline"
              >
                Manage
              </button>
            </div>
            <div className="space-y-1">
              {collections.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setIsCollectionsDialogOpen(true)}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs text-slate-500 hover:bg-slate-900/5 dark:hover:bg-white/5"
                >
                  + Create your first collection
                </button>
              ) : (
                collections.map((col) => {
                  const ColIcon = GLYPH_REGISTRY[col.icon] ?? FolderKanban;
                  const count = websites.filter((w) => w.collectionIds.includes(col.id)).length;
                  const isSelected =
                    activeNav === 'collections' && selectedCollectionId === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        setSelectedCollectionId(col.id);
                        setActiveNav('collections');
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors',
                        isSelected
                          ? 'bg-accent/15 text-accent font-semibold'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/8',
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: col.color }}
                        />
                        <ColIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span className="truncate">{col.name}</span>
                      </span>
                      <span className="text-[11px] opacity-65">{count}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Bottom Utility Actions: Sleep Timer + iPhone Install Guide */}
        <div className="mt-auto pt-3 border-t border-slate-200/60 dark:border-white/10 space-y-1.5">
          <button
            type="button"
            onClick={() => setSleepDialogOpen(true)}
            title="Workspace Sleep Timer"
            className={cn(
              'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors',
              sleepTimerRemainingSec !== null
                ? 'bg-accent/15 text-accent'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/8',
              collapsed && 'justify-center px-0',
            )}
          >
            <Timer className="w-4 h-4 shrink-0" />
            {!collapsed && (
              <span className="truncate">
                {sleepTimerRemainingSec !== null
                  ? `Sleep: ${formatCountdown(sleepTimerRemainingSec)}`
                  : 'Sleep Timer'}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsInstallGuideOpen(true)}
            title="iPhone Home Screen Setup"
            className={cn(
              'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/8 transition-colors',
              collapsed && 'justify-center px-0',
            )}
          >
            <Smartphone className="w-4 h-4 shrink-0 text-accent" />
            {!collapsed && <span className="truncate">iPhone App Setup</span>}
          </button>
        </div>
      </aside>

      {/* Mobile / iPhone Floating Liquid Glass Capsule Tab Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 px-3 pb-safe pointer-events-none"
      >
        <div className="mx-auto max-w-md liquid-glass-elevated rounded-full px-2 py-1.5 flex items-center justify-around pointer-events-auto">
          <button
            type="button"
            onClick={() => handleSelectNav('dashboard')}
            className={cn(
              'flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-full px-2.5 transition-colors',
              activeNav === 'dashboard'
                ? 'text-accent font-semibold bg-accent/12'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            <Layers className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">Library</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectNav('favorites')}
            className={cn(
              'flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-full px-2.5 transition-colors',
              activeNav === 'favorites'
                ? 'text-accent font-semibold bg-accent/12'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            <Star className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">Favorites</span>
          </button>

          <button
            type="button"
            onClick={() => openAddWizard()}
            aria-label="Add Website"
            className="flex items-center justify-center w-12 h-12 rounded-full bg-accent text-white shadow-lg shadow-accent/30 active:scale-95 transition-transform border border-white/30"
          >
            <Plus className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={() => handleSelectNav('collections')}
            className={cn(
              'flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-full px-2.5 transition-colors',
              activeNav === 'collections'
                ? 'text-accent font-semibold bg-accent/12'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            <FolderKanban className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">Spaces</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectNav('settings')}
            className={cn(
              'flex flex-col items-center justify-center min-w-[56px] min-h-[44px] rounded-full px-2.5 transition-colors',
              activeNav === 'settings'
                ? 'text-accent font-semibold bg-accent/12'
                : 'text-slate-600 dark:text-slate-300',
            )}
          >
            <Settings className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">Settings</span>
          </button>
        </div>
      </nav>

      <SleepTimerDialog open={sleepDialogOpen} onOpenChange={setSleepDialogOpen} />
    </>
  );
};
