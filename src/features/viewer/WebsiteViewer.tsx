import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Home,
  ExternalLink,
  Maximize2,
  Minimize2,
  Sun,
  StickyNote,
  ShieldAlert,
  SlidersHorizontal,
  Check,
  Compass,
  Link2,
} from 'lucide-react';
import type { AppSettings, WebsiteEntry } from '../../types/models';
import { WebsiteIcon } from '../../components/ui/WebsiteIcon';
import { inspectWebsiteUrl, stripTrackingFromUrl, validateAndNormalizeUrl } from '../../utils/url';
import { cn } from '../../utils/cn';
import type { DeviceCapabilities } from '../../services/capabilities';

interface WebsiteViewerProps {
  entry: WebsiteEntry;
  settings: AppSettings;
  capabilities: DeviceCapabilities;
  onCloseToLibrary: () => void;
  onEditEntry: (entry: WebsiteEntry) => void;
  onUpdateEntry: (updated: WebsiteEntry) => Promise<void>;
  onOpenExternal: (entry: WebsiteEntry, target: 'new-tab' | 'same-tab', customUrl?: string) => void;
  onNotify: (title: string, description?: string, variant?: 'success' | 'error' | 'info') => void;
}

export const WebsiteViewer: React.FC<WebsiteViewerProps> = ({
  entry,
  settings,
  capabilities,
  onCloseToLibrary,
  onEditEntry,
  onUpdateEntry,
  onOpenExternal,
  onNotify,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const initialRawUrl = entry.launchUrl || entry.url;
  const effectiveInitialUrl =
    entry.stripTrackingParams || settings.stripTrackingParametersGlobal
      ? stripTrackingFromUrl(initialRawUrl)
      : initialRawUrl;

  const compatibility = inspectWebsiteUrl(effectiveInitialUrl, {
    fetchRemoteFavicons: settings.fetchRemoteFavicons,
  });

  const shouldStartInFallback =
    !entry.attemptEmbed ||
    entry.lastEmbedStatus === 'blocked' ||
    (settings.autoFallbackBlockedEmbeds && !compatibility.embedCompatibility.likelyEmbeddable);

  const [historyStack, setHistoryStack] = useState<string[]>([effectiveInitialUrl]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [addressInput, setAddressInput] = useState(effectiveInitialUrl);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isLoading, setIsLoading] = useState(!shouldStartInFallback);
  const [showBlockedFallback, setShowBlockedFallback] = useState(shouldStartInFallback);
  const [forceAttemptIframe, setForceAttemptIframe] = useState(false);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [showNotesDrawer, setShowNotesDrawer] = useState(false);
  const [draftNotesOverride, setDraftNotesOverride] = useState<string | null>(null);
  const draftNotes = draftNotesOverride ?? entry.notes;
  const [compactChrome, setCompactChrome] = useState(settings.viewerCompactChrome);

  const currentUrl = historyStack[historyIndex] ?? effectiveInitialUrl;

  // Never leave the user staring at an infinite loading spinner
  useEffect(() => {
    if (!isLoading) return;
    const timeout = window.setTimeout(() => {
      setIsLoading(false);
    }, 4500);
    return () => window.clearTimeout(timeout);
  }, [isLoading, reloadNonce, currentUrl]);

  // Screen Wake Lock management
  useEffect(() => {
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    async function syncWakeLock() {
      if (!entry.keepAwake || !capabilities.supportsWakeLock) {
        setWakeLockActive(false);
        return;
      }
      try {
        sentinel = await navigator.wakeLock.request('screen');
        if (!cancelled) {
          setWakeLockActive(true);
        }
      } catch {
        if (!cancelled) {
          setWakeLockActive(false);
        }
      }
    }

    void syncWakeLock();

    return () => {
      cancelled = true;
      if (sentinel) {
        void sentinel.release().catch(() => undefined);
      }
    };
  }, [entry.keepAwake, capabilities.supportsWakeLock]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < historyStack.length - 1;

  const navigateInViewer = (rawTargetUrl: string) => {
    const check = validateAndNormalizeUrl(rawTargetUrl, {
      stripTracking: entry.stripTrackingParams || settings.stripTrackingParametersGlobal,
    });
    if (!check.valid || !check.normalizedUrl) {
      onNotify('Invalid Address', check.error ?? 'Enter a valid HTTP/HTTPS URL.', 'error');
      return;
    }
    const nextStack = [...historyStack.slice(0, historyIndex + 1), check.normalizedUrl];
    setHistoryStack(nextStack);
    setHistoryIndex(nextStack.length - 1);
    setAddressInput(check.normalizedUrl);
    setIsLoading(true);
  };

  const handleBack = () => {
    if (!canGoBack) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setAddressInput(historyStack[nextIdx]);
    setIsLoading(true);
  };

  const handleForward = () => {
    if (!canGoForward) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setAddressInput(historyStack[nextIdx]);
    setIsLoading(true);
  };

  const handleReload = () => {
    setIsLoading(true);
    setReloadNonce((n) => n + 1);
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current || !capabilities.supportsFullscreen) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      onNotify(
        'Fullscreen Unavailable',
        'Your browser or standalone display mode already manages fullscreen windows.',
        'info',
      );
    }
  };

  const toggleKeepAwake = async () => {
    const updated: WebsiteEntry = {
      ...entry,
      keepAwake: !entry.keepAwake,
      updatedAt: new Date().toISOString(),
    };
    await onUpdateEntry(updated);
    onNotify(
      updated.keepAwake ? 'Keep Screen Awake Enabled' : 'Keep Screen Awake Off',
      capabilities.supportsWakeLock
        ? 'Screen Wake Lock preference saved for this website.'
        : 'Preference saved (Screen Wake Lock API is not supported by this browser version).',
      'info',
    );
  };

  const markAsBlockedOrSupported = async (status: 'blocked' | 'supported') => {
    await onUpdateEntry({
      ...entry,
      lastEmbedStatus: status,
      attemptEmbed: status === 'supported',
      updatedAt: new Date().toISOString(),
    });
    if (status === 'blocked') {
      setShowBlockedFallback(true);
      setForceAttemptIframe(false);
      onNotify('Switched to Direct Launch Mode', 'Saved preference for future launches.', 'info');
    } else {
      setShowBlockedFallback(false);
      setForceAttemptIframe(true);
      setIsLoading(true);
    }
  };

  const saveNotes = async () => {
    await onUpdateEntry({
      ...entry,
      notes: draftNotes,
      updatedAt: new Date().toISOString(),
    });
    setDraftNotesOverride(null);
    onNotify('Notes Saved', `Saved local notes for ${entry.name}.`, 'success');
  };

  const copyShareableDeepLink = async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set('launch', entry.id);
    try {
      await navigator.clipboard.writeText(shareUrl.toString());
      onNotify(
        'App Shortcut Link Copied',
        'Use this URL in bookmarks or iPhone Shortcuts to jump straight to this entry.',
        'success',
      );
    } catch {
      onNotify('Shortcut Ready', shareUrl.toString(), 'info');
    }
  };

  const showIframe = !showBlockedFallback || forceAttemptIframe;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-40 flex flex-col bg-[var(--sd-bg-primary)] text-[var(--sd-text-primary)]"
    >
      {/* Unobtrusive Liquid Glass App Viewer Chrome */}
      <header
        className={cn(
          'liquid-glass pt-safe relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-glass-border)] px-3 transition-all md:px-5',
          compactChrome ? 'py-1.5' : 'py-2.5',
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onCloseToLibrary}
            aria-label="Return to SiteDeck library"
            className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-[var(--sd-text-primary)] transition hover:border-[var(--sd-accent)]/50"
          >
            <Home className="h-4 w-4 text-[var(--sd-accent)]" />
            <span className="hidden sm:inline">Library</span>
          </button>

          {showIframe && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!canGoBack}
                onClick={handleBack}
                aria-label="Viewer back"
                className="liquid-glass-pill rounded-xl p-2 text-[var(--sd-text-secondary)] transition hover:text-[var(--sd-text-primary)] disabled:opacity-35"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={!canGoForward}
                onClick={handleForward}
                aria-label="Viewer forward"
                className="liquid-glass-pill rounded-xl p-2 text-[var(--sd-text-secondary)] transition hover:text-[var(--sd-text-primary)] disabled:opacity-35"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleReload}
                aria-label="Reload website"
                className="liquid-glass-pill rounded-xl p-2 text-[var(--sd-text-secondary)] transition hover:text-[var(--sd-text-primary)]"
              >
                <RotateCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
              </button>
            </div>
          )}

          <div className="ml-1 flex min-w-0 items-center gap-2.5">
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
              size="sm"
              shape={settings.iconShape}
              fetchRemoteFavicons={settings.fetchRemoteFavicons}
            />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold leading-tight">{entry.name}</h1>
              {!compactChrome && (
                <p className="truncate text-[11px] text-[var(--sd-text-muted)]">{entry.domain}</p>
              )}
            </div>
          </div>
        </div>

        {/* Center Sub-URL / Navigation bar on desktop when not compact */}
        {!compactChrome && showIframe && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateInViewer(addressInput);
            }}
            className="hidden max-w-md flex-1 lg:flex"
          >
            <div className="relative w-full">
              <Compass className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sd-text-muted)]" />
              <input
                type="text"
                aria-label="Viewer address"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                className="w-full rounded-xl border border-[var(--sd-glass-border)] bg-black/[0.04] py-1.5 pr-3 pl-8 text-xs text-[var(--sd-text-secondary)] focus:border-[var(--sd-accent)] focus:text-[var(--sd-text-primary)] focus:outline-none dark:bg-white/[0.06]"
              />
            </div>
          </form>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          {showIframe && (
            <button
              type="button"
              onClick={() => void markAsBlockedOrSupported('blocked')}
              title="Page blank or refusing to connect? Switch to Direct Launch"
              className="hidden rounded-xl border border-amber-400/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-600 transition hover:bg-amber-500/20 md:inline-flex md:items-center md:gap-1 dark:text-amber-300"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Blocked?
            </button>
          )}

          <button
            type="button"
            onClick={() => void toggleKeepAwake()}
            title={
              wakeLockActive
                ? 'Screen Wake Lock active'
                : 'Toggle Keep Screen Awake while viewing'
            }
            aria-label="Toggle Keep Screen Awake"
            className={cn(
              'liquid-glass-pill rounded-xl p-2 transition',
              entry.keepAwake ? 'text-amber-400' : 'text-[var(--sd-text-secondary)]',
            )}
          >
            <Sun className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowNotesDrawer((s) => !s)}
            aria-label="Toggle website notes"
            title="Website Notes"
            className={cn(
              'liquid-glass-pill rounded-xl p-2 transition',
              showNotesDrawer ? 'text-[var(--sd-accent)]' : 'text-[var(--sd-text-secondary)]',
            )}
          >
            <StickyNote className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void copyShareableDeepLink()}
            aria-label="Copy shortcut link"
            title="Copy direct SiteDeck shortcut link"
            className="liquid-glass-pill hidden rounded-xl p-2 text-[var(--sd-text-secondary)] transition hover:text-[var(--sd-text-primary)] sm:inline-flex"
          >
            <Link2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onEditEntry(entry)}
            aria-label="Configure website settings"
            title="Website Settings"
            className="liquid-glass-pill rounded-xl p-2 text-[var(--sd-text-secondary)] transition hover:text-[var(--sd-text-primary)]"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>

          {capabilities.supportsFullscreen && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="liquid-glass-pill hidden rounded-xl p-2 text-[var(--sd-text-secondary)] transition hover:text-[var(--sd-text-primary)] sm:inline-flex"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setCompactChrome((c) => !c)}
            className="liquid-glass-pill hidden rounded-xl px-2.5 py-1.5 text-[11px] font-medium text-[var(--sd-text-secondary)] xl:inline-flex"
          >
            {compactChrome ? 'Expand Bar' : 'Compact'}
          </button>

          <button
            type="button"
            onClick={() => onOpenExternal(entry, 'new-tab', currentUrl)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--sd-accent)] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
          >
            <span className="hidden sm:inline">Open Direct</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Subtle Top Progress Bar */}
        {isLoading && showIframe && (
          <div className="absolute right-0 bottom-0 left-0 h-0.5 overflow-hidden bg-sky-500/20">
            <div className="h-full w-1/2 animate-pulse bg-[var(--sd-accent)]" />
          </div>
        )}
      </header>

      {/* Main Content Stage */}
      <div className="relative flex flex-1 overflow-hidden">
        {!capabilities.isOnline ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <div className="liquid-glass-elevated max-w-md rounded-3xl p-7 text-center">
              <ShieldAlert className="mx-auto h-10 w-10 text-amber-400" />
              <h2 className="mt-3 text-lg font-bold">You’re Currently Offline</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--sd-text-secondary)]">
                SiteDeck’s library and your notes for <strong>{entry.name}</strong> are available
                offline, while live content from <strong>{entry.domain}</strong> requires an active
                network connection.
              </p>
              <button
                type="button"
                onClick={onCloseToLibrary}
                className="mt-5 rounded-2xl bg-[var(--sd-accent)] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Back to Library
              </button>
            </div>
          </div>
        ) : showIframe ? (
          <div className="relative flex flex-1 flex-col bg-white dark:bg-slate-950">
            <iframe
              key={`${currentUrl}-${reloadNonce}`}
              src={currentUrl}
              title={`${entry.name} Embedded App View`}
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                setShowBlockedFallback(true);
              }}
              referrerPolicy={settings.enforceNoReferrerExternal ? 'no-referrer' : 'strict-origin-when-cross-origin'}
              sandbox={
                settings.strictIframeSandbox
                  ? 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads'
                  : undefined
              }
              allow="fullscreen; clipboard-read; clipboard-write; autoplay; encrypted-media; picture-in-picture"
              className="h-full w-full flex-1 border-0"
            />

            {/* Helpful unobtrusive floating helper on mobile in case cross-origin X-Frame-Options silently renders browser error */}
            <div className="pb-safe pointer-events-none absolute right-3 bottom-3 left-3 flex justify-center md:hidden">
              <div className="liquid-glass-elevated pointer-events-auto flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs">
                <span className="text-[var(--sd-text-secondary)]">Not loading inside frame?</span>
                <button
                  type="button"
                  onClick={() => void markAsBlockedOrSupported('blocked')}
                  className="font-semibold text-[var(--sd-accent)]"
                >
                  Use Direct Launch
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Intelligent Dedicated App Launch Console when iframe embedding is blocked */
          <div className="flex flex-1 items-center justify-center overflow-y-auto p-5 md:p-10">
            <div className="liquid-glass-elevated w-full max-w-xl rounded-[32px] p-6 md:p-8">
              <div className="flex items-center gap-4">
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
                  size="xl"
                  shape={settings.iconShape}
                  fetchRemoteFavicons={settings.fetchRemoteFavicons}
                />
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-500 dark:text-sky-300">
                    Direct App Launch Ready
                  </span>
                  <h2 className="mt-1.5 truncate text-2xl font-bold tracking-tight">
                    {entry.name}
                  </h2>
                  <p className="truncate text-sm text-[var(--sd-text-muted)]">{currentUrl}</p>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-[var(--sd-glass-border)] bg-black/[0.03] p-4 text-sm leading-relaxed text-[var(--sd-text-secondary)] dark:bg-white/[0.04]">
                <p className="font-semibold text-[var(--sd-text-primary)]">
                  Why isn’t {entry.domain} shown inside an embedded iframe?
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  {compatibility.embedCompatibility.reason ??
                    `${entry.domain} restricts cross-origin iframe embedding via security headers (CSP frame-ancestors or X-Frame-Options) or requires first-party browser cookies for sign-in and media playback.`}
                </p>
                <p className="mt-2 text-xs text-[var(--sd-text-muted)]">
                  Opening directly gives you full official sign-in, passkeys, DRM media playback,
                  and first-party cookies while preserving your SiteDeck library in the background.
                </p>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => onOpenExternal(entry, 'new-tab', currentUrl)}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--sd-accent)] px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-95"
                >
                  <span>Launch in Dedicated Tab</span>
                  <ExternalLink className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenExternal(entry, 'same-tab', currentUrl)}
                  className="liquid-glass-pill inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold text-[var(--sd-text-primary)] transition hover:border-[var(--sd-accent)]/50"
                >
                  <span>Open in Current Window</span>
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sd-glass-border)] pt-4 text-xs text-[var(--sd-text-muted)]">
                <button
                  type="button"
                  onClick={() => void markAsBlockedOrSupported('supported')}
                  className="underline decoration-dotted hover:text-[var(--sd-text-primary)]"
                >
                  Try embedded iframe view anyway
                </button>
                <button
                  type="button"
                  onClick={() => onEditEntry(entry)}
                  className="font-medium text-[var(--sd-accent)] hover:underline"
                >
                  Always launch directly in 1 tap →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Slide-Over Personal Notes Drawer */}
        {showNotesDrawer && (
          <aside className="liquid-glass-elevated flex w-full max-w-xs flex-col border-l border-[var(--sd-glass-border)] p-4 sm:w-80">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Website Notes</h3>
              <button
                type="button"
                onClick={() => setShowNotesDrawer(false)}
                className="text-xs text-[var(--sd-text-muted)] hover:text-[var(--sd-text-primary)]"
              >
                Close
              </button>
            </div>
            <p className="mt-1 text-[11px] text-[var(--sd-text-muted)]">
              Stored privately in your browser’s IndexedDB. Never enter passwords.
            </p>
            <textarea
              value={draftNotes}
              onChange={(e) => setDraftNotesOverride(e.target.value)}
              placeholder="Jot down workspace URLs, project reminders, or keyboard shortcuts..."
              className="mt-3 w-full flex-1 resize-none rounded-2xl border border-[var(--sd-glass-border)] bg-black/[0.03] p-3 text-xs leading-relaxed text-[var(--sd-text-primary)] focus:border-[var(--sd-accent)] focus:outline-none dark:bg-white/[0.05]"
            />
            <button
              type="button"
              onClick={() => void saveNotes()}
              className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--sd-accent)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Check className="h-3.5 w-3.5" />
              Save Notes
            </button>
          </aside>
        )}
      </div>
    </div>
  );
};
