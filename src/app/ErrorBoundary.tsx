import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '../components/ui/Button';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected interface error occurred.',
    };
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh sd-ambient-canvas flex items-center justify-center p-6">
          <div className="liquid-glass-elevated rounded-glass-xl p-8 max-w-md w-full text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
              SiteDeck Recovered From an Error
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Your local website library in IndexedDB is safe. Reload the workspace shell to continue.
            </p>
            <p className="text-xs font-mono text-slate-500 bg-slate-900/5 dark:bg-white/5 rounded-xl p-2.5 break-words">
              {this.state.errorMessage}
            </p>
            <Button
              variant="primary"
              size="lg"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.reload();
              }}
            >
              <RotateCcw className="w-4 h-4" />
              Reload Workspace
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
