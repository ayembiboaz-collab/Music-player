import React from 'react';
import {
  Smartphone,
  Share,
  PlusSquare,
  CheckCircle2,
  Download,
  Monitor,
  WifiOff,
  Sparkles,
} from 'lucide-react';
import type { BeforeInstallPromptEvent, DeviceCapabilities } from '../../services/capabilities';

interface InstallGuidePanelProps {
  capabilities: DeviceCapabilities;
  deferredInstallPrompt: BeforeInstallPromptEvent | null;
  onTriggerNativeInstall: () => Promise<void>;
}

export const InstallGuidePanel: React.FC<InstallGuidePanelProps> = ({
  capabilities,
  deferredInstallPrompt,
  onTriggerNativeInstall,
}) => {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="liquid-glass rounded-[30px] p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sd-accent)]/15 px-3 py-1 text-xs font-semibold text-[var(--sd-accent)]">
              <Sparkles className="h-3.5 w-3.5" />
              Progressive Web App Installation
            </span>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
              Install SiteDeck as a Dedicated App
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--sd-text-secondary)]">
              Add SiteDeck to your iPhone Home Screen or desktop dock for edge-to-edge fullscreen
              launching, Dynamic Island safe-area support, and instant offline shell startup.
            </p>
          </div>

          {capabilities.isStandalone ? (
            <div className="inline-flex items-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-500 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Running in Standalone App Mode
            </div>
          ) : (
            deferredInstallPrompt && (
              <button
                type="button"
                onClick={() => void onTriggerNativeInstall()}
                className="inline-flex items-center gap-2 rounded-2xl bg-[var(--sd-accent)] px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-95"
              >
                <Download className="h-4 w-4" />
                Install SiteDeck App
              </button>
            )
          )}
        </div>
      </div>

      {/* iPhone / iPad Safari Guide */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="liquid-glass rounded-[28px] p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Install on iPhone & iPad</h2>
              <p className="text-xs text-[var(--sd-text-muted)]">
                Recommended via Apple Safari Home Screen Web Apps
              </p>
            </div>
          </div>

          <ol className="mt-5 space-y-3.5 text-sm">
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--sd-accent)]/20 text-xs font-bold text-[var(--sd-accent)]">
                1
              </span>
              <div>
                <p className="font-semibold">Open SiteDeck in Safari</p>
                <p className="text-xs text-[var(--sd-text-secondary)]">
                  Open your published SiteDeck URL directly in Apple’s Safari browser on iOS.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--sd-accent)]/20 text-xs font-bold text-[var(--sd-accent)]">
                2
              </span>
              <div>
                <p className="flex items-center gap-1.5 font-semibold">
                  Tap the Share button <Share className="h-3.5 w-3.5 text-sky-400" />
                </p>
                <p className="text-xs text-[var(--sd-text-secondary)]">
                  Located in the bottom Safari toolbar on iPhone (or top bar on iPad).
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--sd-accent)]/20 text-xs font-bold text-[var(--sd-accent)]">
                3
              </span>
              <div>
                <p className="flex items-center gap-1.5 font-semibold">
                  Choose “Add to Home Screen” <PlusSquare className="h-3.5 w-3.5 text-sky-400" />
                </p>
                <p className="text-xs text-[var(--sd-text-secondary)]">
                  Scroll down the Share sheet actions and select Add to Home Screen.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--sd-accent)]/20 text-xs font-bold text-[var(--sd-accent)]">
                4
              </span>
              <div>
                <p className="font-semibold">Enable “Open as Web App” & Tap Add</p>
                <p className="text-xs text-[var(--sd-text-secondary)]">
                  Keep “Open as Web App” toggled on so SiteDeck opens fullscreen without Safari’s
                  address bar.
                </p>
              </div>
            </li>
          </ol>

          <div className="mt-5 rounded-2xl bg-black/[0.03] p-3.5 text-xs leading-relaxed text-[var(--sd-text-secondary)] dark:bg-white/[0.04]">
            <strong>Note on iOS Storage Isolation:</strong> Safari maintains separate IndexedDB
            storage between regular Safari tabs and an installed Home Screen Web App. Use{' '}
            <strong>Settings → Storage → Export Backup</strong> if you configured sites before
            adding to your Home Screen!
          </div>
        </section>

        {/* Desktop & Offline Behavior */}
        <div className="space-y-6">
          <section className="liquid-glass rounded-[28px] p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400">
                <Monitor className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Install on Desktop</h2>
                <p className="text-xs text-[var(--sd-text-muted)]">
                  macOS, Windows & Linux Browsers
                </p>
              </div>
            </div>

            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[var(--sd-text-secondary)]">
              <li>
                <strong>macOS Safari:</strong> Choose <strong>File → Add to Dock…</strong> to place
                SiteDeck directly in your macOS Dock as a standalone window.
              </li>
              <li>
                <strong>Chrome, Edge & Brave:</strong> Click the <strong>Install SiteDeck</strong>{' '}
                icon on the right side of the address bar (or use the Install button above when
                shown).
              </li>
              <li>
                <strong>Keyboard Shortcuts:</strong> Press <kbd className="rounded bg-black/10 px-1.5 py-0.5 dark:bg-white/10">/</kbd>{' '}
                or <kbd className="rounded bg-black/10 px-1.5 py-0.5 dark:bg-white/10">⌘K</kbd> to
                search instantly, and <kbd className="rounded bg-black/10 px-1.5 py-0.5 dark:bg-white/10">Alt+N</kbd> to
                add a new website.
              </li>
            </ul>
          </section>

          <section className="liquid-glass rounded-[28px] p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <WifiOff className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Honest Offline Architecture</h2>
                <p className="text-xs text-[var(--sd-text-muted)]">
                  Service Worker App Shell + IndexedDB
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[var(--sd-text-secondary)]">
              SiteDeck caches its own interface, icons, saved library, collections, and personal
              notes so your launcher opens immediately offline. For security and privacy, SiteDeck
              never caches authentication pages or private responses from third-party websites—external
              sites require internet connectivity when launched.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
