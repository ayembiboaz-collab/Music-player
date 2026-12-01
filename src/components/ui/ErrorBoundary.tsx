import React from 'react';
import { RefreshCw, AlertOctagon } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'An unexpected interface error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center p-6">
          <div className="liquid-glass-elevated max-w-md rounded-3xl p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
              <AlertOctagon className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-[var(--sd-text-primary)]">
              SiteDeck Encountered an Error
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--sd-text-secondary)]">
              Your local IndexedDB website library remains intact on your device. Reloading the
              workspace will restore normal operation.
            </p>
            <p className="mt-3 rounded-xl bg-black/5 p-2.5 font-mono text-xs text-[var(--sd-text-muted)] dark:bg-white/5">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[var(--sd-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90"
            >
              <RefreshCw className="h-4 w-4" />
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
