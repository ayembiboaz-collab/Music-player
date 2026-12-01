import React from 'react';
import {
  LayoutGrid,
  Star,
  Clock,
  Layers,
  Settings,
  Plus,
  Smartphone,
  Sun,
  Moon,
  WifiOff,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type { ActiveNavSection, AppSettings, Collection } from '../types/models';
import type { DeviceCapabilities } from '../services/capabilities';
import { cn } from '../utils/cn';
import { GlyphSymbol } from '../components/ui/glyphs';

interface AppShellProps {
  activeSection: ActiveNavSection;
  onSelectSection: (section: ActiveNavSection) => void;
  settings: AppSettings;
  collections: Collection[];
  selectedCollectionId: string | 'all';
  onSelectCollectionFromSidebar: (collectionId: string) => void;
  capabilities: DeviceCapabilities;
  resolvedDark: boolean;
  onToggleQuickTheme: () => void;
  onOpenAddWebsite: () => void;
  onOpenNewCollection: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeSection,
  onSelectSection,
  settings,
  collections,
  selectedCollectionId,
  onSelectCollectionFromSidebar,
  capabilities,
  resolvedDark,
  onToggleQuickTheme,
  onOpenAddWebsite,
  onOpenNewCollection,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  const navItems: { id: ActiveNavSection; label: string; Icon: React.ElementType }[] = [
    { id: 'dashboard', label: 'Library', Icon: LayoutGrid },
    { id: 'favorites', label: 'Favorites', Icon: Star },
    { id: 'recent', label: 'Recent', Icon: Clock },
    { id: 'collections', label: 'Collections', Icon: Layers },
    { id: 'install', label: 'App Setup', Icon: Smartphone },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div className="relative flex min-h-dvh flex-col md:flex-row">
      {/* Ambient Liquid Glass Aurora Background */}
      {settings.ambientBackground && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div
            className="absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full blur-[110px]"
            style={{ background: 'var(--sd-orb-a)' }}
          />
          <div
            className="absolute top-1/3 -right-28 h-[380px] w-[380px] rounded-full blur-[115px]"
            style={{ background: 'var(--sd-orb-b)' }}
          />
          <div
            className="absolute -bottom-24 left-1/3 h-[340px] w-[340px] rounded-full blur-[120px]"
            style={{ background: 'var(--sd-orb-c)' }}
          />
        </div>
      )}

      {/* Desktop Translucent Sidebar */}
      <aside
        aria-label="Primary Sidebar"
        className={cn(
          'liquid-glass sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r border-[var(--sd-glass-border)] p-4 transition-all duration-200 md:flex',
          sidebarCollapsed ? 'w-20' : 'w-64',
        )}
      >
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => onSelectSection('dashboard')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 font-bold text-white shadow-md">
              SD
            </div>
            {!sidebarCollapsed && (
              <div>
                <span className="block text-base font-extrabold tracking-tight">SiteDeck</span>
                <span className="block text-[10px] font-medium text-[var(--sd-text-muted)]">
                  Personal Web Studio
                </span>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-xl p-1.5 text-[var(--sd-text-muted)] hover:bg-black/5 hover:text-[var(--sd-text-primary)] dark:hover:bg-white/10"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenAddWebsite}
          className={cn(
            'mt-5 inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--sd-accent)] py-2.5 text-xs font-semibold text-white shadow-md transition hover:opacity-95',
            sidebarCollapsed ? 'px-2' : 'px-4',
          )}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!sidebarCollapsed && <span>Add Website</span>}
        </button>

        <nav className="mt-5 flex-1 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.Icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-xs font-semibold transition',
                  active
                    ? 'bg-[var(--sd-accent)]/15 text-[var(--sd-accent)]'
                    : 'text-[var(--sd-text-secondary)] hover:bg-black/5 hover:text-[var(--sd-text-primary)] dark:hover:bg-white/5',
                  sidebarCollapsed && 'justify-center px-0',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span>{item.label}</span>}
              </button>
            );
          })}

          {!sidebarCollapsed && collections.length > 0 && (
            <div className="mt-6 border-t border-[var(--sd-glass-border)] pt-4">
              <div className="flex items-center justify-between px-3">
                <span className="text-[10px] font-bold tracking-wider text-[var(--sd-text-muted)] uppercase">
                  Collections
                </span>
                <button
                  type="button"
                  onClick={onOpenNewCollection}
                  aria-label="Create collection"
                  className="rounded p-0.5 text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2 space-y-1">
                {collections.map((col) => {
                  const isActive =
                    activeSection === 'dashboard' && selectedCollectionId === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => onSelectCollectionFromSidebar(col.id)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition',
                        isActive
                          ? 'bg-black/5 font-semibold text-[var(--sd-text-primary)] dark:bg-white/10'
                          : 'text-[var(--sd-text-secondary)] hover:bg-black/5 dark:hover:bg-white/5',
                      )}
                    >
                      <GlyphSymbol
                        glyphId={col.icon}
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: col.color }}
                      />
                      <span className="truncate">{col.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        <div className="mt-auto flex items-center justify-between border-t border-[var(--sd-glass-border)] pt-3">
          {!sidebarCollapsed && (
            <span className="text-[11px] text-[var(--sd-text-muted)]">
              {capabilities.isOnline ? 'Local-First Ready' : 'Offline Shell'}
            </span>
          )}
          <button
            type="button"
            onClick={onToggleQuickTheme}
            aria-label="Toggle light and dark theme"
            className="liquid-glass-pill mx-auto rounded-xl p-2 text-[var(--sd-text-secondary)] hover:text-[var(--sd-text-primary)] md:mx-0"
          >
            {resolvedDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </aside>

      {/* Mobile Top Translucent Header (with Dynamic Island / Notch Safe Area) */}
      <header className="liquid-glass pt-safe sticky top-0 z-30 flex items-center justify-between border-b border-[var(--sd-glass-border)] px-4 pb-3 md:hidden">
        <button
          type="button"
          onClick={() => onSelectSection('dashboard')}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-xs font-bold text-white shadow-sm">
            SD
          </div>
          <span className="text-base font-extrabold tracking-tight">SiteDeck</span>
        </button>

        <div className="flex items-center gap-2">
          {!capabilities.isOnline && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[10px] font-semibold text-amber-400">
              <WifiOff className="h-3 w-3" />
              Offline
            </span>
          )}
          <button
            type="button"
            onClick={onToggleQuickTheme}
            aria-label="Toggle light and dark theme"
            className="liquid-glass-pill rounded-xl p-2 text-[var(--sd-text-secondary)]"
          >
            {resolvedDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenAddWebsite}
            aria-label="Add Website"
            className="inline-flex items-center gap-1 rounded-xl bg-[var(--sd-accent)] px-3 py-2 text-xs font-semibold text-white shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mb-safe-dock flex-1 px-4 py-5 md:mb-0 md:px-8 md:py-7">{children}</main>

      {/* Floating iPhone Bottom Liquid Glass Dock */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="pb-safe fixed inset-x-3 bottom-2 z-30 md:hidden"
      >
        <div className="liquid-glass-elevated flex items-center justify-around rounded-[26px] px-2 py-2">
          {(
            [
              { id: 'dashboard', label: 'Library', Icon: LayoutGrid },
              { id: 'favorites', label: 'Favorites', Icon: Star },
              { id: 'recent', label: 'Recent', Icon: Clock },
              { id: 'collections', label: 'Spaces', Icon: Layers },
              { id: 'settings', label: 'Settings', Icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.Icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={cn(
                  'flex min-w-[56px] flex-col items-center gap-1 rounded-2xl px-2.5 py-1.5 text-[10px] font-semibold transition',
                  active
                    ? 'bg-[var(--sd-accent)]/15 text-[var(--sd-accent)]'
                    : 'text-[var(--sd-text-muted)]',
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
