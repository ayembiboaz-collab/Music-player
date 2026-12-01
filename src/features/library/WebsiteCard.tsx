import React, { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as ContextMenu from '@radix-ui/react-context-menu';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AppWindow,
  Check,
  Copy,
  CopyPlus,
  ExternalLink,
  Folder,
  GripVertical,
  Maximize2,
  MoreHorizontal,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import type { LibraryViewMode, WebsiteEntry } from '../../types/domain';
import { WebsiteIcon } from '../../components/ui/WebsiteIcon';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { cn } from '../../utils/cn';

interface WebsiteCardProps {
  site: WebsiteEntry;
  viewMode: LibraryViewMode;
  sortableEnabled?: boolean;
}

function isOpenedRecently(iso: string | null): boolean {
  if (!iso) return false;
  const diff = Date.now() - new Date(iso).getTime();
  return diff >= 0 && diff < 24 * 60 * 60 * 1000;
}

export const WebsiteCard: React.FC<WebsiteCardProps> = ({
  site,
  viewMode,
  sortableEnabled = false,
}) => {
  const {
    settings,
    collections,
    launchWebsite,
    toggleFavorite,
    duplicateWebsite,
    setEditingWebsite,
    deleteWebsite,
    toggleWebsiteCollection,
    pushToast,
  } = useWorkspace();

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: site.id,
    disabled: !sortableEnabled,
  });

  const sortableStyle: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleRequestDelete = () => {
    if (settings.confirmBeforeDelete) {
      setConfirmDeleteOpen(true);
    } else {
      void deleteWebsite(site.id);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(site.launchUrl || site.url);
      pushToast({ title: 'Copied Launch URL', description: site.launchUrl || site.url });
    } catch {
      pushToast({ title: 'URL', description: site.launchUrl || site.url });
    }
  };

  const recentBadge = settings.showActivityIndicators && isOpenedRecently(site.lastOpenedAt);

  const renderMenuItems = (ItemComp: typeof DropdownMenu.Item | typeof ContextMenu.Item) => (
    <>
      <ItemComp
        onSelect={() => void launchWebsite(site)}
        className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl cursor-pointer outline-none text-slate-700 dark:text-slate-200 focus:bg-accent/15 focus:text-accent"
      >
        <Maximize2 className="w-3.5 h-3.5" />
        Launch ({site.openMode})
      </ItemComp>
      <ItemComp
        onSelect={() => void launchWebsite(site, 'embedded')}
        className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl cursor-pointer outline-none text-slate-700 dark:text-slate-200 focus:bg-accent/15 focus:text-accent"
      >
        <Maximize2 className="w-3.5 h-3.5" />
        Open in Embedded Viewer
      </ItemComp>
      <ItemComp
        onSelect={() => void launchWebsite(site, 'popup')}
        className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl cursor-pointer outline-none text-slate-700 dark:text-slate-200 focus:bg-accent/15 focus:text-accent"
      >
        <AppWindow className="w-3.5 h-3.5" />
        Open as App Window
      </ItemComp>
      <ItemComp
        onSelect={() => void launchWebsite(site, 'new-tab')}
        className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl cursor-pointer outline-none text-slate-700 dark:text-slate-200 focus:bg-accent/15 focus:text-accent"
      >
        <ExternalLink className="w-3.5 h-3.5" />
        Open in New Tab
      </ItemComp>

      <div className="my-1 h-px bg-slate-200/70 dark:bg-white/10" />

      <ItemComp
        onSelect={() => void toggleFavorite(site.id)}
        className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl cursor-pointer outline-none text-slate-700 dark:text-slate-200 focus:bg-accent/15 focus:text-accent"
      >
        <Star
          className={cn(
            'w-3.5 h-3.5',
            site.isFavorite && 'fill-amber-400 text-amber-400',
          )}
        />
        {site.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
      </ItemComp>

      {collections.map((col) => {
        const inCollection = site.collectionIds.includes(col.id);
        return (
          <ItemComp
            key={col.id}
            onSelect={() => void toggleWebsiteCollection(site.id, col.id)}
            className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs rounded-xl cursor-pointer outline-none text-slate-600 dark:text-slate-300 focus:bg-accent/15 focus:text-accent"
          >
            <span className="flex items-center gap-2 truncate">
              <Folder className="w-3.5 h-3.5 shrink-0" style={{ color: col.color }} />
              <span className="truncate">{col.name}</span>
            </span>
            {inCollection && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
          </ItemComp>
        );
      })}

      <div className="my-1 h-px bg-slate-200/70 dark:bg-white/10" />

      <ItemComp
        onSelect={() => setEditingWebsite(site)}
        className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl cursor-pointer outline-none text-slate-700 dark:text-slate-200 focus:bg-accent/15 focus:text-accent"
      >
        <Pencil className="w-3.5 h-3.5" />
        Edit Website…
      </ItemComp>
      <ItemComp
        onSelect={() => void duplicateWebsite(site.id)}
        className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl cursor-pointer outline-none text-slate-700 dark:text-slate-200 focus:bg-accent/15 focus:text-accent"
      >
        <CopyPlus className="w-3.5 h-3.5" />
        Duplicate Entry
      </ItemComp>
      <ItemComp
        onSelect={() => void handleCopyUrl()}
        className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl cursor-pointer outline-none text-slate-700 dark:text-slate-200 focus:bg-accent/15 focus:text-accent"
      >
        <Copy className="w-3.5 h-3.5" />
        Copy Launch URL
      </ItemComp>

      <div className="my-1 h-px bg-slate-200/70 dark:bg-white/10" />

      <ItemComp
        onSelect={handleRequestDelete}
        className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl cursor-pointer outline-none text-rose-600 dark:text-rose-400 focus:bg-rose-500/12"
      >
        <Trash2 className="w-3.5 h-3.5" />
        Delete Website
      </ItemComp>
    </>
  );

  const cardBody =
    viewMode === 'list' ? (
      <div
        ref={setNodeRef}
        style={sortableStyle}
        data-testid={`website-card-${site.id}`}
        className={cn(
          'group relative liquid-glass rounded-2xl p-3 sm:px-4 flex items-center gap-3.5 transition-all duration-150 hover:shadow-glass-float',
          isDragging && 'opacity-60 z-30 scale-[1.01]',
        )}
      >
        {sortableEnabled && (
          <button
            type="button"
            aria-label={`Reorder ${site.name}`}
            {...attributes}
            {...listeners}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing touch-none"
          >
            <GripVertical className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => void launchWebsite(site)}
          className="flex items-center gap-3.5 flex-1 min-w-0 text-left focus:outline-none"
        >
          <WebsiteIcon
            icon={site.icon}
            name={site.name}
            shape={settings.iconStyle}
            probeOriginFavicons={settings.probeOriginFavicons}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900 dark:text-white truncate group-hover:text-accent transition-colors">
                {site.name}
              </span>
              {recentBadge && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 shrink-0">
                  Recent
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {settings.showDomainBadges && <span>{site.domain}</span>}
              {settings.showDescriptions && site.description && (
                <>
                  <span>·</span>
                  <span className="truncate">{site.description}</span>
                </>
              )}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => void toggleFavorite(site.id)}
            aria-label={
              site.isFavorite
                ? `Remove ${site.name} from favorites`
                : `Add ${site.name} to favorites`
            }
            className="p-2 rounded-full text-slate-400 hover:text-amber-400 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
          >
            <Star
              className={cn(
                'w-4 h-4',
                site.isFavorite && 'fill-amber-400 text-amber-400',
              )}
            />
          </button>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${site.name}`}
                className="p-2 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={6}
                className="z-50 min-w-[215px] rounded-2xl liquid-glass-elevated p-1.5 shadow-xl"
              >
                {renderMenuItems(DropdownMenu.Item)}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>
    ) : viewMode === 'compact-grid' ? (
      <div
        ref={setNodeRef}
        style={sortableStyle}
        data-testid={`website-card-${site.id}`}
        className={cn(
          'group relative liquid-glass rounded-2xl p-3 flex flex-col items-center text-center transition-all duration-150 hover:-translate-y-0.5 hover:shadow-glass-float',
          isDragging && 'opacity-60 z-30 scale-105',
        )}
      >
        <div className="absolute top-2 right-2 flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${site.name}`}
                className="p-1 rounded-full bg-white/75 dark:bg-slate-900/75 text-slate-500 hover:text-slate-900 dark:hover:text-white shadow-sm"
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={6}
                className="z-50 min-w-[215px] rounded-2xl liquid-glass-elevated p-1.5 shadow-xl"
              >
                {renderMenuItems(DropdownMenu.Item)}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>

        {site.isFavorite && (
          <Star className="w-3 h-3 fill-amber-400 text-amber-400 absolute top-2.5 left-2.5" />
        )}

        <button
          type="button"
          onClick={() => void launchWebsite(site)}
          className="flex flex-col items-center w-full pt-1 focus:outline-none"
        >
          <WebsiteIcon
            icon={site.icon}
            name={site.name}
            shape={settings.iconStyle}
            probeOriginFavicons={settings.probeOriginFavicons}
            size="md"
          />
          <span className="mt-2.5 text-xs font-semibold text-slate-900 dark:text-white truncate w-full">
            {site.name}
          </span>
          {settings.showDomainBadges && (
            <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate w-full">
              {site.domain}
            </span>
          )}
        </button>
      </div>
    ) : (
      /* Large Grid & Categorized Default Card */
      <div
        ref={setNodeRef}
        style={sortableStyle}
        data-testid={`website-card-${site.id}`}
        className={cn(
          'group relative liquid-glass rounded-glass p-4 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-glass-float overflow-hidden',
          isDragging && 'opacity-60 z-30 scale-[1.03]',
        )}
      >
        {/* Subtle custom accent glow */}
        <div
          className="pointer-events-none absolute -right-8 -top-8 w-24 h-24 rounded-full opacity-15 group-hover:opacity-30 transition-opacity blur-2xl"
          style={{ backgroundColor: site.icon.accentColor }}
        />

        <div className="flex items-start justify-between gap-2 relative z-10">
          <button
            type="button"
            onClick={() => void launchWebsite(site)}
            className="focus:outline-none rounded-2xl"
            aria-label={`Launch ${site.name}`}
          >
            <WebsiteIcon
              icon={site.icon}
              name={site.name}
              shape={settings.iconStyle}
              probeOriginFavicons={settings.probeOriginFavicons}
              size="lg"
              className="group-hover:scale-[1.03] transition-transform duration-200"
            />
          </button>

          <div className="flex items-center gap-0.5">
            {sortableEnabled && (
              <button
                type="button"
                aria-label={`Reorder ${site.name}`}
                {...attributes}
                {...listeners}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing touch-none"
              >
                <GripVertical className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => void toggleFavorite(site.id)}
              aria-label={
                site.isFavorite
                  ? `Remove ${site.name} from favorites`
                  : `Add ${site.name} to favorites`
              }
              className="p-1.5 rounded-full text-slate-400 hover:text-amber-400 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
            >
              <Star
                className={cn(
                  'w-4 h-4',
                  site.isFavorite && 'fill-amber-400 text-amber-400',
                )}
              />
            </button>

            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  aria-label={`Actions for ${site.name}`}
                  className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 min-w-[215px] rounded-2xl liquid-glass-elevated p-1.5 shadow-xl"
                >
                  {renderMenuItems(DropdownMenu.Item)}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void launchWebsite(site)}
          className="mt-3.5 text-left w-full focus:outline-none relative z-10"
        >
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate group-hover:text-accent transition-colors">
              {site.name}
            </h3>
            {recentBadge && (
              <span
                title="Opened within the last 24 hours"
                className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
              />
            )}
          </div>

          {settings.showDomainBadges && (
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {site.domain}
            </p>
          )}

          {settings.showDescriptions && site.description && (
            <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-1.5 leading-relaxed">
              {site.description}
            </p>
          )}
        </button>

        <div className="mt-3 pt-2.5 border-t border-slate-200/50 dark:border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 relative z-10">
          <span className="truncate">{site.category}</span>
          <span className="inline-flex items-center gap-1 font-medium text-accent opacity-85 group-hover:opacity-100">
            Open
            {site.openMode === 'embedded' ? (
              <Maximize2 className="w-3 h-3" />
            ) : (
              <ExternalLink className="w-3 h-3" />
            )}
          </span>
        </div>
      </div>
    );

  return (
    <>
      <ContextMenu.Root>
        <ContextMenu.Trigger asChild>{cardBody}</ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Content className="z-50 min-w-[220px] rounded-2xl liquid-glass-elevated p-1.5 shadow-xl">
            {renderMenuItems(ContextMenu.Item)}
          </ContextMenu.Content>
        </ContextMenu.Portal>
      </ContextMenu.Root>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={`Delete "${site.name}"?`}
        description={`This removes "${site.name}" (${site.domain}) from your local SiteDeck library. Your third-party account on ${site.domain} is unaffected.`}
        confirmLabel="Delete Website"
        onConfirm={() => void deleteWebsite(site.id)}
      />
    </>
  );
};
