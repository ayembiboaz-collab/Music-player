import React, { useMemo, useState } from 'react';
import { Moon, Music, Plus, Sun } from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import { Button } from '../../components/ui/Button';
import { AddServiceDialog } from './AddServiceDialog';
import { ServiceTile } from './ServiceTile';

/**
 * The whole app: one screen with a large tile per music service.
 * There is no sidebar, no dashboard and no collections — tapping a tile opens
 * the service in its own window.
 */
export const MusicHubView: React.FC = () => {
  const { websites, isHydrating, settings, updateSettings, deleteWebsite } = useWorkspace();
  const [isAddOpen, setIsAddOpen] = useState(false);

  const services = useMemo(
    () =>
      [...websites].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt),
      ),
    [websites],
  );

  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);

  return (
    <div className="flex min-h-dvh flex-col sd-ambient-canvas">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-safe pb-10 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-4 pt-safe">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent text-white shadow-sm"
            >
              <Music className="h-5 w-5" />
            </span>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Music
            </h1>
          </div>

          <button
            type="button"
            onClick={() => void updateSettings({ theme: isDark ? 'light' : 'dark' })}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-900/6 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100"
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </header>

        <main className="flex flex-1 flex-col justify-center py-10 sm:py-14">
          {isHydrating ? (
            <ul
              aria-label="Loading your music services"
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3"
            >
              {[0, 1, 2].map((slot) => (
                <li
                  key={slot}
                  className="h-64 animate-pulse rounded-glass-xl bg-slate-900/6 dark:bg-white/6"
                />
              ))}
            </ul>
          ) : services.length === 0 ? (
            <div className="text-center">
              <p className="text-lg font-medium text-slate-700 dark:text-slate-200">
                Nothing here yet
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Add a music service to get started.
              </p>
            </div>
          ) : (
            <ul
              aria-label="Your music services"
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3"
            >
              {services.map((service) => (
                <ServiceTile
                  key={service.id}
                  service={service}
                  iconShape={settings.iconStyle}
                  popupWidth={settings.popupWidth}
                  popupHeight={settings.popupHeight}
                  onRemove={(id) => void deleteWebsite(id)}
                />
              ))}
            </ul>
          )}
        </main>

        <footer className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={() => setIsAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add a service
          </Button>
        </footer>
      </div>

      <AddServiceDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
    </div>
  );
};
