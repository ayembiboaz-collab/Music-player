import React, { useMemo, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  ArrowUpDown,
  Clock,
  FolderKanban,
  FolderPlus,
  Grid2X2,
  LayoutGrid,
  LayoutList,
  Layers,
  Plus,
  Search,
  Smartphone,
  Star,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import type { LibraryViewMode, SortMode } from '../../types/domain';
import { WebsiteCard } from '../library/WebsiteCard';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { WebsiteIcon } from '../../components/ui/WebsiteIcon';
import { filterAndSortWebsites, groupWebsitesByCategory } from '../../utils/libraryQuery';
import { detectRuntimeCapabilities } from '../../utils/pwa';
import { cn } from '../../utils/cn';

const PAGE_CHUNK_SIZE = 72;

export const DashboardView: React.FC = () => {
  const {
    websites,
    collections,
    settings,
    updateSettings,
    activeNav,
    setActiveNav,
    selectedCollectionId,
    setSelectedCollectionId,
    searchQuery,
    setSearchQuery,
    openAddWizard,
    launchWebsite,
    reorderWebsites,
    setIsInstallGuideOpen,
    setIsCollectionsDialogOpen,
  } = useWorkspace();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const filterKey = `${searchQuery}|${activeNav}|${selectedCollectionId ?? ''}|${selectedCategory}|${settings.defaultSort}`;
  const [pagination, setPagination] = useState<{ key: string; limit: number }>({
    key: filterKey,
    limit: PAGE_CHUNK_SIZE,
  });
  const visibleLimit = pagination.key === filterKey ? pagination.limit : PAGE_CHUNK_SIZE;

  const caps = useMemo(() => detectRuntimeCapabilities(), []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const activeCollection = useMemo(
    () => collections.find((c) => c.id === selectedCollectionId) ?? null,
    [collections, selectedCollectionId],
  );

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    websites.forEach((w) => {
      if (w.category) set.add(w.category);
    });
    return Array.from(set);
  }, [websites]);

  const filteredWebsites = useMemo(
    () =>
      filterAndSortWebsites(websites, {
        searchQuery,
        collectionId: activeNav === 'collections' ? selectedCollectionId : null,
        category: selectedCategory,
        favoritesOnly: activeNav === 'favorites',
        recentOnly: activeNav === 'recent',
        sortMode: activeNav === 'recent' ? 'recent-opened' : settings.defaultSort,
        groupFavoritesFirst: settings.groupFavoritesFirst,
      }),
    [
      websites,
      searchQuery,
      activeNav,
      selectedCollectionId,
      selectedCategory,
      settings.defaultSort,
      settings.groupFavoritesFirst,
    ],
  );

  const displayedWebsites = useMemo(
    () => filteredWebsites.slice(0, visibleLimit),
    [filteredWebsites, visibleLimit],
  );

  const favoritesShelf = useMemo(
    () => websites.filter((w) => w.isFavorite).slice(0, 8),
    [websites],
  );

  const recentShelf = useMemo(
    () =>
      websites
        .filter((w) => Boolean(w.lastOpenedAt))
        .sort((a, b) => (b.lastOpenedAt || '').localeCompare(a.lastOpenedAt || ''))
        .slice(0, 6),
    [websites],
  );

  const sortableEnabled =
    activeNav === 'dashboard' &&
    settings.defaultSort === 'manual' &&
    !searchQuery.trim() &&
    selectedCategory === 'All' &&
    settings.viewMode !== 'categorized';

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = websites.findIndex((w) => w.id === active.id);
    const newIndex = websites.findIndex((w) => w.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const reordered = arrayMove(websites, oldIndex, newIndex);
    void reorderWebsites(reordered.map((w) => w.id));
  };

  const viewHeading =
    activeNav === 'favorites'
      ? 'Favorite Web Apps'
      : activeNav === 'recent'
        ? 'Recently Opened'
        : activeNav === 'collections'
          ? activeCollection
            ? activeCollection.name
            : 'Spaces & Collections'
          : settings.workspaceName || 'Personal Deck';

  const viewSubtitle =
    activeNav === 'favorites'
      ? 'Pinned web apps for 1-tap access'
      : activeNav === 'recent'
        ? 'Jump right back into websites you launched recently'
        : activeNav === 'collections' && activeCollection
          ? activeCollection.description || 'Collection workspace'
          : `${websites.length} saved ${websites.length === 1 ? 'website' : 'websites'} · Local-first library`;

  return (
    <div className="space-y-6 pb-safe-nav md:pb-10">
      {/* Top Bar: Greeting + Search + Quick Add */}
      <header className="pt-safe flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {viewHeading}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {viewSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search websites"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search apps, domains, or notes…"
              className="w-full h-10 pl-10 pr-9 rounded-full liquid-glass-pill text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-accent/50"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <Button
            variant="primary"
            onClick={() => openAddWizard()}
            className="shrink-0 hidden sm:inline-flex"
          >
            <Plus className="w-4 h-4" />
            Add Website
          </Button>
        </div>
      </header>

      {/* Optional iPhone / Standalone Welcome & Setup Banner */}
      {activeNav === 'dashboard' &&
        settings.showInstallBanner &&
        !caps.isStandalone &&
        !searchQuery && (
          <div className="liquid-glass rounded-glass-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-accent">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="text-xs sm:text-sm">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Install SiteDeck as a Home Screen App:
                </span>{' '}
                <span className="text-slate-600 dark:text-slate-300">
                  Use Safari’s Share → Add to Home Screen on iPhone, or install as a desktop PWA for
                  fullscreen chrome-free launching.
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <Button variant="glass" size="sm" onClick={() => setIsInstallGuideOpen(true)}>
                Setup Guide
              </Button>
              <button
                type="button"
                aria-label="Dismiss install banner"
                onClick={() => void updateSettings({ showInstallBanner: false })}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      {/* Collections Overview Strip when in Collections section */}
      {activeNav === 'collections' && (
        <section aria-label="Collections Selector" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Your Spaces
            </span>
            <Button
              variant="glass"
              size="sm"
              onClick={() => setIsCollectionsDialogOpen(true)}
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Manage Collections
            </Button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCollectionId(null)}
              className={cn(
                'px-3.5 py-2 rounded-2xl text-xs font-medium shrink-0 transition-all',
                selectedCollectionId === null
                  ? 'bg-accent text-white shadow-sm'
                  : 'liquid-glass-pill text-slate-600 dark:text-slate-300',
              )}
            >
              All Spaces ({websites.length})
            </button>
            {collections.map((col) => {
              const count = websites.filter((w) => w.collectionIds.includes(col.id)).length;
              const active = selectedCollectionId === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setSelectedCollectionId(col.id)}
                  className={cn(
                    'px-3.5 py-2 rounded-2xl text-xs font-medium shrink-0 transition-all flex items-center gap-2',
                    active
                      ? 'bg-accent text-white shadow-sm'
                      : 'liquid-glass-pill text-slate-700 dark:text-slate-200',
                  )}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: active ? '#fff' : col.color }}
                  />
                  <span>{col.name}</span>
                  <span className="opacity-70">({count})</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Quick Dock: Favorites & Recently Opened (shown on main Dashboard when unfiltered) */}
      {activeNav === 'dashboard' &&
        !searchQuery.trim() &&
        selectedCategory === 'All' &&
        (favoritesShelf.length > 0 || recentShelf.length > 0) && (
          <div className="grid lg:grid-cols-2 gap-4">
            {favoritesShelf.length > 0 && (
              <section
                aria-label="Quick Favorites Dock"
                className="liquid-glass rounded-glass-lg p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    Pinned Favorites
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveNav('favorites')}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    View all
                  </button>
                </div>
                <div className="flex items-center gap-3 overflow-x-auto pb-1">
                  {favoritesShelf.map((site) => (
                    <button
                      key={site.id}
                      type="button"
                      onClick={() => void launchWebsite(site)}
                      className="flex flex-col items-center gap-1.5 w-16 shrink-0 group focus:outline-none"
                    >
                      <WebsiteIcon
                        icon={site.icon}
                        name={site.name}
                        shape={settings.iconStyle}
                        probeOriginFavicons={settings.probeOriginFavicons}
                        size="md"
                        className="group-hover:scale-105 transition-transform"
                      />
                      <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate w-full text-center">
                        {site.name}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {recentShelf.length > 0 && (
              <section
                aria-label="Recently Opened Strip"
                className="liquid-glass rounded-glass-lg p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-accent" />
                    Recently Opened
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveNav('recent')}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    History
                  </button>
                </div>
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {recentShelf.map((site) => (
                    <button
                      key={site.id}
                      type="button"
                      onClick={() => void launchWebsite(site)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-white/60 dark:bg-slate-900/50 border border-slate-200/60 dark:border-white/10 hover:border-accent/50 shrink-0 transition-colors text-left"
                    >
                      <WebsiteIcon
                        icon={site.icon}
                        name={site.name}
                        shape={settings.iconStyle}
                        probeOriginFavicons={settings.probeOriginFavicons}
                        size="sm"
                      />
                      <div className="max-w-[110px]">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {site.name}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">{site.domain}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

      {/* Library Controls Toolbar: Category Pills + Sort + Display View Switcher */}
      {websites.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition-all',
                  selectedCategory === cat
                    ? 'bg-accent text-white shadow-sm'
                    : 'liquid-glass-pill text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white',
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Sort + Layout View Controls */}
          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <div className="relative inline-flex items-center">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <select
                aria-label="Sort library"
                value={settings.defaultSort}
                onChange={(e) => void updateSettings({ defaultSort: e.target.value as SortMode })}
                className="h-9 pl-8 pr-3 rounded-full liquid-glass-pill text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-accent/50"
              >
                <option value="manual">Manual Order (Drag)</option>
                <option value="alphabetical">Alphabetical (A–Z)</option>
                <option value="recent-opened">Recently Opened</option>
                <option value="recent-added">Recently Added</option>
                <option value="most-used">Most Launched</option>
              </select>
            </div>

            <div
              role="group"
              aria-label="Library display mode"
              className="inline-flex items-center p-1 rounded-full liquid-glass-pill"
            >
              {(
                [
                  { id: 'large-grid', label: 'Large Grid', Icon: LayoutGrid },
                  { id: 'compact-grid', label: 'Compact Grid', Icon: Grid2X2 },
                  { id: 'list', label: 'List View', Icon: LayoutList },
                  { id: 'categorized', label: 'Categorized', Icon: Layers },
                ] as Array<{ id: LibraryViewMode; label: string; Icon: typeof LayoutGrid }>
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={settings.viewMode === id}
                  onClick={() => void updateSettings({ viewMode: id })}
                  className={cn(
                    'p-1.5 rounded-full transition-colors',
                    settings.viewMode === id
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
                  )}
                >
                  <Icon className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Website Library Surface */}
      {websites.length === 0 ? (
        <EmptyState
          title="Your Personal Web-App Library Is Empty"
          description="Add any website—Spotify, YouTube, Gmail, ChatGPT, Notion, internal dashboards, or custom tools—and give each its own icon, collection, and app-like launcher."
          primaryLabel="Add Your First Website"
          onPrimaryAction={() => openAddWizard()}
          secondaryLabel="Manage Collections"
          onSecondaryAction={() => setIsCollectionsDialogOpen(true)}
        />
      ) : filteredWebsites.length === 0 ? (
        <EmptyState
          title="No Matching Websites Found"
          description={
            searchQuery
              ? `Nothing in your library matched "${searchQuery}". Try clearing your search or adding it as a new website.`
              : activeNav === 'favorites'
                ? 'Tap the star icon on any website card to pin it to Favorites.'
                : activeNav === 'recent'
                  ? 'Websites you open will appear here automatically.'
                  : 'No websites match the active collection or category filter.'
          }
          primaryLabel="Add Website"
          onPrimaryAction={() => openAddWizard()}
          secondaryLabel={
            searchQuery || selectedCategory !== 'All' ? 'Clear Filters' : undefined
          }
          onSecondaryAction={
            searchQuery || selectedCategory !== 'All'
              ? () => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }
              : undefined
          }
        />
      ) : settings.viewMode === 'categorized' ? (
        <div className="space-y-7">
          {groupWebsitesByCategory(displayedWebsites).map(({ category, items }) => (
            <section key={category} className="space-y-3">
              <div className="flex items-center gap-2">
                <FolderKanban className="w-4 h-4 text-accent" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  {category}
                </h2>
                <span className="text-xs text-slate-400">({items.length})</span>
              </div>
              <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {items.map((site) => (
                  <WebsiteCard key={site.id} site={site} viewMode="large-grid" />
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
            items={displayedWebsites.map((s) => s.id)}
            strategy={
              settings.viewMode === 'list' ? verticalListSortingStrategy : rectSortingStrategy
            }
          >
            <div
              className={cn(
                settings.viewMode === 'list' && 'space-y-2.5',
                settings.viewMode === 'compact-grid' &&
                  'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3',
                settings.viewMode === 'large-grid' &&
                  'grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4',
              )}
            >
              {displayedWebsites.map((site) => (
                <WebsiteCard
                  key={site.id}
                  site={site}
                  viewMode={settings.viewMode}
                  sortableEnabled={sortableEnabled}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Progressive "Load More" for huge 100+ libraries */}
      {filteredWebsites.length > visibleLimit && (
        <div className="flex justify-center pt-4">
          <Button
            variant="glass"
            size="lg"
            onClick={() =>
              setPagination({ key: filterKey, limit: visibleLimit + PAGE_CHUNK_SIZE })
            }
          >
            Show More ({filteredWebsites.length - visibleLimit} remaining)
          </Button>
        </div>
      )}
    </div>
  );
};
