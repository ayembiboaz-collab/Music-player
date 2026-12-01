import React, { useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Globe,
  Info,
  Layers,
  Sparkles,
  Star,
  Upload,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import type { EmbedPolicy, OpenMode, WebsiteIconType } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { Switch } from '../../components/ui/Switch';
import { WebsiteIcon } from '../../components/ui/WebsiteIcon';
import { GLYPH_KEYS, GLYPH_REGISTRY } from '../../components/ui/GlyphLibrary';
import {
  ICON_COLOR_PRESETS,
  WEBSITE_CATEGORIES,
  deriveMonogram,
  discoverWebsiteMetadata,
} from '../../utils/metadata';
import { OPTIONAL_STARTER_EXAMPLES } from '../../utils/seedGenerator';
import { validateAndNormalizeUrl } from '../../utils/url';
import { WebsiteFormInputSchema, type WebsiteFormValues } from '../../utils/validation';
import { cn } from '../../utils/cn';

const STEP_LABELS = [
  { step: 1, title: 'Enter URL' },
  { step: 2, title: 'Site Info' },
  { step: 3, title: 'Customize' },
  { step: 4, title: 'Advanced' },
  { step: 5, title: 'Review' },
] as const;

export const WebsiteWizardDialog: React.FC = () => {
  const { isAddWizardOpen, closeAddWizard, wizardPrefillUrl, editingWebsite, setEditingWebsite } =
    useWorkspace();

  const isEditMode = Boolean(editingWebsite);
  const isOpen = isAddWizardOpen || isEditMode;

  const handleClose = () => {
    if (editingWebsite) {
      setEditingWebsite(null);
    } else {
      closeAddWizard();
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <WebsiteWizardInner
        key={editingWebsite ? `edit-${editingWebsite.id}` : `add-${wizardPrefillUrl}`}
        onClose={handleClose}
      />
    </Dialog.Root>
  );
};

const WebsiteWizardInner: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    wizardPrefillUrl,
    editingWebsite,
    websites,
    collections,
    settings,
    saveNewWebsite,
    updateWebsite,
    pushToast,
  } = useWorkspace();

  const isEditMode = Boolean(editingWebsite);
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(isEditMode ? 3 : 1);
  const [urlStepError, setUrlStepError] = useState('');

  const initialValues: WebsiteFormValues = useMemo(
    () =>
      editingWebsite
        ? {
            name: editingWebsite.name,
            url: editingWebsite.url,
            launchUrl: editingWebsite.launchUrl,
            description: editingWebsite.description,
            category: editingWebsite.category,
            collectionIds: editingWebsite.collectionIds,
            isFavorite: editingWebsite.isFavorite,
            iconType: editingWebsite.icon.type,
            iconValue: editingWebsite.icon.value,
            iconBackground: editingWebsite.icon.background,
            accentColor: editingWebsite.icon.accentColor,
            monogram: editingWebsite.icon.monogram,
            openMode: editingWebsite.openMode,
            embedPolicy: editingWebsite.embedPolicy,
            zoomLevel: editingWebsite.zoomLevel,
            keepAwake: editingWebsite.keepAwake,
            stripReferrer: editingWebsite.stripReferrer,
            notes: editingWebsite.notes,
          }
        : {
            name: '',
            url: wizardPrefillUrl || '',
            launchUrl: '',
            description: '',
            category: 'Productivity',
            collectionIds: [],
            isFavorite: false,
            iconType: settings.probeOriginFavicons ? 'favicon' : 'monogram',
            iconValue: '',
            iconBackground: ICON_COLOR_PRESETS[0].bg,
            accentColor: ICON_COLOR_PRESETS[0].accent,
            monogram: 'SD',
            openMode: settings.defaultOpenMode,
            embedPolicy: 'auto',
            zoomLevel: 100,
            keepAwake: false,
            stripReferrer: settings.stripReferrerByDefault,
            notes: '',
          },
    [
      editingWebsite,
      wizardPrefillUrl,
      settings.defaultOpenMode,
      settings.probeOriginFavicons,
      settings.stripReferrerByDefault,
    ],
  );

  const form = useForm<WebsiteFormValues>({
    resolver: zodResolver(WebsiteFormInputSchema),
    defaultValues: initialValues,
    mode: 'onChange',
  });

  const watchedRaw = useWatch({ control: form.control });
  const watched: WebsiteFormValues = {
    ...initialValues,
    ...watchedRaw,
    collectionIds: watchedRaw.collectionIds ?? initialValues.collectionIds,
  };

  const discovered = useMemo(
    () => discoverWebsiteMetadata(watched.url || '', settings.probeOriginFavicons),
    [watched.url, settings.probeOriginFavicons],
  );

  const existingSameDomainEntries = useMemo(() => {
    if (!discovered) return [];
    return websites.filter(
      (w) => w.domain === discovered.domain && (!editingWebsite || w.id !== editingWebsite.id),
    );
  }, [discovered, websites, editingWebsite]);

  const handleClose = onClose;

  const handleInspectUrlAndContinue = () => {
    const check = validateAndNormalizeUrl(watched.url || '');
    if (!check.valid || !check.normalizedUrl) {
      setUrlStepError(check.error ?? 'Please enter a valid HTTP or HTTPS URL.');
      return;
    }
    setUrlStepError('');

    const meta = discoverWebsiteMetadata(check.normalizedUrl, settings.probeOriginFavicons);
    if (meta) {
      form.setValue('url', meta.normalizedUrl, { shouldValidate: true });
      if (!watched.launchUrl) {
        form.setValue('launchUrl', meta.normalizedUrl);
      }
      if (!watched.name) {
        const suffix =
          existingSameDomainEntries.length > 0
            ? ` (${existingSameDomainEntries.length + 1})`
            : '';
        const nextName = `${meta.suggestedName}${suffix}`;
        form.setValue('name', nextName, { shouldValidate: true });
        form.setValue('monogram', deriveMonogram(nextName));
      }
      if (!watched.description && meta.suggestedDescription) {
        form.setValue('description', meta.suggestedDescription);
      }
      form.setValue('category', meta.suggestedCategory);
      form.setValue('accentColor', meta.suggestedAccent);
      form.setValue('iconBackground', meta.suggestedBackground);
      form.setValue('openMode', meta.recommendedOpenMode);

      if (settings.probeOriginFavicons && meta.faviconCandidates.length > 0) {
        form.setValue('iconType', 'favicon');
        form.setValue('iconValue', meta.faviconCandidates[0]);
      } else {
        form.setValue('iconType', 'monogram');
        form.setValue('iconValue', meta.monogram);
      }
    }

    setCurrentStep(2);
  };

  const handleUploadCustomIcon = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast({
        title: 'Unsupported Icon File',
        description: 'Please upload a PNG, JPEG, WebP, or SVG image.',
        variant: 'error',
      });
      return;
    }
    if (file.size > 1_000_000) {
      pushToast({
        title: 'Icon File Too Large',
        description: 'Please choose an image smaller than 1 MB for fast local IndexedDB storage.',
        variant: 'warning',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        form.setValue('iconType', 'custom');
        form.setValue('iconValue', reader.result, { shouldValidate: true });
      }
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values: WebsiteFormValues) => {
    const normalizedPrimary = validateAndNormalizeUrl(values.url);
    if (!normalizedPrimary.valid || !normalizedPrimary.normalizedUrl || !normalizedPrimary.domain) {
      setUrlStepError(normalizedPrimary.error ?? 'Invalid URL');
      setCurrentStep(1);
      return;
    }

    const normalizedLaunch = values.launchUrl
      ? validateAndNormalizeUrl(values.launchUrl).normalizedUrl ?? normalizedPrimary.normalizedUrl
      : normalizedPrimary.normalizedUrl;

    const meta = discoverWebsiteMetadata(
      normalizedPrimary.normalizedUrl,
      settings.probeOriginFavicons,
    );

    const iconConfig = {
      type: values.iconType,
      value:
        values.iconType === 'favicon'
          ? values.iconValue || meta?.faviconCandidates[0] || ''
          : values.iconType === 'monogram'
            ? values.monogram.toUpperCase()
            : values.iconValue || 'Globe',
      candidates: meta?.faviconCandidates ?? [],
      background: values.iconBackground,
      accentColor: values.accentColor,
      monogram: (values.monogram || deriveMonogram(values.name)).slice(0, 4).toUpperCase(),
    };

    if (editingWebsite) {
      await updateWebsite(editingWebsite.id, {
        name: values.name.trim(),
        url: normalizedPrimary.normalizedUrl,
        launchUrl: normalizedLaunch,
        domain: normalizedPrimary.domain,
        description: values.description.trim(),
        category: values.category,
        collectionIds: values.collectionIds,
        isFavorite: values.isFavorite,
        icon: iconConfig,
        openMode: values.openMode,
        embedPolicy: values.embedPolicy,
        zoomLevel: values.zoomLevel,
        keepAwake: values.keepAwake,
        stripReferrer: values.stripReferrer,
        notes: values.notes,
      });
      pushToast({
        title: `Updated "${values.name.trim()}"`,
        variant: 'success',
      });
    } else {
      await saveNewWebsite({
        name: values.name.trim(),
        url: normalizedPrimary.normalizedUrl,
        launchUrl: normalizedLaunch,
        domain: normalizedPrimary.domain,
        description: values.description.trim(),
        category: values.category,
        collectionIds: values.collectionIds,
        isFavorite: values.isFavorite,
        icon: iconConfig,
        openMode: values.openMode,
        embedPolicy: values.embedPolicy,
        embedStatus: meta?.frameAssessment.likelyBlocked ? 'blocked' : 'unknown',
        zoomLevel: values.zoomLevel,
        keepAwake: values.keepAwake,
        stripReferrer: values.stripReferrer,
        notes: values.notes,
      });
    }

    handleClose();
  };

  const previewIconConfig = {
    type: watched.iconType,
    value:
      watched.iconType === 'favicon'
        ? watched.iconValue || discovered?.faviconCandidates[0] || ''
        : watched.iconValue || watched.monogram,
    candidates: discovered?.faviconCandidates ?? [],
    background: watched.iconBackground,
    accentColor: watched.accentColor,
    monogram: watched.monogram || deriveMonogram(watched.name || 'SD'),
  };

  return (
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-1rem)] max-w-2xl max-h-[92dvh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-glass-xl liquid-glass-elevated p-5 sm:p-7 focus:outline-none">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200/70 dark:border-white/10">
            <div>
              <Dialog.Title className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {isEditMode ? `Edit "${editingWebsite?.name}"` : 'Add Website to Library'}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isEditMode
                  ? 'Modify appearance, launch URL, collections, or viewer behavior'
                  : 'Wrap any HTTP or HTTPS website into a personalized app experience'}
              </Dialog.Description>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close website dialog"
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-500/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Interactive Stepper Bar */}
          <div className="flex items-center justify-between gap-1 py-3.5 overflow-x-auto">
            {STEP_LABELS.map(({ step, title }) => {
              const canJump = isEditMode || step < currentStep || (step > 1 && Boolean(discovered));
              const isCurrent = currentStep === step;
              const isCompleted = step < currentStep;
              return (
                <button
                  key={step}
                  type="button"
                  disabled={!canJump}
                  onClick={() => canJump && setCurrentStep(step as 1 | 2 | 3 | 4 | 5)}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all shrink-0',
                    isCurrent
                      ? 'bg-accent text-white shadow-sm'
                      : isCompleted
                        ? 'bg-accent/12 text-accent'
                        : 'text-slate-500 dark:text-slate-400 disabled:opacity-45',
                  )}
                >
                  <span className="w-4 h-4 rounded-full bg-black/15 dark:bg-white/15 flex items-center justify-center text-[10px] font-bold">
                    {isCompleted ? <Check className="w-3 h-3" /> : step}
                  </span>
                  <span>{title}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="mt-2 space-y-5">
            {/* STEP 1: ENTER URL */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="wizard-url-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                  >
                    Website Address (URL)
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="wizard-url-input"
                      type="text"
                      autoFocus
                      value={watched.url}
                      onChange={(e) => {
                        setUrlStepError('');
                        form.setValue('url', e.target.value, { shouldValidate: true });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleInspectUrlAndContinue();
                        }
                      }}
                      placeholder="https://open.spotify.com or any website address…"
                      className="w-full h-12 pl-10 pr-4 rounded-2xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-accent/50"
                    />
                  </div>
                  {urlStepError && (
                    <p
                      role="alert"
                      className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-500"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {urlStepError}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Only safe <code>https://</code> and <code>http://</code> web addresses are
                    accepted. Dangerous script or data URIs are automatically blocked.
                  </p>
                </div>

                {/* Optional quick-fill examples */}
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-accent" />
                    Quick Examples (Or Paste Any Custom URL Above)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {OPTIONAL_STARTER_EXAMPLES.slice(0, 8).map((ex) => (
                      <button
                        key={ex.url}
                        type="button"
                        onClick={() => {
                          setUrlStepError('');
                          form.setValue('url', ex.url, { shouldValidate: true });
                        }}
                        className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-900/5 dark:bg-white/8 hover:bg-accent/15 hover:text-accent text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        {ex.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3">
                  <Button variant="subtle" onClick={handleClose}>
                    Cancel
                  </Button>
                  <Button variant="primary" size="lg" onClick={handleInspectUrlAndContinue}>
                    Inspect Website
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 2: RETRIEVE WEBSITE INFORMATION */}
            {currentStep === 2 && discovered && (
              <div className="space-y-4">
                <div className="rounded-2xl p-4 bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10 flex items-center gap-4">
                  <WebsiteIcon
                    icon={previewIconConfig}
                    name={watched.name || discovered.suggestedName}
                    shape={settings.iconStyle}
                    probeOriginFavicons={settings.probeOriginFavicons}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-bold text-slate-900 dark:text-white truncate">
                        {watched.name || discovered.suggestedName}
                      </h4>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" />
                        Verified URL
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {discovered.normalizedUrl}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      Domain: <strong>{discovered.domain}</strong> · Suggested Category:{' '}
                      <strong>{discovered.suggestedCategory}</strong>
                    </p>
                  </div>
                </div>

                {/* Duplicate domain transparency notice */}
                {existingSameDomainEntries.length > 0 && (
                  <div className="rounded-2xl p-3.5 bg-sky-500/10 border border-sky-500/25 text-xs text-sky-900 dark:text-sky-200 space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-sky-500 shrink-0" />
                      Multiple Entries Supported ({existingSameDomainEntries.length} existing for{' '}
                      {discovered.domain})
                    </div>
                    <p className="leading-relaxed opacity-90">
                      You can save separate entries with custom names, icons, and launch URLs (such
                      as <code>/u/0/</code> and <code>/u/1/</code>). Note: Web PWAs share the
                      browser’s cookie jar per domain—independent cookie containers require a native
                      WKWebView data store.
                    </p>
                  </div>
                )}

                {/* Frame policy insight */}
                <div
                  className={cn(
                    'rounded-2xl p-3.5 border text-xs space-y-1',
                    discovered.frameAssessment.likelyBlocked
                      ? 'bg-amber-500/10 border-amber-500/25 text-amber-900 dark:text-amber-200'
                      : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-900 dark:text-emerald-200',
                  )}
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <Info className="w-4 h-4 shrink-0" />
                    {discovered.frameAssessment.likelyBlocked
                      ? 'Direct / Popup Launch Recommended'
                      : 'Embedded App View Ready'}
                  </div>
                  <p className="leading-relaxed opacity-90">
                    {discovered.frameAssessment.likelyBlocked
                      ? discovered.frameAssessment.reason
                      : 'No known frame restrictions detected. SiteDeck will attempt Embedded App View first and provide a 1-tap direct fallback if blocked.'}
                  </p>
                  {discovered.frameAssessment.embedHint && (
                    <p className="leading-relaxed opacity-85 italic">
                      {discovered.frameAssessment.embedHint}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button variant="subtle" onClick={() => setCurrentStep(1)}>
                    <ArrowLeft className="w-4 h-4" />
                    Change URL
                  </Button>
                  <Button variant="primary" size="lg" onClick={() => setCurrentStep(3)}>
                    Customize Appearance
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 3: CUSTOMIZE APPEARANCE + LIVE PREVIEW */}
            {currentStep === 3 && (
              <div className="space-y-4">
                {/* Live Card Preview */}
                <div className="rounded-2xl p-4 bg-gradient-to-br from-slate-900/[0.04] to-accent/[0.08] dark:from-white/[0.04] dark:to-accent/[0.12] border border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <WebsiteIcon
                      icon={previewIconConfig}
                      name={watched.name || 'App Preview'}
                      shape={settings.iconStyle}
                      probeOriginFavicons={settings.probeOriginFavicons}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-base font-bold text-slate-900 dark:text-white truncate">
                          {watched.name || 'Untitled App'}
                        </span>
                        {watched.isFavorite && (
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {discovered?.domain || watched.url}
                      </div>
                      {watched.description && (
                        <div className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                          {watched.description}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="hidden sm:inline-block text-[11px] font-medium px-2.5 py-1 rounded-full liquid-glass-pill text-slate-600 dark:text-slate-300 shrink-0">
                    Live Preview
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="wizard-name-input"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      App Name
                    </label>
                    <input
                      id="wizard-name-input"
                      type="text"
                      maxLength={80}
                      {...form.register('name', {
                        onChange: (e) => {
                          if (watched.iconType === 'monogram') {
                            form.setValue('monogram', deriveMonogram(e.target.value));
                          }
                        },
                      })}
                      placeholder="e.g. Spotify Personal"
                      className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/50"
                    />
                    {form.formState.errors.name && (
                      <p className="text-xs text-rose-500 mt-1">
                        {form.formState.errors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="wizard-category-select"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      Category
                    </label>
                    <select
                      id="wizard-category-select"
                      {...form.register('category')}
                      className="w-full h-10 px-3 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/50"
                    >
                      {WEBSITE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="wizard-description-input"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Custom Description (Optional)
                  </label>
                  <input
                    id="wizard-description-input"
                    type="text"
                    maxLength={300}
                    {...form.register('description')}
                    placeholder="Short subtitle shown on detailed cards and list view"
                    className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/50"
                  />
                </div>

                {/* Icon Mode Switcher */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      App Icon Source
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-accent cursor-pointer hover:underline">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Custom Image
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadCustomIcon}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'favicon', label: 'Site Icon' },
                        { id: 'monogram', label: 'Monogram' },
                        { id: 'glyph', label: 'Glyph' },
                        { id: 'custom', label: 'Custom' },
                      ] as Array<{ id: WebsiteIconType; label: string }>
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          form.setValue('iconType', mode.id);
                          if (mode.id === 'glyph' && !GLYPH_REGISTRY[watched.iconValue]) {
                            form.setValue('iconValue', 'Globe');
                          } else if (mode.id === 'favicon' && discovered?.faviconCandidates[0]) {
                            form.setValue('iconValue', discovered.faviconCandidates[0]);
                          }
                        }}
                        className={cn(
                          'py-2 px-2.5 rounded-xl border text-xs font-medium transition-all',
                          watched.iconType === mode.id
                            ? 'border-accent bg-accent/15 text-accent font-semibold'
                            : 'border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300',
                        )}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>

                  {watched.iconType === 'monogram' && (
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="wizard-monogram-input"
                        className="text-xs text-slate-500 shrink-0"
                      >
                        Letters (1–4):
                      </label>
                      <input
                        id="wizard-monogram-input"
                        type="text"
                        maxLength={4}
                        value={watched.monogram}
                        onChange={(e) =>
                          form.setValue('monogram', e.target.value.toUpperCase(), {
                            shouldValidate: true,
                          })
                        }
                        className="w-24 h-9 px-3 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-xs font-bold uppercase text-center"
                      />
                    </div>
                  )}

                  {watched.iconType === 'glyph' && (
                    <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5 pt-1">
                      {GLYPH_KEYS.map((key) => {
                        const GlyphComp = GLYPH_REGISTRY[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => form.setValue('iconValue', key)}
                            aria-label={`Choose ${key} glyph`}
                            className={cn(
                              'h-8 rounded-lg flex items-center justify-center transition-colors',
                              watched.iconValue === key
                                ? 'bg-accent text-white'
                                : 'bg-slate-900/5 dark:bg-white/8 text-slate-600 dark:text-slate-300 hover:bg-slate-900/10',
                            )}
                          >
                            <GlyphComp className="w-4 h-4" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Icon Background & Accent Swatches */}
                <div className="space-y-2">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Icon Background & Card Accent
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {ICON_COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => {
                          form.setValue('accentColor', preset.accent);
                          form.setValue('iconBackground', preset.bg);
                        }}
                        title={preset.name}
                        aria-label={`Color preset ${preset.name}`}
                        className={cn(
                          'w-8 h-8 rounded-xl transition-transform border border-white/30',
                          watched.accentColor === preset.accent &&
                            'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-105',
                        )}
                        style={{ background: preset.bg }}
                      />
                    ))}
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 ml-2 cursor-pointer">
                      <span>Custom:</span>
                      <input
                        type="color"
                        value={
                          watched.accentColor.startsWith('#') ? watched.accentColor : '#0EA5E9'
                        }
                        onChange={(e) => {
                          const hex = e.target.value;
                          form.setValue('accentColor', hex);
                          form.setValue(
                            'iconBackground',
                            `linear-gradient(135deg, ${hex} 0%, #1E293B 100%)`,
                          );
                        }}
                        className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                      />
                    </label>
                  </div>
                </div>

                {/* Collections Membership */}
                {collections.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Assign to Collections
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {collections.map((col) => {
                        const selected = watched.collectionIds.includes(col.id);
                        return (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => {
                              const next = selected
                                ? watched.collectionIds.filter((id) => id !== col.id)
                                : [...watched.collectionIds, col.id];
                              form.setValue('collectionIds', next);
                            }}
                            className={cn(
                              'px-3 py-1.5 rounded-full text-xs font-medium border transition-all flex items-center gap-1.5',
                              selected
                                ? 'border-accent bg-accent/15 text-accent'
                                : 'border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300',
                            )}
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: col.color }}
                            />
                            {col.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  {!isEditMode ? (
                    <Button variant="subtle" onClick={() => setCurrentStep(2)}>
                      <ArrowLeft className="w-4 h-4" />
                      Back
                    </Button>
                  ) : (
                    <div />
                  )}
                  <div className="flex items-center gap-2">
                    <Button type="submit" variant="glass">
                      {isEditMode ? 'Save Changes' : 'Quick Save Now'}
                    </Button>
                    <Button variant="primary" onClick={() => setCurrentStep(4)}>
                      Advanced Settings
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: ADVANCED PER-WEBSITE SETTINGS */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="wizard-open-mode"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      Preferred Opening Behavior
                    </label>
                    <select
                      id="wizard-open-mode"
                      value={watched.openMode}
                      onChange={(e) => form.setValue('openMode', e.target.value as OpenMode)}
                      className="w-full h-10 px-3 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                    >
                      <option value="embedded">Embedded App View (Inside SiteDeck)</option>
                      <option value="popup">Standalone App Window (Desktop Popup)</option>
                      <option value="new-tab">Open in Separate Browser Tab</option>
                      <option value="same-tab">Open in Current Tab Context</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="wizard-embed-policy"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      Embedded Frame Strategy
                    </label>
                    <select
                      id="wizard-embed-policy"
                      value={watched.embedPolicy}
                      onChange={(e) => form.setValue('embedPolicy', e.target.value as EmbedPolicy)}
                      className="w-full h-10 px-3 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                    >
                      <option value="auto">Smart Auto-Detect (Recommended)</option>
                      <option value="force-embed">Always Attempt Embedded Frame</option>
                      <option value="prefer-external">Show Direct Launch Card in Viewer</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="wizard-launch-url"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      Custom Launch URL (Optional Deep Link)
                    </label>
                    <input
                      id="wizard-launch-url"
                      type="text"
                      {...form.register('launchUrl')}
                      placeholder={watched.url || 'https://example.com/dashboard'}
                      className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="wizard-zoom"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      Viewer Default Zoom ({watched.zoomLevel}%)
                    </label>
                    <input
                      id="wizard-zoom"
                      type="range"
                      min={75}
                      max={150}
                      step={5}
                      value={watched.zoomLevel}
                      onChange={(e) => form.setValue('zoomLevel', Number(e.target.value))}
                      className="w-full accent-sky-500 mt-2.5"
                    />
                  </div>
                </div>

                {/* Per-website toggles */}
                <div className="space-y-2.5 rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/10">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Pin to Favorites
                      </div>
                      <div className="text-xs text-slate-500">
                        Feature prominently on your dashboard Favorites dock
                      </div>
                    </div>
                    <Switch
                      checked={watched.isFavorite}
                      onCheckedChange={(v) => form.setValue('isFavorite', v)}
                      aria-label="Pin to Favorites"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-200/50 dark:border-white/10">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Keep Screen Awake While Viewing
                      </div>
                      <div className="text-xs text-slate-500">
                        Requests Screen Wake Lock API while this app is open in Viewer
                      </div>
                    </div>
                    <Switch
                      checked={watched.keepAwake}
                      onCheckedChange={(v) => form.setValue('keepAwake', v)}
                      aria-label="Keep Screen Awake"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-200/50 dark:border-white/10">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Privacy Referrer Protection
                      </div>
                      <div className="text-xs text-slate-500">
                        Strips referrer header (noopener, noreferrer) when launching externally
                      </div>
                    </div>
                    <Switch
                      checked={watched.stripReferrer}
                      onCheckedChange={(v) => form.setValue('stripReferrer', v)}
                      aria-label="Privacy Referrer Protection"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="wizard-notes"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    Website-Specific Notes (Never Store Passwords Here)
                  </label>
                  <textarea
                    id="wizard-notes"
                    rows={2}
                    maxLength={4000}
                    {...form.register('notes')}
                    placeholder="Workspace tips, keyboard shortcuts, or which profile this entry is for…"
                    className="w-full p-3 rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/50"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button variant="subtle" onClick={() => setCurrentStep(3)}>
                    <ArrowLeft className="w-4 h-4" />
                    Appearance
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button variant="glass" onClick={() => setCurrentStep(5)}>
                      Review Summary
                    </Button>
                    <Button type="submit" variant="primary" size="lg">
                      {isEditMode ? 'Save Changes' : 'Save Website'}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: REVIEW & SAVE */}
            {currentStep === 5 && (
              <div className="space-y-4">
                <div className="rounded-2xl p-5 bg-white/75 dark:bg-slate-900/65 border border-slate-200/70 dark:border-white/10 space-y-4">
                  <div className="flex items-center gap-4">
                    <WebsiteIcon
                      icon={previewIconConfig}
                      name={watched.name || 'Website'}
                      shape={settings.iconStyle}
                      probeOriginFavicons={settings.probeOriginFavicons}
                      size="xl"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                        {watched.name || 'Untitled Website'}
                      </h4>
                      <p className="text-xs font-mono text-slate-500 truncate">
                        {watched.launchUrl || watched.url}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-accent/15 text-accent">
                          {watched.category}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-900/6 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                          Mode: {watched.openMode}
                        </span>
                        {watched.isFavorite && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-600 dark:text-amber-400">
                            Favorite
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {watched.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {watched.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button variant="subtle" onClick={() => setCurrentStep(4)}>
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </Button>
                  <Button type="submit" variant="primary" size="lg">
                    <Check className="w-4 h-4" />
                    {isEditMode ? 'Update Website' : 'Save to Library'}
                  </Button>
                </div>
              </div>
            )}
          </form>
        </Dialog.Content>
      </Dialog.Portal>
  );
};
