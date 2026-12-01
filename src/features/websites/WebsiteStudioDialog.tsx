import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Upload,
  Star,
  Sparkles,
  ShieldCheck,
  ExternalLink,
  AlertCircle,
  X,
  Globe,
} from 'lucide-react';
import type {
  AppSettings,
  Collection,
  IconType,
  OpenMode,
  WebsiteCategory,
  WebsiteEntry,
} from '../../types/models';
import { createId, cn } from '../../utils/cn';
import {
  validateAndNormalizeUrl,
  inspectWebsiteUrl,
  deriveMonogram,
  type SiteRecognitionInfo,
} from '../../utils/url';
import { CATEGORY_LABELS } from '../../utils/library';
import { WebsiteIcon } from '../../components/ui/WebsiteIcon';
import { GLYPH_OPTIONS } from '../../components/ui/glyphCatalog';
import { GlassSwitch } from '../../components/ui/GlassSwitch';

export interface QuickSuggestion {
  label: string;
  url: string;
  subtitle: string;
}

const OPTIONAL_EXAMPLES: QuickSuggestion[] = [
  { label: 'Spotify', url: 'https://open.spotify.com', subtitle: 'Music streaming' },
  { label: 'YouTube', url: 'https://www.youtube.com', subtitle: 'Video platform' },
  { label: 'YouTube Music', url: 'https://music.youtube.com', subtitle: 'Music library' },
  { label: 'ChatGPT', url: 'https://chatgpt.com', subtitle: 'AI workspace' },
  { label: 'Wikipedia', url: 'https://en.wikipedia.org', subtitle: 'Embed-friendly reference' },
  { label: 'Netflix', url: 'https://www.netflix.com', subtitle: 'Cinema & shows' },
  { label: 'Discord', url: 'https://discord.com/app', subtitle: 'Communities' },
  { label: 'Reddit', url: 'https://www.reddit.com', subtitle: 'Discussions' },
  { label: 'Gmail', url: 'https://mail.google.com', subtitle: 'Email inbox' },
  { label: 'Google Drive', url: 'https://drive.google.com', subtitle: 'Cloud files' },
];

const COLOR_SWATCHES = [
  { bg: '#0f2942', accent: '#38bdf8', label: 'Ocean' },
  { bg: '#0f291e', accent: '#1db954', label: 'Emerald' },
  { bg: '#2c0d16', accent: '#ff2d55', label: 'Crimson' },
  { bg: '#1b1d42', accent: '#818cf8', label: 'Indigo' },
  { bg: '#26143b', accent: '#c084fc', label: 'Violet' },
  { bg: '#331c0d', accent: '#fb923c', label: 'Amber' },
  { bg: '#131d2e', accent: '#64748b', label: 'Slate' },
  { bg: '#2d1224', accent: '#f472b6', label: 'Rose' },
];

interface WebsiteStudioDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingEntry?: WebsiteEntry | null;
  collections: Collection[];
  existingWebsites: WebsiteEntry[];
  settings: AppSettings;
  defaultCollectionId?: string;
  onSave: (entry: WebsiteEntry, isEdit: boolean) => Promise<void>;
}

export const WebsiteStudioDialog: React.FC<WebsiteStudioDialogProps> = (props) => {
  const studioKey = `${props.open ? 'open' : 'closed'}-${props.editingEntry?.id ?? 'new'}-${props.defaultCollectionId ?? 'all'}`;
  return <WebsiteStudioDialogInner key={studioKey} {...props} />;
};

const WebsiteStudioDialogInner: React.FC<WebsiteStudioDialogProps> = ({
  open,
  onOpenChange,
  editingEntry,
  collections,
  existingWebsites,
  settings,
  defaultCollectionId,
  onSave,
}) => {
  const isEditing = Boolean(editingEntry);

  const initialRecognition = editingEntry
    ? inspectWebsiteUrl(editingEntry.url, { fetchRemoteFavicons: settings.fetchRemoteFavicons })
    : null;

  const [step, setStep] = useState<1 | 2 | 3>(editingEntry ? 2 : 1);
  const [urlInput, setUrlInput] = useState(editingEntry?.url ?? '');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [recognition, setRecognition] = useState<SiteRecognitionInfo | null>(initialRecognition);

  // Step 2: Identity & Appearance
  const [name, setName] = useState(editingEntry?.name ?? '');
  const [nameTouched, setNameTouched] = useState(Boolean(editingEntry));
  const [description, setDescription] = useState(editingEntry?.description ?? '');
  const [category, setCategory] = useState<WebsiteCategory>(editingEntry?.category ?? 'other');
  const [selectedCollections, setSelectedCollections] = useState<string[]>(
    editingEntry
      ? editingEntry.collectionIds
      : defaultCollectionId && defaultCollectionId !== 'all'
        ? [defaultCollectionId]
        : [],
  );
  const [iconType, setIconType] = useState<IconType>(
    editingEntry ? editingEntry.iconType : settings.fetchRemoteFavicons ? 'auto' : 'monogram',
  );
  const [customIconDataUrl, setCustomIconDataUrl] = useState<string | undefined>(
    editingEntry?.customIconDataUrl,
  );
  const [iconMonogram, setIconMonogram] = useState(
    editingEntry ? editingEntry.iconMonogram || deriveMonogram(editingEntry.name) : 'SD',
  );
  const [iconGlyph, setIconGlyph] = useState(editingEntry?.iconGlyph || 'globe');
  const [iconBackground, setIconBackground] = useState(editingEntry?.iconBackground ?? '#0f2942');
  const [accentColor, setAccentColor] = useState(
    editingEntry?.accentColor ?? (settings.accentColor || '#38bdf8'),
  );
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Step 3: Advanced Per-Website Preferences
  const [launchUrlInput, setLaunchUrlInput] = useState(
    editingEntry ? editingEntry.launchUrl || editingEntry.url : '',
  );
  const [launchUrlError, setLaunchUrlError] = useState<string | null>(null);
  const [openMode, setOpenMode] = useState<OpenMode>(
    editingEntry?.openMode ?? settings.defaultOpenMode,
  );
  const [attemptEmbed, setAttemptEmbed] = useState(
    editingEntry?.attemptEmbed ?? settings.preferEmbeddedWhenSupported,
  );
  const [externalNavigation, setExternalNavigation] = useState<'new-tab' | 'in-viewer'>(
    editingEntry?.externalNavigation ?? settings.defaultExternalNavigation,
  );
  const [keepAwake, setKeepAwake] = useState(editingEntry?.keepAwake ?? false);
  const [stripTrackingParams, setStripTrackingParams] = useState(
    editingEntry?.stripTrackingParams ?? settings.stripTrackingParametersGlobal,
  );
  const [isFavorite, setIsFavorite] = useState(editingEntry?.isFavorite ?? false);
  const [notes, setNotes] = useState(editingEntry?.notes ?? '');
  const [saving, setSaving] = useState(false);

  const normalizedCheck = urlInput.trim()
    ? validateAndNormalizeUrl(urlInput, { stripTracking: stripTrackingParams })
    : null;

  const duplicateDomainEntries = React.useMemo(() => {
    if (!normalizedCheck?.valid || !normalizedCheck.domain) return [];
    return existingWebsites.filter(
      (w) => w.domain === normalizedCheck.domain && w.id !== editingEntry?.id,
    );
  }, [normalizedCheck, existingWebsites, editingEntry]);

  const handleInspectAndProceed = (overrideUrl?: string) => {
    const raw = overrideUrl ?? urlInput;
    const res = validateAndNormalizeUrl(raw, { stripTracking: stripTrackingParams });
    if (!res.valid || !res.normalizedUrl) {
      setUrlError(res.error ?? 'Invalid website URL.');
      return;
    }

    setUrlError(null);
    setUrlInput(res.normalizedUrl);
    const info = inspectWebsiteUrl(res.normalizedUrl, {
      fetchRemoteFavicons: settings.fetchRemoteFavicons,
    });
    setRecognition(info);

    if (!isEditing) {
      if (!nameTouched || !name.trim()) {
        const suffix =
          existingWebsites.filter((w) => w.domain === info.domain).length > 0
            ? ` (${existingWebsites.filter((w) => w.domain === info.domain).length + 1})`
            : '';
        setName(`${info.suggestedName}${suffix}`);
      }
      setCategory(info.category);
      setIconMonogram(info.monogram);
      setIconGlyph(info.glyph);
      setIconBackground(info.iconBackground);
      setAccentColor(info.accentColor);
      setLaunchUrlInput(res.normalizedUrl);
      setAttemptEmbed(info.embedCompatibility.likelyEmbeddable);
      if (!info.embedCompatibility.likelyEmbeddable && settings.defaultOpenMode === 'smart') {
        setOpenMode('smart');
      }
    } else if (!name.trim()) {
      setName(info.suggestedName);
    }

    setStep(2);
  };

  const handleCustomIconUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a PNG, JPEG, WebP, or SVG image file.');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setUploadError('Custom icon must be 1.5 MB or smaller for fast IndexedDB storage.');
      return;
    }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomIconDataUrl(reader.result);
        setIconType('custom');
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleCollection = (colId: string) => {
    setSelectedCollections((prev) =>
      prev.includes(colId) ? prev.filter((id) => id !== colId) : [...prev, colId],
    );
  };

  const handleFinalSave = async () => {
    const baseValidation = validateAndNormalizeUrl(urlInput, {
      stripTracking: stripTrackingParams,
    });
    if (!baseValidation.valid || !baseValidation.normalizedUrl || !baseValidation.domain) {
      setUrlError(baseValidation.error ?? 'Invalid website URL.');
      setStep(1);
      return;
    }

    const effectiveLaunchInput = launchUrlInput.trim() || baseValidation.normalizedUrl;
    const launchValidation = validateAndNormalizeUrl(effectiveLaunchInput, {
      stripTracking: stripTrackingParams,
    });
    if (!launchValidation.valid || !launchValidation.normalizedUrl) {
      setLaunchUrlError(launchValidation.error ?? 'Invalid launch URL.');
      setStep(3);
      return;
    }

    const cleanName = name.trim() || deriveMonogram(baseValidation.domain);
    const now = new Date().toISOString();

    const entry: WebsiteEntry = {
      id: editingEntry?.id ?? createId('site'),
      name: cleanName.slice(0, 80),
      url: baseValidation.normalizedUrl,
      launchUrl: launchValidation.normalizedUrl,
      domain: baseValidation.domain,
      description: description.trim().slice(0, 280),
      category,
      collectionIds: selectedCollections,
      iconType,
      iconUrl: recognition?.faviconCandidates[0] ?? editingEntry?.iconUrl,
      customIconDataUrl: iconType === 'custom' ? customIconDataUrl : editingEntry?.customIconDataUrl,
      iconMonogram: (iconMonogram.trim() || deriveMonogram(cleanName)).slice(0, 3).toUpperCase(),
      iconGlyph,
      iconBackground,
      accentColor,
      isFavorite,
      openMode,
      attemptEmbed,
      externalNavigation,
      keepAwake,
      stripTrackingParams,
      notes: notes.slice(0, 2000),
      sortIndex: editingEntry?.sortIndex ?? existingWebsites.length,
      openCount: editingEntry?.openCount ?? 0,
      createdAt: editingEntry?.createdAt ?? now,
      updatedAt: now,
      lastOpenedAt: editingEntry?.lastOpenedAt ?? null,
      lastEmbedStatus:
        editingEntry?.lastEmbedStatus ??
        (recognition && !recognition.embedCompatibility.likelyEmbeddable ? 'blocked' : 'unknown'),
    };

    setSaving(true);
    try {
      await onSave(entry, isEditing);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const previewUrl =
    (normalizedCheck?.valid && normalizedCheck.normalizedUrl) || 'https://example.com';

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="liquid-glass-elevated fixed inset-x-3 top-[4dvh] bottom-[4dvh] z-50 mx-auto flex max-w-2xl flex-col overflow-hidden rounded-[28px] focus:outline-none md:inset-x-auto md:top-1/2 md:bottom-auto md:max-h-[88dvh] md:w-full md:-translate-y-1/2"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--sd-glass-border)] px-5 py-4 md:px-6">
            <div>
              <Dialog.Title className="text-lg font-bold tracking-tight text-[var(--sd-text-primary)]">
                {isEditing ? `Edit ${editingEntry?.name}` : 'Add Website to SiteDeck'}
              </Dialog.Title>
              <div className="mt-1 flex items-center gap-2 text-xs text-[var(--sd-text-muted)]">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={cn(
                    'rounded-full px-2 py-0.5 font-medium transition',
                    step === 1
                      ? 'bg-[var(--sd-accent)]/15 text-[var(--sd-accent)]'
                      : 'hover:text-[var(--sd-text-primary)]',
                  )}
                >
                  1. Address
                </button>
                <span>›</span>
                <button
                  type="button"
                  disabled={!normalizedCheck?.valid && !isEditing}
                  onClick={() => handleInspectAndProceed()}
                  className={cn(
                    'rounded-full px-2 py-0.5 font-medium transition disabled:opacity-40',
                    step === 2
                      ? 'bg-[var(--sd-accent)]/15 text-[var(--sd-accent)]'
                      : 'hover:text-[var(--sd-text-primary)]',
                  )}
                >
                  2. Customize
                </button>
                <span>›</span>
                <button
                  type="button"
                  disabled={!normalizedCheck?.valid && !isEditing}
                  onClick={() => {
                    if (step === 1) handleInspectAndProceed();
                    setStep(3);
                  }}
                  className={cn(
                    'rounded-full px-2 py-0.5 font-medium transition disabled:opacity-40',
                    step === 3
                      ? 'bg-[var(--sd-accent)]/15 text-[var(--sd-accent)]'
                      : 'hover:text-[var(--sd-text-primary)]',
                  )}
                >
                  3. Behavior
                </button>
              </div>
            </div>

            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close dialog"
                className="liquid-glass-pill rounded-full p-2 text-[var(--sd-text-secondary)] transition hover:text-[var(--sd-text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-5 py-5 md:px-6">
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="sitedeck-url-input"
                    className="block text-sm font-semibold text-[var(--sd-text-primary)]"
                  >
                    Website URL
                  </label>
                  <p className="mt-0.5 text-xs text-[var(--sd-text-secondary)]">
                    Enter any HTTP or HTTPS web address. SiteDeck automatically detects its domain,
                    icon candidates, and frame compatibility.
                  </p>

                  <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                    <div className="relative flex-1">
                      <Globe className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--sd-text-muted)]" />
                      <input
                        id="sitedeck-url-input"
                        type="text"
                        inputMode="url"
                        autoFocus
                        value={urlInput}
                        onChange={(e) => {
                          setUrlInput(e.target.value);
                          if (urlError) setUrlError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleInspectAndProceed();
                          }
                        }}
                        placeholder="https://open.spotify.com or any custom URL..."
                        className="w-full rounded-2xl border border-[var(--sd-glass-border)] bg-black/[0.03] py-3 pr-4 pl-10 text-sm text-[var(--sd-text-primary)] placeholder:text-[var(--sd-text-muted)] focus:border-[var(--sd-accent)] focus:ring-2 focus:ring-[var(--sd-accent)]/25 focus:outline-none dark:bg-white/[0.05]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInspectAndProceed()}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[var(--sd-accent)] px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-95"
                    >
                      Continue
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  {urlError && (
                    <div
                      role="alert"
                      className="mt-2.5 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500 dark:text-rose-300"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{urlError}</span>
                    </div>
                  )}
                </div>

                {duplicateDomainEntries.length > 0 && (
                  <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
                    <p className="font-semibold">
                      Multiple entries for {normalizedCheck?.domain} ({duplicateDomainEntries.length}{' '}
                      already saved)
                    </p>
                    <p className="mt-1 opacity-90">
                      You can save separate entries (e.g., Personal vs. Work or specific playlist/workspace
                      URLs) with custom names and icons. Note: browser PWAs share cookie storage across
                      tabs of the same browser profile rather than creating isolated OS cookie stores.
                    </p>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wider text-[var(--sd-text-muted)] uppercase">
                      Quick-Fill Examples (Optional)
                    </span>
                    <span className="text-[11px] text-[var(--sd-text-muted)]">
                      Any valid URL works
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {OPTIONAL_EXAMPLES.map((ex) => {
                      const info = inspectWebsiteUrl(ex.url, {
                        fetchRemoteFavicons: settings.fetchRemoteFavicons,
                      });
                      return (
                        <button
                          key={ex.url}
                          type="button"
                          onClick={() => {
                            setUrlInput(ex.url);
                            handleInspectAndProceed(ex.url);
                          }}
                          className="liquid-glass-pill flex items-center gap-2.5 rounded-2xl p-2.5 text-left transition hover:scale-[1.01] hover:border-[var(--sd-accent)]/50"
                        >
                          <WebsiteIcon
                            name={ex.label}
                            url={ex.url}
                            iconType="monogram"
                            iconMonogram={info.monogram}
                            iconBackground={info.iconBackground}
                            accentColor={info.accentColor}
                            size="sm"
                            shape={settings.iconShape}
                            fetchRemoteFavicons={false}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[var(--sd-text-primary)]">
                              {ex.label}
                            </p>
                            <p className="truncate text-[11px] text-[var(--sd-text-muted)]">
                              {ex.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl bg-black/[0.03] p-3.5 text-xs text-[var(--sd-text-secondary)] dark:bg-white/[0.04]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <p>
                    <strong>Zero-Proxy Privacy:</strong> SiteDeck parses URLs locally on your device
                    and never sends your web addresses to third-party scraping servers.
                  </p>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                {/* Live App Card Preview */}
                <div className="liquid-glass flex items-center gap-4 rounded-3xl p-4">
                  <WebsiteIcon
                    name={name || 'Web App'}
                    url={previewUrl}
                    iconType={iconType}
                    iconUrl={recognition?.faviconCandidates[0]}
                    customIconDataUrl={customIconDataUrl}
                    iconMonogram={iconMonogram}
                    iconGlyph={iconGlyph}
                    iconBackground={iconBackground}
                    accentColor={accentColor}
                    size="lg"
                    shape={settings.iconShape}
                    fetchRemoteFavicons={settings.fetchRemoteFavicons}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[var(--sd-accent)]/15 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--sd-accent)] uppercase">
                        Live Preview
                      </span>
                      {isFavorite && (
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      )}
                    </div>
                    <h3 className="mt-1 truncate text-base font-bold text-[var(--sd-text-primary)]">
                      {name.trim() || 'Untitled App'}
                    </h3>
                    <p className="truncate text-xs text-[var(--sd-text-muted)]">
                      {normalizedCheck?.domain || 'example.com'}
                    </p>
                    {description.trim() && (
                      <p className="mt-1 line-clamp-1 text-xs text-[var(--sd-text-secondary)]">
                        {description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsFavorite((v) => !v)}
                    aria-label={isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                    className={cn(
                      'liquid-glass-pill flex h-10 w-10 items-center justify-center rounded-2xl transition',
                      isFavorite ? 'text-amber-400' : 'text-[var(--sd-text-muted)]',
                    )}
                  >
                    <Star className={cn('h-4 w-4', isFavorite && 'fill-amber-400')} />
                  </button>
                </div>

                {/* Compatibility notice if site blocks framing */}
                {recognition && !recognition.embedCompatibility.likelyEmbeddable && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-sky-400/30 bg-sky-500/10 p-3.5 text-xs text-[var(--sd-text-secondary)]">
                    <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                    <div>
                      <p className="font-semibold text-[var(--sd-text-primary)]">
                        Smart Launch Detected for {recognition.domain}
                      </p>
                      <p className="mt-0.5 leading-relaxed">
                        {recognition.embedCompatibility.reason} SiteDeck’s Smart Launch mode will
                        handle this cleanly without showing a broken frame.
                      </p>
                    </div>
                  </div>
                )}

                {/* App Name & Category */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="sitedeck-name-input"
                      className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                    >
                      App Name
                    </label>
                    <input
                      id="sitedeck-name-input"
                      type="text"
                      maxLength={80}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setNameTouched(true);
                      }}
                      placeholder="My App"
                      className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-black/[0.03] px-3.5 py-2.5 text-sm text-[var(--sd-text-primary)] focus:border-[var(--sd-accent)] focus:outline-none dark:bg-white/[0.05]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="sitedeck-category-select"
                      className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                    >
                      Category
                    </label>
                    <select
                      id="sitedeck-category-select"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as WebsiteCategory)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-[var(--sd-bg-primary)] px-3.5 py-2.5 text-sm text-[var(--sd-text-primary)] focus:border-[var(--sd-accent)] focus:outline-none"
                    >
                      {(Object.keys(CATEGORY_LABELS) as WebsiteCategory[]).map((cat) => (
                        <option key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Optional Description */}
                <div>
                  <label
                    htmlFor="sitedeck-description-input"
                    className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                  >
                    Short Description (Optional)
                  </label>
                  <input
                    id="sitedeck-description-input"
                    type="text"
                    maxLength={280}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Personal workspace, playlists, client portal..."
                    className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-black/[0.03] px-3.5 py-2.5 text-sm text-[var(--sd-text-primary)] focus:border-[var(--sd-accent)] focus:outline-none dark:bg-white/[0.05]"
                  />
                </div>

                {/* Icon Mode Selector */}
                <div>
                  <span className="block text-xs font-semibold text-[var(--sd-text-secondary)]">
                    Icon Style
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(
                      [
                        { id: 'auto', label: 'Site Favicon' },
                        { id: 'monogram', label: 'Monogram' },
                        { id: 'glyph', label: 'Symbol Glyph' },
                        { id: 'custom', label: 'Upload Image' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setIconType(mode.id)}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-xs font-semibold transition',
                          iconType === mode.id
                            ? 'border-[var(--sd-accent)] bg-[var(--sd-accent)]/15 text-[var(--sd-accent)]'
                            : 'border-[var(--sd-glass-border)] text-[var(--sd-text-secondary)] hover:text-[var(--sd-text-primary)]',
                        )}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>

                  {iconType === 'monogram' && (
                    <div className="mt-3">
                      <label
                        htmlFor="sitedeck-monogram-input"
                        className="block text-xs text-[var(--sd-text-muted)]"
                      >
                        Monogram Letters (1–3 characters)
                      </label>
                      <input
                        id="sitedeck-monogram-input"
                        type="text"
                        maxLength={3}
                        value={iconMonogram}
                        onChange={(e) => setIconMonogram(e.target.value.toUpperCase())}
                        className="mt-1 w-28 rounded-xl border border-[var(--sd-glass-border)] bg-black/[0.03] px-3 py-2 text-center text-sm font-bold tracking-wider uppercase dark:bg-white/[0.05]"
                      />
                    </div>
                  )}

                  {iconType === 'glyph' && (
                    <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-9">
                      {GLYPH_OPTIONS.map((g) => {
                        const GIcon = g.Icon;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            title={g.label}
                            aria-label={`Select ${g.label} icon`}
                            onClick={() => setIconGlyph(g.id)}
                            className={cn(
                              'flex h-10 items-center justify-center rounded-xl border transition',
                              iconGlyph === g.id
                                ? 'border-[var(--sd-accent)] bg-[var(--sd-accent)]/15 text-[var(--sd-accent)]'
                                : 'border-[var(--sd-glass-border)] text-[var(--sd-text-secondary)]',
                            )}
                          >
                            <GIcon className="h-4 w-4" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {iconType === 'custom' && (
                    <div className="mt-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--sd-glass-border)] bg-black/[0.03] px-4 py-2.5 text-xs font-semibold text-[var(--sd-text-primary)] transition hover:border-[var(--sd-accent)] dark:bg-white/[0.05]">
                        <Upload className="h-4 w-4" />
                        <span>Choose Custom Icon Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCustomIconUpload}
                          className="sr-only"
                        />
                      </label>
                      {uploadError && (
                        <p className="mt-1.5 text-xs text-rose-400">{uploadError}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Color Palette */}
                <div>
                  <span className="block text-xs font-semibold text-[var(--sd-text-secondary)]">
                    Icon Surface & Accent Color
                  </span>
                  <div className="mt-2 flex flex-wrap items-center gap-2.5">
                    {COLOR_SWATCHES.map((sw) => {
                      const active =
                        accentColor.toLowerCase() === sw.accent.toLowerCase() &&
                        iconBackground.toLowerCase() === sw.bg.toLowerCase();
                      return (
                        <button
                          key={sw.label}
                          type="button"
                          title={sw.label}
                          aria-label={`Color theme ${sw.label}`}
                          onClick={() => {
                            setIconBackground(sw.bg);
                            setAccentColor(sw.accent);
                          }}
                          className={cn(
                            'flex h-9 w-9 items-center justify-center rounded-full border-2 transition',
                            active ? 'scale-110 border-white shadow-md' : 'border-transparent',
                          )}
                          style={{
                            background: `linear-gradient(135deg, ${sw.bg}, ${sw.accent})`,
                          }}
                        >
                          {active && <Check className="h-4 w-4 text-white" />}
                        </button>
                      );
                    })}

                    <div className="ml-auto flex items-center gap-2 text-xs text-[var(--sd-text-muted)]">
                      <label className="flex items-center gap-1.5">
                        <span>BG</span>
                        <input
                          type="color"
                          aria-label="Custom icon background color"
                          value={iconBackground}
                          onChange={(e) => setIconBackground(e.target.value)}
                          className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent"
                        />
                      </label>
                      <label className="flex items-center gap-1.5">
                        <span>Accent</span>
                        <input
                          type="color"
                          aria-label="Custom accent color"
                          value={accentColor}
                          onChange={(e) => setAccentColor(e.target.value)}
                          className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Collections assignment */}
                {collections.length > 0 && (
                  <div>
                    <span className="block text-xs font-semibold text-[var(--sd-text-secondary)]">
                      Collections
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {collections.map((col) => {
                        const active = selectedCollections.includes(col.id);
                        return (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => toggleCollection(col.id)}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition',
                              active
                                ? 'border-[var(--sd-accent)] bg-[var(--sd-accent)]/15 text-[var(--sd-accent)]'
                                : 'border-[var(--sd-glass-border)] text-[var(--sd-text-secondary)]',
                            )}
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: col.color }}
                            />
                            {col.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="sitedeck-launch-url-input"
                    className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                  >
                    Custom Launch URL (Optional Deep Link)
                  </label>
                  <p className="mt-0.5 text-[11px] text-[var(--sd-text-muted)]">
                    Start directly on a specific playlist, dashboard, channel, or account path.
                  </p>
                  <input
                    id="sitedeck-launch-url-input"
                    type="text"
                    inputMode="url"
                    value={launchUrlInput}
                    onChange={(e) => {
                      setLaunchUrlInput(e.target.value);
                      if (launchUrlError) setLaunchUrlError(null);
                    }}
                    placeholder={previewUrl}
                    className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-black/[0.03] px-3.5 py-2.5 text-sm text-[var(--sd-text-primary)] focus:border-[var(--sd-accent)] focus:outline-none dark:bg-white/[0.05]"
                  />
                  {launchUrlError && (
                    <p className="mt-1 text-xs text-rose-400">{launchUrlError}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sitedeck-open-mode"
                    className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                  >
                    Preferred Opening Behavior
                  </label>
                  <select
                    id="sitedeck-open-mode"
                    value={openMode}
                    onChange={(e) => setOpenMode(e.target.value as OpenMode)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-[var(--sd-bg-primary)] px-3.5 py-2.5 text-sm text-[var(--sd-text-primary)] focus:border-[var(--sd-accent)] focus:outline-none"
                  >
                    <option value="smart">
                      Smart App View (Dedicated viewer with automatic frame-block fallback)
                    </option>
                    <option value="embedded">
                      Embedded Viewer First (Always open inside SiteDeck viewer shell)
                    </option>
                    <option value="new-tab">
                      Direct Standalone Tab / Window (Best for OAuth, DRM audio & blocked frames)
                    </option>
                    <option value="same-tab">
                      Replace Current Tab (Navigate directly in current window)
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sitedeck-external-nav"
                    className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                  >
                    External Link Handling Preference
                  </label>
                  <select
                    id="sitedeck-external-nav"
                    value={externalNavigation}
                    onChange={(e) =>
                      setExternalNavigation(e.target.value as 'new-tab' | 'in-viewer')
                    }
                    className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-[var(--sd-bg-primary)] px-3.5 py-2.5 text-sm text-[var(--sd-text-primary)] focus:border-[var(--sd-accent)] focus:outline-none"
                  >
                    <option value="new-tab">Open external links in a separate browser tab</option>
                    <option value="in-viewer">Keep sub-navigation inside viewer address bar</option>
                  </select>
                </div>

                <div className="space-y-3 rounded-2xl border border-[var(--sd-glass-border)] bg-black/[0.02] p-4 dark:bg-white/[0.03]">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[var(--sd-text-primary)]">
                        Attempt Embedded Frame in Viewer
                      </p>
                      <p className="text-xs text-[var(--sd-text-muted)]">
                        When disabled, SiteDeck Viewer shows a rich launch console instead of loading
                        an iframe.
                      </p>
                    </div>
                    <GlassSwitch
                      checked={attemptEmbed}
                      onCheckedChange={setAttemptEmbed}
                      ariaLabel="Attempt embedded frame"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-[var(--sd-glass-border)] pt-3">
                    <div>
                      <p className="text-sm font-medium text-[var(--sd-text-primary)]">
                        Keep Screen Awake in Viewer
                      </p>
                      <p className="text-xs text-[var(--sd-text-muted)]">
                        Requests the browser Screen Wake Lock API while viewing this app (where
                        supported, including iOS 18.4+ and desktop).
                      </p>
                    </div>
                    <GlassSwitch
                      checked={keepAwake}
                      onCheckedChange={setKeepAwake}
                      ariaLabel="Keep screen awake"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-[var(--sd-glass-border)] pt-3">
                    <div>
                      <p className="text-sm font-medium text-[var(--sd-text-primary)]">
                        Strip Tracking Query Parameters
                      </p>
                      <p className="text-xs text-[var(--sd-text-muted)]">
                        Removes utm_*, fbclid, gclid, and ad-click trackers from launch URLs.
                      </p>
                    </div>
                    <GlassSwitch
                      checked={stripTrackingParams}
                      onCheckedChange={setStripTrackingParams}
                      ariaLabel="Strip tracking parameters"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sitedeck-notes-input"
                    className="block text-xs font-semibold text-[var(--sd-text-secondary)]"
                  >
                    Personal Website Notes (Stored Locally Only)
                  </label>
                  <textarea
                    id="sitedeck-notes-input"
                    rows={3}
                    maxLength={2000}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Workspace tips, non-sensitive reminders, keyboard shortcuts... (Never store passwords here)"
                    className="mt-1.5 w-full rounded-xl border border-[var(--sd-glass-border)] bg-black/[0.03] p-3 text-sm text-[var(--sd-text-primary)] focus:border-[var(--sd-accent)] focus:outline-none dark:bg-white/[0.05]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-[var(--sd-glass-border)] px-5 py-4 md:px-6">
            <div>
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--sd-text-primary)] transition hover:opacity-90"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              {step === 2 && (
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[var(--sd-text-primary)] transition hover:opacity-90"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--sd-accent)]" />
                  Advanced Settings
                </button>
              )}

              {step === 1 ? (
                <button
                  type="button"
                  onClick={() => handleInspectAndProceed()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--sd-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-95"
                >
                  Inspect Website
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleFinalSave}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--sd-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-95 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Save to Library'}
                </button>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
