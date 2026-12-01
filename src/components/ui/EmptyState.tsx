import React from 'react';
import { Layers, Plus, Sparkles } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  description: string;
  primaryLabel?: string;
  onPrimaryAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  primaryLabel,
  onPrimaryAction,
  secondaryLabel,
  onSecondaryAction,
}) => {
  return (
    <div className="liquid-glass rounded-glass-xl p-8 sm:p-12 text-center max-w-xl mx-auto my-6">
      <div className="relative mx-auto mb-5 flex h-20 w-20 items-center justify-center">
        <div className="absolute inset-0 rounded-[28%] bg-accent/20 blur-xl" />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-[28%] bg-gradient-to-br from-accent to-indigo-500 text-white shadow-icon-tile border border-white/30">
          <Layers className="h-8 w-8" />
        </div>
        <div className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full liquid-glass-elevated text-accent">
          <Sparkles className="h-3.5 w-3.5" />
        </div>
      </div>

      <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-md mx-auto">
        {description}
      </p>

      {(primaryLabel || secondaryLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {primaryLabel && onPrimaryAction && (
            <Button variant="primary" size="lg" onClick={onPrimaryAction}>
              <Plus className="h-4 w-4" />
              {primaryLabel}
            </Button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <Button variant="glass" size="lg" onClick={onSecondaryAction}>
              {secondaryLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
