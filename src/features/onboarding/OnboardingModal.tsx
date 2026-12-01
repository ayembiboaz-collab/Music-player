import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowRight,
  Check,
  Layers,
  Lock,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  Monitor,
} from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import type { AccentPalette, IconShapeStyle, ThemeMode } from '../../types/domain';
import { cn } from '../../utils/cn';
import { OPTIONAL_STARTER_EXAMPLES, type StarterPreset } from '../../utils/seedGenerator';
import { Button } from '../../components/ui/Button';

const ACCENT_OPTIONS: Array<{ id: AccentPalette; label: string; hex: string }> = [
  { id: 'ocean', label: 'Ocean', hex: '#0EA5E9' },
  { id: 'indigo', label: 'Indigo', hex: '#6366F1' },
  { id: 'violet', label: 'Violet', hex: '#8B5CF6' },
  { id: 'emerald', label: 'Emerald', hex: '#10B981' },
  { id: 'amber', label: 'Amber', hex: '#F59E0B' },
  { id: 'rose', label: 'Rose', hex: '#F43F5E' },
  { id: 'slate', label: 'Slate', hex: '#64748B' },
];

export const OnboardingModal: React.FC = () => {
  const { settings, updateSettings, completeOnboarding, isHydrating } = useWorkspace();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [workspaceName, setWorkspaceName] = useState(settings.workspaceName || 'Personal Deck');
  const [selectedPresets, setSelectedPresets] = useState<Set<string>>(new Set());

  if (isHydrating || settings.onboardingCompleted) {
    return null;
  }

  const togglePreset = (url: string) => {
    setSelectedPresets((prev) => {
      const next = new Set(prev);
      if (next.has(url)) next.delete(url);
      else next.add(url);
      return next;
    });
  };

  const handleFinish = async (includeSelected: boolean) => {
    const trimmedName = workspaceName.trim() || 'Personal Deck';
    const chosen: StarterPreset[] = includeSelected
      ? OPTIONAL_STARTER_EXAMPLES.filter((p) => selectedPresets.has(p.url))
      : [];
    await completeOnboarding(chosen, trimmedName);
  };

  return (
    <Dialog.Root open={!settings.onboardingCompleted}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-md" />
        <Dialog.Content
          aria-describedby="onboarding-description"
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-1.5rem)] max-w-xl max-h-[90dvh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-glass-xl liquid-glass-elevated p-6 sm:p-8 focus:outline-none"
        >
          {/* Stepper dots */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                <Layers className="w-5 h-5" />
              </div>
              <span className="font-semibold tracking-tight text-slate-900 dark:text-white">
                SiteDeck
              </span>
            </div>
            <div className="flex items-center gap-1.5" aria-label={`Step ${step} of 3`}>
              {[1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={cn(
                    'h-2 rounded-full transition-all duration-200',
                    step === idx
                      ? 'w-7 bg-accent'
                      : idx < step
                        ? 'w-2 bg-accent/50'
                        : 'w-2 bg-slate-400/35',
                  )}
                />
              ))}
            </div>
          </div>

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <Dialog.Title className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Your Personal Web-App Workspace
                </Dialog.Title>
                <p
                  id="onboarding-description"
                  className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300"
                >
                  Turn any website into an app-like experience with custom icons, collections, and
                  dedicated viewing controls—designed for iPhone Home Screen and desktop browsers.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.05] p-3.5 border border-slate-900/5 dark:border-white/10">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium text-xs mb-1">
                    <ShieldCheck className="w-4 h-4" />
                    100% Local-First Privacy
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    No account, no analytics, and zero cloud tracking. Your library stays in your
                    browser’s IndexedDB.
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.05] p-3.5 border border-slate-900/5 dark:border-white/10">
                  <div className="flex items-center gap-2 text-accent font-medium text-xs mb-1">
                    <Lock className="w-4 h-4" />
                    Official Website Sign-Ins
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Sign in directly on websites themselves. SiteDeck never collects or stores
                    third-party credentials.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-workspace-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Workspace Title
                </label>
                <input
                  id="onboarding-workspace-name"
                  type="text"
                  maxLength={50}
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="Personal Deck"
                  className="w-full h-11 px-4 rounded-2xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/50"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button variant="ghost" size="sm" onClick={() => void handleFinish(false)}>
                  Skip Setup
                </Button>
                <Button variant="primary" size="lg" onClick={() => setStep(2)}>
                  Personalize Look
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <Dialog.Title className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                  <Palette className="w-5 h-5 text-accent" />
                  Customize Liquid Glass Appearance
                </Dialog.Title>
                <p
                  id="onboarding-description"
                  className="mt-1.5 text-sm text-slate-600 dark:text-slate-300"
                >
                  Choose your preferred theme, accent tint, and icon geometry. You can adjust these
                  anytime in Settings.
                </p>
              </div>

              {/* Theme mode */}
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Color Theme
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'system', label: 'System', Icon: Monitor },
                      { id: 'light', label: 'Light Glass', Icon: Sun },
                      { id: 'dark', label: 'Dark Glass', Icon: Moon },
                    ] as Array<{ id: ThemeMode; label: string; Icon: typeof Sun }>
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => void updateSettings({ theme: id })}
                      className={cn(
                        'flex flex-col items-center gap-1.5 p-3 rounded-2xl border text-xs font-medium transition-all',
                        settings.theme === id
                          ? 'border-accent bg-accent/12 text-accent'
                          : 'border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5',
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Accent palette */}
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Accent Tint
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {ACCENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => void updateSettings({ accentColor: opt.id })}
                      aria-label={`Select ${opt.label} accent`}
                      className={cn(
                        'flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-all',
                        settings.accentColor === opt.id
                          ? 'border-slate-900 dark:border-white bg-slate-900/5 dark:bg-white/10 text-slate-900 dark:text-white'
                          : 'border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300',
                      )}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: opt.hex }}
                      />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Icon geometry */}
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  App Icon Style
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'squircle', label: 'iOS Squircle' },
                      { id: 'rounded', label: 'Rounded' },
                      { id: 'circle', label: 'Circular' },
                      { id: 'glass-tinted', label: 'Glass Tinted' },
                    ] as Array<{ id: IconShapeStyle; label: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void updateSettings({ iconStyle: item.id })}
                      className={cn(
                        'py-2 px-3 rounded-xl border text-xs font-medium transition-all',
                        settings.iconStyle === item.id
                          ? 'border-accent bg-accent/12 text-accent'
                          : 'border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300',
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button variant="subtle" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button variant="primary" size="lg" onClick={() => setStep(3)}>
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <Dialog.Title className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-accent" />
                  Start Clean or Add Optional Examples
                </Dialog.Title>
                <p
                  id="onboarding-description"
                  className="mt-1.5 text-sm text-slate-600 dark:text-slate-300"
                >
                  Select any web apps below to pre-populate your library, or start with a blank
                  workspace and paste any URL of your own.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {OPTIONAL_STARTER_EXAMPLES.map((preset) => {
                  const active = selectedPresets.has(preset.url);
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => togglePreset(preset.url)}
                      className={cn(
                        'flex items-center justify-between p-3 rounded-2xl border text-left transition-all',
                        active
                          ? 'border-accent bg-accent/12 text-slate-900 dark:text-white'
                          : 'border-slate-200/70 dark:border-white/10 hover:bg-slate-900/5 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200',
                      )}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-semibold truncate">{preset.name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {preset.category}
                        </div>
                      </div>
                      <div
                        className={cn(
                          'w-5 h-5 rounded-full flex items-center justify-center shrink-0 border',
                          active
                            ? 'bg-accent border-accent text-white'
                            : 'border-slate-300 dark:border-slate-600',
                        )}
                      >
                        {active && <Check className="w-3 h-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                <Button variant="subtle" onClick={() => setStep(2)}>
                  Back
                </Button>
                <div className="flex items-center gap-2">
                  <Button variant="glass" onClick={() => void handleFinish(false)}>
                    Start Empty
                  </Button>
                  <Button variant="primary" size="lg" onClick={() => void handleFinish(true)}>
                    {selectedPresets.size > 0
                      ? `Launch With ${selectedPresets.size} Selected`
                      : 'Open Workspace'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
