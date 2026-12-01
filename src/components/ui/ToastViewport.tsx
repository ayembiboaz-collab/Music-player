import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import type { ToastMessage } from './toastUtils';

interface ToastViewportProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastViewport: React.FC<ToastViewportProps> = ({ toasts, onDismiss }) => {
  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 bottom-24 z-[90] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 md:right-6 md:bottom-6"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

const ToastCard: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({
  toast,
  onDismiss,
}) => {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const Icon =
    toast.variant === 'error'
      ? AlertCircle
      : toast.variant === 'info'
        ? Info
        : CheckCircle2;

  return (
    <div
      role="status"
      className={cn(
        'liquid-glass-elevated pointer-events-auto flex items-start gap-3 rounded-2xl p-3.5 transition-all duration-200',
        toast.variant === 'error' && 'border-rose-400/40',
      )}
    >
      <Icon
        className={cn(
          'mt-0.5 h-5 w-5 shrink-0',
          toast.variant === 'error'
            ? 'text-rose-400'
            : toast.variant === 'info'
              ? 'text-sky-400'
              : 'text-emerald-400',
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[var(--sd-text-primary)]">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--sd-text-secondary)]">
            {toast.description}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="rounded-lg p-1 text-[var(--sd-text-muted)] transition hover:bg-black/5 hover:text-[var(--sd-text-primary)] dark:hover:bg-white/10"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
