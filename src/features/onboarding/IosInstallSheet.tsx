import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { CheckCircle2, Compass, PlusSquare, Share, Smartphone, ToggleRight, X } from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import { detectRuntimeCapabilities } from '../../utils/pwa';
import { Button } from '../../components/ui/Button';

export const IosInstallSheet: React.FC = () => {
  const { isInstallGuideOpen, setIsInstallGuideOpen } = useWorkspace();
  const caps = detectRuntimeCapabilities();

  const steps = [
    {
      num: 1,
      title: 'Open SiteDeck in Safari on iPhone or iPad',
      detail: 'Navigate to your published SiteDeck URL in Apple Safari.',
      Icon: Compass,
    },
    {
      num: 2,
      title: 'Tap the Share Button',
      detail: 'Tap the Share icon (square with an upward arrow) in Safari’s bottom toolbar.',
      Icon: Share,
    },
    {
      num: 3,
      title: 'Choose “Add to Home Screen”',
      detail: 'Scroll down the Share sheet actions and tap Add to Home Screen.',
      Icon: PlusSquare,
    },
    {
      num: 4,
      title: 'Verify “Open as Web App” & Tap Add',
      detail:
        'Ensure Open as Web App is enabled (on by default in iOS 26+), customize the name if desired, and tap Add.',
      Icon: ToggleRight,
    },
  ];

  return (
    <Dialog.Root open={isInstallGuideOpen} onOpenChange={setIsInstallGuideOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-1.5rem)] max-w-lg max-h-[88dvh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-glass-xl liquid-glass-elevated p-6 sm:p-7 focus:outline-none">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <Dialog.Title className="text-lg font-bold text-slate-900 dark:text-white">
                  Install on iPhone Home Screen
                </Dialog.Title>
                <Dialog.Description className="text-xs text-slate-500 dark:text-slate-400">
                  Run SiteDeck fullscreen in its own standalone iOS Web App container
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close installation guide"
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-500/10"
              >
                <X className="w-4 h-4" />
              </button>
            </Dialog.Close>
          </div>

          {/* Live standalone detector */}
          <div className="mt-5 rounded-2xl p-3.5 border border-slate-200/70 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.04] flex items-center gap-3">
            <CheckCircle2
              className={
                caps.isStandalone
                  ? 'w-5 h-5 text-emerald-500 shrink-0'
                  : 'w-5 h-5 text-slate-400 shrink-0'
              }
            />
            <div className="text-xs leading-relaxed">
              {caps.isStandalone ? (
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Standalone Mode Active — You are currently running SiteDeck as an installed Web App!
                </span>
              ) : (
                <span className="text-slate-600 dark:text-slate-300">
                  Currently running in a browser tab. Installing to your Home Screen removes Safari
                  toolbars and isolates SiteDeck’s IndexedDB storage from 7-day tab eviction.
                </span>
              )}
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {steps.map(({ num, title, detail, Icon }) => (
              <div
                key={num}
                className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/60 dark:bg-slate-900/50 border border-slate-200/60 dark:border-white/10"
              >
                <div className="w-8 h-8 rounded-xl bg-accent text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {num}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    <Icon className="w-4 h-4 text-accent shrink-0" />
                    <span>{title}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {detail}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-2xl p-3.5 bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
            <strong>Important iOS Storage Note:</strong> Apple isolates each Home Screen web app’s
            IndexedDB storage from Safari tabs. If you configured websites in Safari first, tap{' '}
            <strong>Settings → Storage → Export JSON</strong> before installing, then import your
            JSON file inside the newly installed Home Screen app.
          </div>

          <div className="mt-5 flex justify-end">
            <Button variant="primary" onClick={() => setIsInstallGuideOpen(false)}>
              Got It
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
