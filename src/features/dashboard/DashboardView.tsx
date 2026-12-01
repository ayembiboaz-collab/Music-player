import React from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import {
  Search,
  Plus,
  LayoutGrid,
  Grid3X3,
  List,
  FolderKanban,
  Star,
  Clock,
  Smartphone,
  Sparkles,
  X,
  Pencil,
} from 'lucide-react';
import type {
  ActiveNavSection,
  AppSettings,
  Collection,
  LibraryViewMode,
  SortOrder,
  WebsiteCategory,
  WebsiteEntry,
} from '../../types/models';
import type { DeviceCapabilities } from '../../services/capabilities';
import { CATEGORY_LABELS, filterAndSortWebsites } from '../../utils/library';
import { WebsiteCard } from '../library/WebsiteCard';
import { WebsiteIcon } from '../../components/ui/WebsiteIcon';
import { GlyphSymbol } from '../../components/ui/glyphs';
import { cn, formatRelativeTime } from '../../utils/cn';

interface DashboardViewProps {
  activeSection: ActiveNavSection;
  websites: WebsiteEntry[];
  collections: Collection[];
  settings: AppSettings;
  capabilities: DeviceCapabilities;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  selectedCategory: WebsiteCategory | 'all';
  onSelectedCategoryChange: (c: WebsiteCategory | 'all') => void;
  selectedCollectionId: string | 'all';
  onSelectedCollectionChange: (id: string | 'all') => void;
  sortOrder: SortOrder;
  onSortOrderChange: (order: SortOrder) => void;
  viewMode: LibraryViewMode;
  onViewModeChange: (mode: LibraryViewMode) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onOpenAddWebsite: () => void;
  onOpenCreateCollection: () => void;
  onEditCollection: (col: Collection) => void;
  onOpenInstallGuide: () => void;
  onDismissInstallBanner: () => void;
  onLaunch: (entry: WebsiteEntry) => void;
  onLaunchNewTab: (entry: WebsiteEntry) => void;
  onOpenInViewer: (entry: WebsiteEntry) => void;
  onToggleFavorite: (entry: WebsiteEntry) => void;
  onEditWebsite: (entry: WebsiteEntry) => void;
  onDuplicateWebsite: (entry: WebsiteEntry) => void;
  onDeleteWebsite: (entry: WebsiteEntry) => void;
  onReorderWebsites: (nextOrdered: WebsiteEntry[]) => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeSection,
  websites,
  collections,
  settings,
  capabilities,
  searchQuery,
  onSearchQueryChange,
  selectedCategory,
  onSelectedCategoryChange,
  selectedCollectionId,
  onSelectedCollectionChange,
  sortOrder,
  onSortOrderChange,
  viewMode,
  onViewModeChange,
  searchInputRef,
  onOpenAddWebsite,
  onOpenCreateCollection,
  onEditCollection,
  onOpenInstallGuide,
  onDismissInstallBanner,
  onLaunch,
  onLaunchNewTab,
  onOpenInViewer,
  onToggleFavorite,
  onEditWebsite,
  onDuplicateWebsite,
  onDeleteWebsite,
  onReorderWebsites,
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const isFavoritesPage = activeSection === 'favorites';
  const isRecentPage = activeSection === 'recent';
  const isCollectionsPage = activeSection === 'collections';

  const filteredWebsites = React.useMemo(
    () =>
      filterAndSortWebsites(websites, {
        query: searchQuery,
        category: selectedCategory,
        collectionId: selectedCollectionId,
        favoritesOnly: isFavoritesPage,
        recentOnly: isRecentPage,
        sortOrder: isRecentPage ? 'recent-opened' : sortOrder,
      }),
    [
      websites,
      searchQuery,
      selectedCategory,
      selectedCollectionId,
      isFavoritesPage,
      isRecentPage,
      sortOrder,
    ],
  );

  const favoriteSpotlight = React.useMemo(
    () => websites.filter((w) => w.isFavorite).slice(0, 8),
    [websites],
  );

  const recentSpotlight = React.useMemo(
    () =>
      websites
        .filter((w) => Boolean(w.lastOpenedAt))
        .sort((a, b) => (b.lastOpenedAt ?? '').localeCompare(a.lastOpenedAt ?? ''))
        .slice(0, 6),
    [websites],
  );

  const activeCollection =
    selectedCollectionId !== 'all'
      ? collections.find((c) => c.id === selectedCollectionId)
      : undefined;

  // Enable drag-and-drop sorting when viewing unfiltered manual order
  const sortableEnabled =
    sortOrder === 'manual' &&
    !searchQuery.trim() &&
    selectedCategory === 'all' &&
    selectedCollectionId === 'all' &&
    activeSection === 'dashboard' &&
    viewMode !== 'categorized';

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = websites.findIndex((w) => w.id === active.id);
    const newIndex = websites.findIndex((w) => w.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(websites, oldIndex, newIndex);
    void onReorderWebsites(reordered);
  };

  const availableCategories = React.useMemo(() => {
    const present = new Set(websites.map((w) => w.category));
    return (Object.keys(CATEGORY_LABELS) as WebsiteCategory[]).filter((c) => present.has(c));
  }, [websites]);

  const groupedByCategory = React.useMemo(() => {
    const map = new Map<WebsiteCategory, WebsiteEntry[]>();
    for (const site of filteredWebsites) {
      const bucket = map.get(site.category) ?? [];
      bucket.push(site);
      map.set(site.category, bucket);
    }
    return Array.from(map.entries());
  }, [filteredWebsites]);

  const showSpotlightSections =
    activeSection === 'dashboard' &&
    !searchQuery.trim() &&
    selectedCategory === 'all' &&
    selectedCollectionId === 'all';

  return (
    <div className="space-y-6">
      {/* Optional Welcome Hero Banner */}
      {activeSection === 'dashboard' && settings.showWelcomeBanner && (
        <section className="liquid-glass relative overflow-hidden rounded-[30px] p-5 sm:p-7">
          <div className="pointer-events-none absolute -top-20 right-0 h-56 w-56 rounded-full bg-[var(--sd-accent)]/15 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sd-accent)]/15 px-3 py-1 text-[11px] font-semibold text-[var(--sd-accent)]">
                <Sparkles className="h-3 w-3" />
                Personal Web-App Studio
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                {settings.workspaceName}
              </h1>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-[var(--sd-text-secondary)] sm:text-sm">
                Launch any website in a clean app-style experience, organize collections, and keep
                everything privately on your device.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="liquid-glass-pill flex items-center gap-4 rounded-2xl px-4 py-2.5 text-xs">
                <div>
                  <span className="block font-bold text-base text-[var(--sd-text-primary)]">
                    {websites.length}
                  </span>
                  <span className="text-[var(--sd-text-muted)]">Apps</span>
                </div>
                <div className="h-6 w-px bg-[var(--sd-glass-border)]" />
                <div>
                  <span className="block font-bold text-base text-[var(--sd-text-primary)]">
                    {collections.length}
                  </span>
                  <span className="text-[var(--sd-text-muted)]">Collections</span>
                </div>
                <div className="h-6 w-px bg-[var(--sd-glass-border)]" />
                <div>
                  <span className="block font-bold text-base text-[var(--sd-text-primary)]">
                    {favoriteSpotlight.length}
                  </span>
                  <span className="text-[var(--sd-text-muted)]">Favorites</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenAddWebsite}
                className="inline-flex items-center gap-2 rounded-2xl bg-[var(--sd-accent)] px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-95"
              >
                <Plus className="h-4 w-4" />
                Add Website
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Standalone / iPhone Home Screen Setup Banner */}
      {activeSection === 'dashboard' &&
        settings.showInstallBanner &&
        !capabilities.isStandalone && (
          <div className="liquid-glass flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs">
            <button
              type="button"
              onClick={onOpenInstallGuide}
              className="flex items-center gap-3 text-left"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                <Smartphone className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold text-[var(--sd-text-primary)]">
                  Use SiteDeck as a Fullscreen iPhone or Desktop App
                </p>
                <p className="text-[var(--sd-text-secondary)]">
                  Tap for Safari “Add to Home Screen” & desktop PWA installation steps →
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={onDismissInstallBanner}
              aria-label="Dismiss install tip"
              className="rounded-lg p-1.5 text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

      {/* Collections Management Header when in Collections Section */}
      {isCollectionsPage && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Collections</h1>
              <p className="text-xs text-[var(--sd-text-secondary)]">
                Organize saved websites into focused workspaces.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCreateCollection}
              className="inline-flex items-center gap-2 rounded-2xl bg-[var(--sd-accent)] px-4 py-2.5 text-xs font-semibold text-white shadow-sm"
            >
              <Plus className="h-4 w-4" />
              New Collection
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((col) => {
              const count = websites.filter((w) => w.collectionIds.includes(col.id)).length;
              const isSelected = selectedCollectionId === col.id;
              return (
                <div
                  key={col.id}
                  className={cn(
                    'liquid-glass flex items-center justify-between gap-3 rounded-2xl p-4 transition',
                    isSelected && 'ring-2 ring-[var(--sd-accent)]',
                  )}
                >
                  <button
                    type="button"
                    onClick={() =>
                      onSelectedCollectionChange(isSelected ? 'all' : col.id)
                    }
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-slate-950 shadow-sm"
                      style={{ backgroundColor: col.color }}
                    >
                      <GlyphSymbol glyphId={col.icon} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold">{col.name}</h3>
                      <p className="truncate text-xs text-[var(--sd-text-muted)]">
                        {count} {count === 1 ? 'website' : 'websites'}
                        {col.description ? ` · ${col.description}` : ''}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditCollection(col)}
                    aria-label={`Edit collection ${col.name}`}
                    className="liquid-glass-pill rounded-xl p-2 text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Section Title for Favorites / Recent */}
      {(isFavoritesPage || isRecentPage) && (
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {isFavoritesPage ? 'Favorites' : 'Recently Opened'}
            </h1>
            <p className="text-xs text-[var(--sd-text-secondary)]">
              {isFavoritesPage
                ? 'Your starred websites for instant one-tap access.'
                : 'Websites ordered by your most recent launch activity.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddWebsite}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[var(--sd-accent)] px-4 py-2.5 text-xs font-semibold text-white shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Add Website
          </button>
        </div>
      )}

      {/* Spotlight Rows (Favorites & Recently Opened on Main Dashboard) */}
      {showSpotlightSections && settings.showRecentSection && recentSpotlight.length > 0 && (
        <section aria-label="Recently Opened Spotlight">
          <div className="mb-2.5 flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--sd-accent)]" />
            <h2 className="text-sm font-bold tracking-tight">Recently Opened</h2>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {recentSpotlight.map((site) => (
              <button
                key={site.id}
                type="button"
                onClick={() => onLaunch(site)}
                className="liquid-glass flex min-w-[205px] shrink-0 items-center gap-3 rounded-2xl p-3 text-left transition hover:-translate-y-0.5"
              >
                <WebsiteIcon
                  name={site.name}
                  url={site.url}
                  iconType={site.iconType}
                  iconUrl={site.iconUrl}
                  customIconDataUrl={site.customIconDataUrl}
                  iconMonogram={site.iconMonogram}
                  iconGlyph={site.iconGlyph}
                  iconBackground={site.iconBackground}
                  accentColor={site.accentColor}
                  size="sm"
                  shape={settings.iconShape}
                  fetchRemoteFavicons={settings.fetchRemoteFavicons}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{site.name}</p>
                  <p className="truncate text-[11px] text-[var(--sd-text-muted)]">
                    {formatRelativeTime(site.lastOpenedAt)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {showSpotlightSections && settings.showFavoritesSection && favoriteSpotlight.length > 0 && (
        <section aria-label="Favorites Dock">
          <div className="mb-2.5 flex items-center gap-2">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <h2 className="text-sm font-bold tracking-tight">Pinned Favorites</h2>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
            {favoriteSpotlight.map((site) => (
              <button
                key={site.id}
                type="button"
                onClick={() => onLaunch(site)}
                className="liquid-glass flex items-center gap-2.5 rounded-2xl p-2.5 text-left transition hover:-translate-y-0.5"
              >
                <WebsiteIcon
                  name={site.name}
                  url={site.url}
                  iconType={site.iconType}
                  iconUrl={site.iconUrl}
                  customIconDataUrl={site.customIconDataUrl}
                  iconMonogram={site.iconMonogram}
                  iconGlyph={site.iconGlyph}
                  iconBackground={site.iconBackground}
                  accentColor={site.accentColor}
                  size="sm"
                  shape={settings.iconShape}
                  fetchRemoteFavicons={settings.fetchRemoteFavicons}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{site.name}</p>
                  <p className="truncate text-[10px] text-[var(--sd-text-muted)]">{site.domain}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Search, Filter & Display Toolbar */}
      <section aria-label="Library Controls" className="space-y-3">
        <div className="liquid-glass flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--sd-text-muted)]" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search websites, domains, notes... (Press /)"
              aria-label="Search websites"
              className="w-full rounded-xl border border-transparent bg-black/[0.04] py-2 pr-8 pl-10 text-sm text-[var(--sd-text-primary)] placeholder:text-[var(--sd-text-muted)] focus:border-[var(--sd-accent)] focus:outline-none dark:bg-white/[0.06]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Sort Selector */}
          {!isRecentPage && (
            <select
              aria-label="Sort websites"
              value={sortOrder}
              onChange={(e) => onSortOrderChange(e.target.value as SortOrder)}
              className="rounded-xl border border-[var(--sd-glass-border)] bg-[var(--sd-bg-primary)] px-3 py-2 text-xs font-semibold text-[var(--sd-text-primary)] focus:border-[var(--sd-accent)] focus:outline-none"
            >
              <option value="manual">Manual Order</option>
              <option value="alphabetical">Alphabetical (A–Z)</option>
              <option value="recent-opened">Recently Opened</option>
              <option value="recent-added">Recently Added</option>
            </select>
          )}

          {/* View Switcher (4 modes) */}
          <div
            role="group"
            aria-label="Library display modes"
            className="flex items-center gap-1 self-end rounded-xl bg-black/[0.04] p-1 sm:self-auto dark:bg-white/[0.06]"
          >
            {(
              [
                { id: 'large-grid', label: 'Large Grid', Icon: LayoutGrid },
                { id: 'compact-grid', label: 'Compact Grid', Icon: Grid3X3 },
                { id: 'list', label: 'List View', Icon: List },
                { id: 'categorized', label: 'Categorized', Icon: FolderKanban },
              ] as const
            ).map((m) => {
              const Icon = m.Icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  title={m.label}
                  aria-label={m.label}
                  aria-pressed={viewMode === m.id}
                  onClick={() => onViewModeChange(m.id)}
                  className={cn(
                    'rounded-lg p-1.5 transition',
                    viewMode === m.id
                      ? 'bg-[var(--sd-accent)] text-white shadow-sm'
                      : 'text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)]',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Collection & Category Filter Pills */}
        {(collections.length > 0 || availableCategories.length > 0) && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                onSelectedCollectionChange('all');
                onSelectedCategoryChange('all');
              }}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                selectedCollectionId === 'all' && selectedCategory === 'all'
                  ? 'bg-[var(--sd-accent)] text-white shadow-sm'
                  : 'liquid-glass-pill text-[var(--sd-text-secondary)] hover:text-[var(--sd-text-primary)]',
              )}
            >
              All ({websites.length})
            </button>

            {collections.map((col) => {
              const active = selectedCollectionId === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => onSelectedCollectionChange(active ? 'all' : col.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                    active
                      ? 'bg-[var(--sd-accent)] text-white shadow-sm'
                      : 'liquid-glass-pill text-[var(--sd-text-secondary)] hover:text-[var(--sd-text-primary)]',
                  )}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: active ? '#ffffff' : col.color }}
                  />
                  {col.name}
                </button>
              );
            })}

            {availableCategories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectedCategoryChange(active ? 'all' : cat)}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition',
                    active
                      ? 'bg-indigo-500 text-white shadow-sm'
                      : 'liquid-glass-pill text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)]',
                  )}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Collection Banner */}
      {activeCollection && (
        <div className="liquid-glass flex items-center justify-between rounded-2xl px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: activeCollection.color }}
            />
            <span className="font-bold text-sm">{activeCollection.name}</span>
            {activeCollection.description && (
              <span className="text-[var(--sd-text-muted)]">· {activeCollection.description}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onSelectedCollectionChange('all')}
            className="font-semibold text-[var(--sd-accent)]"
          >
            Show All
          </button>
        </div>
      )}

      {/* Main Website Library Listing */}
      {filteredWebsites.length === 0 ? (
        <div className="liquid-glass flex flex-col items-center justify-center rounded-[30px] px-6 py-14 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[var(--sd-accent)]/15 text-[var(--sd-accent)]">
            <LayoutGrid className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-lg font-bold">
            {websites.length === 0
              ? 'Your SiteDeck Library Is Ready'
              : 'No Matching Websites Found'}
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--sd-text-secondary)] sm:text-sm">
            {websites.length === 0
              ? 'Add any website URL—Spotify, YouTube, ChatGPT, dashboards, or personal web apps—customize its icon, and launch it anytime.'
              : 'Try adjusting your search query, category filter, or selected collection.'}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {websites.length === 0 ? (
              <button
                type="button"
                onClick={onOpenAddWebsite}
                className="inline-flex items-center gap-2 rounded-2xl bg-[var(--sd-accent)] px-5 py-3 text-sm font-semibold text-white shadow-md"
              >
                <Plus className="h-4 w-4" />
                Add Your First Website
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSearchQueryChange('');
                  onSelectedCategoryChange('all');
                  onSelectedCollectionChange('all');
                }}
                className="liquid-glass-pill rounded-2xl px-5 py-2.5 text-xs font-semibold"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'categorized' ? (
        <div className="space-y-7">
          {groupedByCategory.map(([cat, items]) => (
            <section key={cat} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold tracking-wide text-[var(--sd-text-secondary)] uppercase">
                  {CATEGORY_LABELS[cat]} ({items.length})
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map((entry) => (
                  <WebsiteCard
                    key={entry.id}
                    entry={entry}
                    viewMode="large-grid"
                    settings={settings}
                    sortableEnabled={false}
                    onLaunch={onLaunch}
                    onLaunchNewTab={onLaunchNewTab}
                    onOpenInViewer={onOpenInViewer}
                    onToggleFavorite={onToggleFavorite}
                    onEdit={onEditWebsite}
                    onDuplicate={onDuplicateWebsite}
                    onDelete={onDeleteWebsite}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={filteredWebsites.map((w) => w.id)}
            strategy={
              viewMode === 'list' ? verticalListSortingStrategy : rectSortingStrategy
            }
          >
            <div
              className={cn(
                viewMode === 'large-grid' &&
                  'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
                viewMode === 'compact-grid' &&
                  'grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8',
                viewMode === 'list' && 'flex flex-col gap-2.5',
              )}
            >
              {filteredWebsites.map((entry) => (
                <WebsiteCard
                  key={entry.id}
                  entry={entry}
                  viewMode={viewMode}
                  settings={settings}
                  sortableEnabled={sortableEnabled}
                  onLaunch={onLaunch}
                  onLaunchNewTab={onLaunchNewTab}
                  onOpenInViewer={onOpenInViewer}
                  onToggleFavorite={onToggleFavorite}
                  onEdit={onEditWebsite}
                  onDuplicate={onDuplicateWebsite}
                  onDelete={onDeleteWebsite}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
};
