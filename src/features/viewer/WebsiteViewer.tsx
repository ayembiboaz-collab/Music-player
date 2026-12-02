import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  AppWindow,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Columns2,
  ExternalLink,
  Home,
  LayoutGrid,
  Maximize,
  Minimize,
  NotebookPen,
  RotateCw,
  Settings2,
  ShieldAlert,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import type { WebsiteEntry } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { WebsiteIcon } from '../../components/ui/WebsiteIcon';
import { assessFrameCompatibility, validateAndNormalizeUrl } from '../../utils/url';
import { launchExternalWebsite } from '../../utils/pwa';
import { cn } from '../../utils/cn';

interface SinglePaneProps {
  site: WebsiteEntry;
  isSplitSecondary?: boolean;
  onCloseSecondary?: () => void;
}

const ViewerPane: React.FC<SinglePaneProps> = ({
  site,
  isSplitSecondary = false,
  onCloseSecondary,
}) => {
  const { settings, updateWebsite, setEditingWebsite, pushToast } = useWorkspace();

  const initialUrl = site.launchUrl || site.url;
  const [historyStack, setHistoryStack] = useState<string[]>([initialUrl]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [addressInput, setAddressInput] = useState(initialUrl);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [loadedFrameKey, setLoadedFrameKey] = useState<string | null>(null);
  const [assistFrameKey, setAssistFrameKey] = useState<string | null>(null);
  const [forceAttemptEmbed, setForceAttemptEmbed] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [localNotes, setLocalNotes] = useState(site.notes);

  const currentUrl = historyStack[historyIdx] || initialUrl;
  const frameKey = `${currentUrl}::${reloadNonce}`;
  const frameCheck = useMemo(() => assessFrameCompatibility(currentUrl), [currentUrl]);

  const shouldShowBlockedFallback =
    !forceAttemptEmbed &&
    (site.embedPolicy === 'prefer-external' ||
      (site.embedPolicy === 'auto' &&
        (site.embedStatus === 'blocked' ||
          (site.embedStatus !== 'supported' && frameCheck.likelyBlocked))));

  const isLoadingFrame = !shouldShowBlockedFallback && loadedFrameKey !== frameKey;
  const showFallbackAssist = !shouldShowBlockedFallback && assistFrameKey === frameKey;

  useEffect(() => {
    if (shouldShowBlockedFallback) {
      return;
    }

    const timer = window.setTimeout(() => {
      setLoadedFrameKey(frameKey);
      setAssistFrameKey(frameKey);
    }, settings.embedFallbackTimeoutMs);

    return () => window.clearTimeout(timer);
  }, [frameKey, shouldShowBlockedFallback, settings.embedFallbackTimeoutMs]);

  const navigateToUrl = (rawTarget: string) => {
    const checked = validateAndNormalizeUrl(rawTarget);
    if (!checked.valid || !checked.normalizedUrl) {
      pushToast({
        title: 'Invalid Navigation URL',
        description: checked.error ?? 'Only HTTP/HTTPS URLs are supported.',
        variant: 'error',
      });
      return;
    }
    const nextStack = [...historyStack.slice(0, historyIdx + 1), checked.normalizedUrl];
    setHistoryStack(nextStack);
    setHistoryIdx(nextStack.length - 1);
    setAddressInput(checked.normalizedUrl);
  };

  const handleOpenExternal = (mode: 'popup' | 'new-tab' | 'same-tab') => {
    launchExternalWebsite(currentUrl, mode, {
      stripReferrer: site.stripReferrer ?? settings.stripReferrerByDefault,
      popupWidth: settings.popupWidth,
      popupHeight: settings.popupHeight,
      targetId: site.id,
    });
  };

  const zoomScale = (site.zoomLevel || 100) / 100;

  return (
    <div className="relative flex-1 flex flex-col min-w-0 min-h-0 bg-white dark:bg-slate-950 rounded-2xl overflow-hidden border border-slate-200/70 dark:border-white/10 shadow-inner">
      {/* Compact Sub-bar per pane */}
      <div className="h-10 px-3 flex items-center justify-between gap-2 bg-slate-100/90 dark:bg-slate-900/90 border-b border-slate-200/70 dark:border-white/10 text-xs">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={historyIdx <= 0}
            onClick={() => {
              const next = Math.max(0, historyIdx - 1);
              setHistoryIdx(next);
              setAddressInput(historyStack[next]);
            }}
            aria-label="Viewer Back"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-900/8 dark:hover:bg-white/10 disabled:opacity-35"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={historyIdx >= historyStack.length - 1}
            onClick={() => {
              const next = Math.min(historyStack.length - 1, historyIdx + 1);
              setHistoryIdx(next);
              setAddressInput(historyStack[next]);
            }}
            aria-label="Viewer Forward"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-900/8 dark:hover:bg-white/10 disabled:opacity-35"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            aria-label="Reload Website"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-900/8 dark:hover:bg-white/10"
          >
            <RotateCw className={cn('w-3.5 h-3.5', isLoadingFrame && 'animate-spin')} />
          </button>
          <button
            type="button"
            onClick={() => navigateToUrl(site.launchUrl || site.url)}
            aria-label="Go to Launch Home URL"
            title="Reset to Launch URL"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-900/8 dark:hover:bg-white/10"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Editable Launch/Deep-Link Address Bar */}
        <form
          className="flex-1 max-w-xl"
          onSubmit={(e) => {
            e.preventDefault();
            navigateToUrl(addressInput);
          }}
        >
          <input
            type="text"
            aria-label={`URL for ${site.name}`}
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            className="w-full h-7 px-3 rounded-full bg-white/80 dark:bg-slate-950/70 border border-slate-200/80 dark:border-white/10 text-[11px] font-mono text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </form>

        {/* Zoom + Notes + External Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() =>
              void updateWebsite(site.id, {
                zoomLevel: Math.max(75, (site.zoomLevel || 100) - 10),
              })
            }
            className="hidden sm:inline-flex p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-900/8 dark:hover:bg-white/10"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="hidden sm:inline-block text-[10px] font-mono text-slate-500 w-9 text-center">
            {site.zoomLevel || 100}%
          </span>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() =>
              void updateWebsite(site.id, {
                zoomLevel: Math.min(150, (site.zoomLevel || 100) + 10),
              })
            }
            className="hidden sm:inline-flex p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-900/8 dark:hover:bg-white/10"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            aria-label="Website Notes"
            title="Website Notes"
            onClick={() => setNotesOpen((v) => !v)}
            className={cn(
              'p-1.5 rounded-lg transition-colors',
              notesOpen
                ? 'bg-accent text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-900/8 dark:hover:bg-white/10',
            )}
          >
            <NotebookPen className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            aria-label={`Settings for ${site.name}`}
            title="Website Settings"
            onClick={() => setEditingWebsite(site)}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-900/8 dark:hover:bg-white/10"
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            aria-label={`Open ${site.name} externally`}
            title="Open Directly in Browser Tab"
            onClick={() => handleOpenExternal('new-tab')}
            className="p-1.5 rounded-lg text-accent hover:bg-accent/15"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>

          {isSplitSecondary && onCloseSecondary && (
            <button
              type="button"
              aria-label="Close secondary split pane"
              onClick={onCloseSecondary}
              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Loading Progress Shimmer */}
      {isLoadingFrame && !shouldShowBlockedFallback && (
        <div className="h-0.5 w-full bg-accent/20 overflow-hidden">
          <div className="h-full w-1/2 bg-accent animate-pulse" />
        </div>
      )}

      {/* Main Content or Graceful Embed-Blocked Fallback */}
      <div className="relative flex-1 min-h-0 flex">
        {shouldShowBlockedFallback ? (
          <div className="flex-1 sd-ambient-canvas flex items-center justify-center p-6 overflow-y-auto">
            <div className="liquid-glass-elevated rounded-glass-xl p-6 sm:p-8 max-w-lg w-full space-y-5">
              <div className="flex items-center gap-4">
                <WebsiteIcon
                  icon={site.icon}
                  name={site.name}
                  shape={settings.iconStyle}
                  probeOriginFavicons={settings.probeOriginFavicons}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 mb-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Iframe Embedding Restricted by Website
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                    {site.name}
                  </h2>
                  <p className="text-xs font-mono text-slate-500 truncate">{site.domain}</p>
                </div>
              </div>

              <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed space-y-2">
                <p>
                  {frameCheck.reason ||
                    `${site.domain} sends browser security headers (X-Frame-Options or CSP frame-ancestors) or requires top-level cookies that block third-party iframe embedding inside a web PWA.`}
                </p>
                {frameCheck.embedHint && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-900/[0.04] dark:bg-white/[0.05] p-3 rounded-xl">
                    {frameCheck.embedHint}
                  </p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => handleOpenExternal('popup')}
                  className="w-full"
                >
                  <AppWindow className="w-4 h-4" />
                  Open App Window
                </Button>
                <Button
                  variant="glass"
                  size="lg"
                  onClick={() => handleOpenExternal('new-tab')}
                  className="w-full"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open in New Tab
                </Button>
              </div>

              <div className="pt-2 border-t border-slate-200/60 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleOpenExternal('same-tab')}
                  className="text-slate-500 hover:text-slate-900 dark:hover:text-white underline"
                >
                  Open in current browser tab
                </button>
                <button
                  type="button"
                  onClick={() => setForceAttemptEmbed(true)}
                  className="font-medium text-accent hover:underline"
                >
                  Attempt Embedded View Anyway →
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative flex-1 min-h-0 overflow-hidden bg-white dark:bg-slate-950">
            <div
              className="w-full h-full origin-top-left"
              style={
                zoomScale !== 1
                  ? {
                      width: `${100 / zoomScale}%`,
                      height: `${100 / zoomScale}%`,
                      transform: `scale(${zoomScale})`,
                    }
                  : undefined
              }
            >
              <iframe
                key={`${site.id}-${reloadNonce}-${currentUrl}`}
                title={`${site.name} Embedded Workspace`}
                src={currentUrl}
                onLoad={() => setLoadedFrameKey(frameKey)}
                referrerPolicy={site.stripReferrer ? 'no-referrer' : 'strict-origin-when-cross-origin'}
                allow="fullscreen; clipboard-write; autoplay; encrypted-media; picture-in-picture"
                sandbox={
                  settings.sandboxEmbeddedFrames
                    ? 'allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-presentation'
                    : undefined
                }
                className="w-full h-full border-0 bg-white"
              />
            </div>

            {/* Non-intrusive Floating Compatibility Helper Pill */}
            {showFallbackAssist && site.embedStatus !== 'supported' && (
              <div className="absolute bottom-3 right-3 left-3 sm:left-auto z-20 liquid-glass-elevated rounded-2xl p-3 max-w-md flex items-center justify-between gap-3 shadow-xl">
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div className="text-xs leading-snug">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      Did {site.name} refuse to embed?
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      Some sites block iframes silently. Switch to direct launch or mark as working.
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={() => {
                      void updateWebsite(site.id, { embedStatus: 'supported' });
                      setAssistFrameKey(null);
                    }}
                    title="Remember that this site embeds properly"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    Works
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      void updateWebsite(site.id, {
                        embedStatus: 'blocked',
                        openMode: 'new-tab',
                      });
                      handleOpenExternal('new-tab');
                    }}
                  >
                    Open Direct
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Per-Website Side Notes Drawer */}
        {notesOpen && (
          <aside className="w-72 shrink-0 border-l border-slate-200/70 dark:border-white/10 liquid-glass p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                {site.name} Notes
              </span>
              <button
                type="button"
                onClick={() => setNotesOpen(false)}
                aria-label="Close notes"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              value={localNotes}
              onChange={(e) => setLocalNotes(e.target.value)}
              placeholder="Write workspace notes, URLs, or reminders for this site…"
              className="flex-1 w-full p-3 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-white/10 text-xs text-slate-800 dark:text-slate-100 resize-none focus:outline-none focus:ring-2 focus:ring-accent/50"
            />
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                void updateWebsite(site.id, { notes: localNotes });
                pushToast({ title: 'Saved Website Notes', variant: 'success' });
              }}
            >
              Save Notes
            </Button>
          </aside>
        )}
      </div>
    </div>
  );
};

export const WebsiteViewer: React.FC = () => {
  const {
    websites,
    settings,
    activeViewerSiteId,
    secondaryViewerSiteId,
    setSecondaryViewerSiteId,
    closeViewer,
  } = useWorkspace();

  const [chromeState, setChromeState] = useState<{ key: string; collapsed: boolean }>({
    key: `${activeViewerSiteId ?? ''}-${settings.autoCollapseToolbar}`,
    collapsed: settings.autoCollapseToolbar,
  });
  const currentChromeKey = `${activeViewerSiteId ?? ''}-${settings.autoCollapseToolbar}`;
  const chromeCollapsed =
    chromeState.key === currentChromeKey ? chromeState.collapsed : settings.autoCollapseToolbar;
  const setChromeCollapsed = (collapsed: boolean) =>
    setChromeState({ key: currentChromeKey, collapsed });

  const [isFullscreen, setIsFullscreen] = useState(false);

  const primarySite = useMemo(
    () => websites.find((w) => w.id === activeViewerSiteId) ?? null,
    [websites, activeViewerSiteId],
  );

  const secondarySite = useMemo(
    () => websites.find((w) => w.id === secondaryViewerSiteId) ?? null,
    [websites, secondaryViewerSiteId],
  );

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (!primarySite) return null;

  const supportsFullscreenApi =
    typeof document !== 'undefined' && Boolean(document.documentElement.requestFullscreen);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen gesture refusals
    }
  };

  const otherSites = websites.filter((w) => w.id !== primarySite.id);

  return (
    <div
      role="region"
      aria-label={`${primarySite.name} App Workspace`}
      className="fixed inset-0 z-40 sd-ambient-canvas flex flex-col p-2 sm:p-3 gap-2 pt-safe pb-safe"
    >
      {/* Top Floating Liquid Glass App Bar (or Minimal Pill when collapsed) */}
      {chromeCollapsed ? (
        <div className="fixed top-3 right-4 z-50 flex items-center gap-1.5 liquid-glass-elevated rounded-full px-3 py-1.5 shadow-lg">
          <button
            type="button"
            onClick={closeViewer}
            className="text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-accent flex items-center gap-1"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Library
          </button>
          <span className="text-slate-300 dark:text-slate-600">|</span>
          <button
            type="button"
            onClick={() => setChromeCollapsed(false)}
            aria-label="Expand viewer toolbar"
            className="text-xs text-accent flex items-center gap-1 font-medium"
          >
            <ChevronDown className="w-3.5 h-3.5" />
            Controls
          </button>
        </div>
      ) : (
        <header className="liquid-glass-elevated rounded-2xl px-3.5 py-2 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="subtle" size="sm" onClick={closeViewer}>
              <LayoutGrid className="w-4 h-4" />
              <span>Library</span>
            </Button>

            <div className="flex items-center gap-2.5 min-w-0">
              <WebsiteIcon
                icon={primarySite.icon}
                name={primarySite.name}
                shape={settings.iconStyle}
                probeOriginFavicons={settings.probeOriginFavicons}
                size="sm"
              />
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {primarySite.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {primarySite.domain}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Desktop Split-Screen Selector */}
            {otherSites.length > 0 && (
              <div className="hidden lg:flex items-center gap-1.5">
                <Columns2 className="w-4 h-4 text-slate-400" />
                <select
                  aria-label="Split View Secondary Website"
                  value={secondaryViewerSiteId || ''}
                  onChange={(e) => setSecondaryViewerSiteId(e.target.value || null)}
                  className="h-8 px-2.5 rounded-full bg-slate-900/5 dark:bg-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
                >
                  <option value="">Single App View</option>
                  {otherSites.map((s) => (
                    <option key={s.id} value={s.id}>
                      Split with: {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {supportsFullscreenApi && (
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-900/8 dark:hover:bg-white/10"
              >
                {isFullscreen ? (
                  <Minimize className="w-4 h-4" />
                ) : (
                  <Maximize className="w-4 h-4" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setChromeCollapsed(true)}
              aria-label="Minimize viewer toolbar"
              title="Minimize toolbar for fullscreen focus"
              className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-900/8 dark:hover:bg-white/10"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      {/* Primary + Optional Split Secondary Panes */}
      <div className="flex-1 min-h-0 flex gap-2.5">
        <ViewerPane
          key={`${primarySite.id}-${primarySite.launchUrl}`}
          site={primarySite}
        />
        {secondarySite && (
          <div className="hidden lg:flex flex-1 min-w-0 min-h-0">
            <ViewerPane
              key={`${secondarySite.id}-${secondarySite.launchUrl}-split`}
              site={secondarySite}
              isSplitSecondary
              onCloseSecondary={() => setSecondaryViewerSiteId(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
};
