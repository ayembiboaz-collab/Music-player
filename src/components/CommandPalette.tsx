import React, { useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowUpRight,
  Folder,
  Moon,
  Plus,
  Search,
  Settings,
  Star,
  Sun,
} from 'lucide-react';
import { useWorkspace } from '../hooks/useWorkspace';
import { WebsiteIcon } from './ui/WebsiteIcon';
import { cn } from '../utils/cn';

export const CommandPalette: React.FC = () => {
  const {
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    websites,
    collections,
    settings,
    launchWebsite,
    openAddWizard,
    setActiveNav,
    setSelectedCollectionId,
    updateSettings,
  } = useWorkspace();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const handleOpenChange = (open: boolean) => {
    setIsCommandPaletteOpen(open);
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedSites = websites
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.domain.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q),
      )
      .slice(0, 8)
      .map((site) => ({
        id: `site-${site.id}`,
        label: site.name,
        sublabel: site.domain,
        type: 'website' as const,
        site,
      }));

    const matchedCollections = collections
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .slice(0, 4)
      .map((col) => ({
        id: `col-${col.id}`,
        label: `Collection: ${col.name}`,
        sublabel: `${websites.filter((w) => w.collectionIds.includes(col.id)).length} websites`,
        type: 'collection' as const,
        col,
      }));

    const quickActions = [
      {
        id: 'act-add',
        label: 'Add New Website…',
        sublabel: 'Open multi-step website wrapper wizard',
        type: 'action' as const,
        run: () => openAddWizard(),
      },
      {
        id: 'act-theme',
        label: settings.theme === 'dark' ? 'Switch to Light Glass Theme' : 'Switch to Dark Glass Theme',
        sublabel: 'Appearance',
        type: 'action' as const,
        run: () => void updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' }),
      },
      {
        id: 'act-settings',
        label: 'Open Workspace Settings',
        sublabel: 'General, Appearance, Privacy, Backup',
        type: 'action' as const,
        run: () => setActiveNav('settings'),
      },
    ].filter((a) => !q || a.label.toLowerCase().includes(q));

    return [...matchedSites, ...matchedCollections, ...quickActions];
  }, [query, websites, collections, settings.theme, openAddWizard, updateSettings, setActiveNav]);

  const executeItem = (item: (typeof results)[number]) => {
    setIsCommandPaletteOpen(false);
    if (item.type === 'website') {
      void launchWebsite(item.site);
    } else if (item.type === 'collection') {
      setSelectedCollectionId(item.col.id);
      setActiveNav('collections');
    } else {
      item.run();
    }
  };

  return (
    <Dialog.Root open={isCommandPaletteOpen} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIndex((prev) =>
                results.length ? (prev - 1 + results.length) % results.length : 0,
              );
            } else if (e.key === 'Enter' && results[activeIndex]) {
              e.preventDefault();
              executeItem(results[activeIndex]);
            }
          }}
          className="fixed left-1/2 top-[14%] z-50 w-[calc(100vw-1.5rem)] max-w-xl -translate-x-1/2 rounded-glass-xl liquid-glass-elevated overflow-hidden focus:outline-none"
        >
          <Dialog.Title className="sr-only">Quick Command Palette</Dialog.Title>
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200/70 dark:border-white/10">
            <Search className="w-5 h-5 text-accent shrink-0" />
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              placeholder="Jump to a website, collection, or command…"
              className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
            <kbd className="hidden sm:inline-flex px-2 py-0.5 text-[11px] font-mono rounded-md bg-slate-900/5 dark:bg-white/10 text-slate-500 dark:text-slate-400">
              ESC
            </kbd>
          </div>

          <div className="max-h-80 overflow-y-auto p-2">
            {results.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                No matching websites or commands found.
              </div>
            ) : (
              results.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => executeItem(item)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-colors',
                      isSelected
                        ? 'bg-accent/15 text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/5',
                    )}
                  >
                    {item.type === 'website' ? (
                      <WebsiteIcon
                        icon={item.site.icon}
                        name={item.site.name}
                        shape={settings.iconStyle}
                        probeOriginFavicons={settings.probeOriginFavicons}
                        size="sm"
                      />
                    ) : item.type === 'collection' ? (
                      <div className="w-9 h-9 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                        <Folder className="w-4 h-4" />
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-xl bg-slate-900/5 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                        {item.id === 'act-add' ? (
                          <Plus className="w-4 h-4" />
                        ) : item.id === 'act-theme' ? (
                          settings.theme === 'dark' ? (
                            <Sun className="w-4 h-4" />
                          ) : (
                            <Moon className="w-4 h-4" />
                          )
                        ) : (
                          <Settings className="w-4 h-4" />
                        )}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-medium truncate">{item.label}</span>
                        {item.type === 'website' && item.site.isFavorite && (
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.sublabel}
                      </div>
                    </div>

                    <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
