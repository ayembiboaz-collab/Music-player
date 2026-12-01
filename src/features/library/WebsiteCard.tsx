import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Star,
  MoreHorizontal,
  ExternalLink,
  Pencil,
  Copy,
  Trash2,
  GripVertical,
  Clock,
  AppWindow,
} from 'lucide-react';
import type { AppSettings, LibraryViewMode, WebsiteEntry } from '../../types/models';
import { WebsiteIcon } from '../../components/ui/WebsiteIcon';
import { cn, formatRelativeTime } from '../../utils/cn';

interface WebsiteCardProps {
  entry: WebsiteEntry;
  viewMode: LibraryViewMode;
  settings: AppSettings;
  sortableEnabled: boolean;
  onLaunch: (entry: WebsiteEntry) => void;
  onLaunchNewTab: (entry: WebsiteEntry) => void;
  onOpenInViewer: (entry: WebsiteEntry) => void;
  onToggleFavorite: (entry: WebsiteEntry) => void;
  onEdit: (entry: WebsiteEntry) => void;
  onDuplicate: (entry: WebsiteEntry) => void;
  onDelete: (entry: WebsiteEntry) => void;
}

export const WebsiteCard: React.FC<WebsiteCardProps> = ({
  entry,
  viewMode,
  settings,
  sortableEnabled,
  onLaunch,
  onLaunchNewTab,
  onOpenInViewer,
  onToggleFavorite,
  onEdit,
  onDuplicate,
  onDelete,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: entry.id,
    disabled: !sortableEnabled,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : undefined,
  };

  const hasOpenedBefore = Boolean(entry.lastOpenedAt);

  const renderActionsMenu = () => (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          aria-label={`Actions for ${entry.name}`}
          className="liquid-glass-pill flex h-8 w-8 items-center justify-center rounded-xl text-[var(--sd-text-muted)] transition hover:text-[var(--sd-text-primary)]"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          onClick={(e) => e.stopPropagation()}
          className="liquid-glass-elevated z-50 min-w-[200px] rounded-2xl p-1.5 text-xs shadow-xl focus:outline-none"
        >
          <DropdownMenu.Item
            onSelect={() => onLaunch(entry)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-[var(--sd-text-primary)] outline-none hover:bg-black/5 dark:hover:bg-white/10"
          >
            <AppWindow className="h-3.5 w-3.5 text-[var(--sd-accent)]" />
            Launch ({entry.openMode === 'new-tab' ? 'Direct Tab' : 'App View'})
          </DropdownMenu.Item>

          <DropdownMenu.Item
            onSelect={() => onOpenInViewer(entry)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--sd-text-primary)] outline-none hover:bg-black/5 dark:hover:bg-white/10"
          >
            <AppWindow className="h-3.5 w-3.5 text-[var(--sd-text-muted)]" />
            Open in SiteDeck Viewer
          </DropdownMenu.Item>

          <DropdownMenu.Item
            onSelect={() => onLaunchNewTab(entry)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--sd-text-primary)] outline-none hover:bg-black/5 dark:hover:bg-white/10"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[var(--sd-text-muted)]" />
            Open in New Browser Tab
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="my-1 h-px bg-[var(--sd-glass-border)]" />

          <DropdownMenu.Item
            onSelect={() => onToggleFavorite(entry)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--sd-text-primary)] outline-none hover:bg-black/5 dark:hover:bg-white/10"
          >
            <Star
              className={cn(
                'h-3.5 w-3.5',
                entry.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-[var(--sd-text-muted)]',
              )}
            />
            {entry.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
          </DropdownMenu.Item>

          <DropdownMenu.Item
            onSelect={() => onEdit(entry)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--sd-text-primary)] outline-none hover:bg-black/5 dark:hover:bg-white/10"
          >
            <Pencil className="h-3.5 w-3.5 text-[var(--sd-text-muted)]" />
            Edit Website
          </DropdownMenu.Item>

          <DropdownMenu.Item
            onSelect={() => onDuplicate(entry)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[var(--sd-text-primary)] outline-none hover:bg-black/5 dark:hover:bg-white/10"
          >
            <Copy className="h-3.5 w-3.5 text-[var(--sd-text-muted)]" />
            Duplicate Entry
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="my-1 h-px bg-[var(--sd-glass-border)]" />

          <DropdownMenu.Item
            onSelect={() => onDelete(entry)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-rose-500 outline-none hover:bg-rose-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Website
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );

  // Compact Springboard Icon Grid (iPhone Home Screen style)
  if (viewMode === 'compact-grid') {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className={cn(
          'group liquid-glass relative flex flex-col items-center rounded-3xl p-3.5 text-center transition duration-200 hover:-translate-y-0.5',
          isDragging && 'scale-105 opacity-80 shadow-2xl',
        )}
      >
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1 opacity-100 transition md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
          {renderActionsMenu()}
        </div>

        <button
          type="button"
          onClick={() => onLaunch(entry)}
          className="flex w-full flex-col items-center focus:outline-none"
        >
          <div className="relative">
            <WebsiteIcon
              name={entry.name}
              url={entry.url}
              iconType={entry.iconType}
              iconUrl={entry.iconUrl}
              customIconDataUrl={entry.customIconDataUrl}
              iconMonogram={entry.iconMonogram}
              iconGlyph={entry.iconGlyph}
              iconBackground={entry.iconBackground}
              accentColor={entry.accentColor}
              size="lg"
              shape={settings.iconShape}
              fetchRemoteFavicons={settings.fetchRemoteFavicons}
              className="group-hover:scale-105"
            />
            {entry.isFavorite && (
              <span
                title="Favorite"
                className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-sm"
              >
                <Star className="h-3 w-3 fill-current" />
              </span>
            )}
          </div>

          <span className="mt-2.5 line-clamp-1 w-full text-xs font-semibold text-[var(--sd-text-primary)]">
            {entry.name}
          </span>
          {settings.showDomainsOnCards && (
            <span className="mt-0.5 line-clamp-1 w-full text-[10px] text-[var(--sd-text-muted)]">
              {entry.domain}
            </span>
          )}
        </button>
      </div>
    );
  }

  // Detailed List Row View
  if (viewMode === 'list') {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className={cn(
          'group liquid-glass flex items-center gap-3.5 rounded-2xl px-4 py-3 transition hover:border-[var(--sd-accent)]/40',
          isDragging && 'opacity-80 shadow-xl',
        )}
      >
        {sortableEnabled && (
          <button
            type="button"
            aria-label={`Drag to reorder ${entry.name}`}
            {...attributes}
            {...listeners}
            className="cursor-grab touch-none text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)] active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onLaunch(entry)}
          className="flex min-w-0 flex-1 items-center gap-3.5 text-left focus:outline-none"
        >
          <WebsiteIcon
            name={entry.name}
            url={entry.url}
            iconType={entry.iconType}
            iconUrl={entry.iconUrl}
            customIconDataUrl={entry.customIconDataUrl}
            iconMonogram={entry.iconMonogram}
            iconGlyph={entry.iconGlyph}
            iconBackground={entry.iconBackground}
            accentColor={entry.accentColor}
            size="md"
            shape={settings.iconShape}
            fetchRemoteFavicons={settings.fetchRemoteFavicons}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-bold text-[var(--sd-text-primary)]">
                {entry.name}
              </h3>
              {hasOpenedBefore && (
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" title="Opened previously" />
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[var(--sd-text-muted)]">
              {settings.showDomainsOnCards && <span className="truncate">{entry.domain}</span>}
              {settings.showDescriptionsOnCards && entry.description && (
                <span className="hidden truncate sm:inline">· {entry.description}</span>
              )}
            </div>
          </div>
        </button>

        <div className="hidden items-center gap-1.5 text-[11px] text-[var(--sd-text-muted)] md:flex">
          <Clock className="h-3 w-3" />
          <span>{formatRelativeTime(entry.lastOpenedAt)}</span>
        </div>

        <button
          type="button"
          onClick={() => onToggleFavorite(entry)}
          aria-label={entry.isFavorite ? `Unfavorite ${entry.name}` : `Favorite ${entry.name}`}
          className={cn(
            'rounded-xl p-2 transition',
            entry.isFavorite
              ? 'text-amber-400'
              : 'text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)]',
          )}
        >
          <Star className={cn('h-4 w-4', entry.isFavorite && 'fill-amber-400')} />
        </button>

        {renderActionsMenu()}
      </div>
    );
  }

  // Default Large Rich Card (used in 'large-grid' and 'categorized')
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group liquid-glass relative flex flex-col justify-between overflow-hidden rounded-[26px] p-4 transition duration-200 hover:-translate-y-0.5',
        isDragging && 'scale-[1.02] opacity-85 shadow-2xl',
      )}
    >
      {/* Subtle custom accent aura */}
      <div
        className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-35"
        style={{ backgroundColor: entry.accentColor }}
      />

      <div>
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onLaunch(entry)}
            className="flex items-center gap-3.5 text-left focus:outline-none"
          >
            <WebsiteIcon
              name={entry.name}
              url={entry.url}
              iconType={entry.iconType}
              iconUrl={entry.iconUrl}
              customIconDataUrl={entry.customIconDataUrl}
              iconMonogram={entry.iconMonogram}
              iconGlyph={entry.iconGlyph}
              iconBackground={entry.iconBackground}
              accentColor={entry.accentColor}
              size="lg"
              shape={settings.iconShape}
              fetchRemoteFavicons={settings.fetchRemoteFavicons}
              className="group-hover:scale-105"
            />
          </button>

          <div className="flex items-center gap-1">
            {sortableEnabled && (
              <button
                type="button"
                aria-label={`Drag to reorder ${entry.name}`}
                {...attributes}
                {...listeners}
                className="liquid-glass-pill flex h-8 w-8 cursor-grab touch-none items-center justify-center rounded-xl text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)] active:cursor-grabbing"
              >
                <GripVertical className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleFavorite(entry)}
              aria-label={entry.isFavorite ? `Unfavorite ${entry.name}` : `Favorite ${entry.name}`}
              className={cn(
                'liquid-glass-pill flex h-8 w-8 items-center justify-center rounded-xl transition',
                entry.isFavorite
                  ? 'text-amber-400'
                  : 'text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)]',
              )}
            >
              <Star className={cn('h-3.5 w-3.5', entry.isFavorite && 'fill-amber-400')} />
            </button>

            {renderActionsMenu()}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onLaunch(entry)}
          className="mt-3.5 block w-full text-left focus:outline-none"
        >
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-bold tracking-tight text-[var(--sd-text-primary)]">
              {entry.name}
            </h3>
            {hasOpenedBefore && (
              <span
                title="Opened previously"
                className="inline-flex h-2 w-2 shrink-0 rounded-full bg-emerald-400"
              />
            )}
          </div>

          {settings.showDomainsOnCards && (
            <p className="mt-0.5 truncate text-xs text-[var(--sd-text-muted)]">{entry.domain}</p>
          )}

          {settings.showDescriptionsOnCards && entry.description && (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--sd-text-secondary)]">
              {entry.description}
            </p>
          )}
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[var(--sd-glass-border)] pt-3">
        <span className="text-[11px] text-[var(--sd-text-muted)]">
          {entry.lastOpenedAt ? formatRelativeTime(entry.lastOpenedAt) : 'Ready to launch'}
        </span>

        <button
          type="button"
          onClick={() => onLaunch(entry)}
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold transition hover:bg-black/5 dark:hover:bg-white/10"
          style={{ color: entry.accentColor }}
        >
          <span>Launch</span>
          <ExternalLink className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};
