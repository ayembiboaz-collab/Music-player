import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Sparkles, ShieldCheck, Smartphone, Layers, ArrowRight, Check } from 'lucide-react';
import type { AppSettings, WebsiteEntry } from '../../types/models';
import { inspectWebsiteUrl } from '../../utils/url';
import { createId, cn } from '../../utils/cn';
import { WebsiteIcon } from '../../components/ui/WebsiteIcon';

const STARTER_SUGGESTIONS = [
  { name: 'Spotify', url: 'https://open.spotify.com', desc: 'Music & podcasts web player', col: 'col_media' },
  { name: 'YouTube', url: 'https://www.youtube.com', desc: 'Videos, channels & playlists', col: 'col_media' },
  { name: 'YouTube Music', url: 'https://music.youtube.com', desc: 'Albums, mixes & live sets', col: 'col_media' },
  { name: 'ChatGPT', url: 'https://chatgpt.com', desc: 'AI assistant & research', col: 'col_work' },
  { name: 'Wikipedia', url: 'https://en.wikipedia.org', desc: 'Free encyclopedia (Embed-ready)', col: 'col_daily' },
  { name: 'Reddit', url: 'https://www.reddit.com', desc: 'Communities & discussions', col: 'col_daily' },
];

interface OnboardingModalProps {
  open: boolean;
  settings: AppSettings;
  onComplete: (workspaceName: string, starterWebsites: WebsiteEntry[]) => Promise<void>;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  open,
  settings,
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [workspaceName, setWorkspaceName] = useState(settings.workspaceName || 'My SiteDeck');
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);

  const toggleStarter = (url: string) => {
    setSelectedUrls((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url],
    );
  };

  const handleFinish = async () => {
    const now = new Date().toISOString();
    const starters: WebsiteEntry[] = selectedUrls.map((url, idx) => {
      const item = STARTER_SUGGESTIONS.find((s) => s.url === url)!;
      const info = inspectWebsiteUrl(url, { fetchRemoteFavicons: settings.fetchRemoteFavicons });
      return {
        id: createId('site'),
        name: item.name,
        url,
        launchUrl: url,
        domain: info.domain,
        description: item.desc,
        category: info.category,
        collectionIds: [item.col],
        iconType: settings.fetchRemoteFavicons ? 'auto' : 'monogram',
        iconUrl: info.faviconCandidates[0],
        iconMonogram: info.monogram,
        iconGlyph: info.glyph,
        iconBackground: info.iconBackground,
        accentColor: info.accentColor,
        isFavorite: idx < 3,
        openMode: 'smart',
        attemptEmbed: info.embedCompatibility.likelyEmbeddable,
        externalNavigation: 'new-tab',
        keepAwake: false,
        stripTrackingParams: true,
        notes: '',
        sortIndex: idx,
        openCount: 0,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: null,
        lastEmbedStatus: info.embedCompatibility.likelyEmbeddable ? 'unknown' : 'blocked',
      };
    });

    await onComplete(workspaceName.trim() || 'My SiteDeck', starters);
  };

  return (
    <Dialog.Root open={open}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-md" />
        <Dialog.Content
          aria-describedby={undefined}
          className="liquid-glass-elevated fixed inset-x-3 top-1/2 z-50 mx-auto max-h-[90dvh] max-w-xl -translate-y-1/2 overflow-y-auto rounded-[32px] p-6 focus:outline-none md:p-8"
        >
          {step === 1 ? (
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[var(--sd-accent)]/15 px-3 py-1 text-xs font-semibold text-[var(--sd-accent)]">
                <Sparkles className="h-3.5 w-3.5" />
                Welcome to SiteDeck
              </div>

              <Dialog.Title className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                Every website you love, organized like native apps.
              </Dialog.Title>

              <p className="mt-2.5 text-sm leading-relaxed text-[var(--sd-text-secondary)]">
                SiteDeck is your personal, local-first web-app launcher and wrapper workspace—built
                for iPhone Home Screen standalone mode and desktop browsers.
              </p>

              <div className="mt-6 space-y-3">
                <div className="liquid-glass-pill flex items-start gap-3 rounded-2xl p-3.5">
                  <Layers className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold text-[var(--sd-text-primary)]">
                      Unlimited Custom Apps & Collections
                    </p>
                    <p className="text-[var(--sd-text-secondary)]">
                      Add any URL, customize icons & colors, save multiple entries per domain, and
                      group them into collections.
                    </p>
                  </div>
                </div>

                <div className="liquid-glass-pill flex items-start gap-3 rounded-2xl p-3.5">
                  <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold text-[var(--sd-text-primary)]">
                      Smart Hybrid Viewing Engine
                    </p>
                    <p className="text-[var(--sd-text-secondary)]">
                      Opens embed-friendly sites right inside SiteDeck’s viewer and routes
                      frame-restricted apps cleanly without broken screens.
                    </p>
                  </div>
                </div>

                <div className="liquid-glass-pill flex items-start gap-3 rounded-2xl p-3.5">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold text-[var(--sd-text-primary)]">
                      100% Private & Account-Free
                    </p>
                    <p className="text-[var(--sd-text-secondary)]">
                      Zero registration, zero analytics, and zero credential harvesting. Everything
                      lives in your device’s IndexedDB with full JSON backup.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <label
                  htmlFor="onboarding-workspace-name"
                  className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                >
                  Name Your Personal Workspace
                </label>
                <input
                  id="onboarding-workspace-name"
                  type="text"
                  maxLength={60}
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-[var(--sd-glass-border)] bg-black/[0.03] px-4 py-2.5 text-sm font-medium focus:border-[var(--sd-accent)] focus:outline-none dark:bg-white/[0.05]"
                />
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => void onComplete(workspaceName.trim() || 'My SiteDeck', [])}
                  className="text-xs font-semibold text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)]"
                >
                  Start with Empty Library
                </button>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[var(--sd-accent)] px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-95"
                >
                  Next: Optional Starters
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div>
              <Dialog.Title className="text-xl font-bold tracking-tight">
                Pick Any Starter Apps (Optional)
              </Dialog.Title>
              <p className="mt-1 text-xs leading-relaxed text-[var(--sd-text-secondary)]">
                Select any sites you’d like pre-added to your library, or leave them unchecked to
                start fresh and add your own URLs.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {STARTER_SUGGESTIONS.map((item) => {
                  const selected = selectedUrls.includes(item.url);
                  const info = inspectWebsiteUrl(item.url, { fetchRemoteFavicons: false });
                  return (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => toggleStarter(item.url)}
                      className={cn(
                        'flex items-center gap-3 rounded-2xl border p-3 text-left transition',
                        selected
                          ? 'border-[var(--sd-accent)] bg-[var(--sd-accent)]/15'
                          : 'border-[var(--sd-glass-border)] bg-black/[0.02] dark:bg-white/[0.03]',
                      )}
                    >
                      <WebsiteIcon
                        name={item.name}
                        url={item.url}
                        iconType="monogram"
                        iconMonogram={info.monogram}
                        iconBackground={info.iconBackground}
                        accentColor={info.accentColor}
                        size="sm"
                        fetchRemoteFavicons={false}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{item.name}</p>
                        <p className="truncate text-[11px] text-[var(--sd-text-muted)]">
                          {item.desc}
                        </p>
                      </div>
                      <div
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded-full border',
                          selected
                            ? 'border-[var(--sd-accent)] bg-[var(--sd-accent)] text-white'
                            : 'border-[var(--sd-glass-border)]',
                        )}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="liquid-glass-pill rounded-xl px-4 py-2.5 text-xs font-semibold"
                >
                  Back
                </button>

                <button
                  type="button"
                  onClick={() => void handleFinish()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[var(--sd-accent)] px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-95"
                >
                  <Check className="h-4 w-4" />
                  {selectedUrls.length > 0
                    ? `Launch with ${selectedUrls.length} Selected`
                    : 'Launch Empty Workspace'}
                </button>
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
