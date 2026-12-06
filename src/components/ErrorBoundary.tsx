import React from 'react';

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

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed && parsed.error) {
        readable = `Sync error (${parsed.operationType ?? 'operation'}): ${parsed.error}`;
      }
    } catch {
      // Keep raw message if not JSON
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full glass-panel-elevated rounded-xl p-6 space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-xl bg-accent-rose/15 border border-accent-rose/35 flex items-center justify-center text-accent-rose">
              <span className="material-symbols-outlined text-2xl">error</span>
            </div>
            <h1 className="font-display text-xl font-bold text-on-surface">
              Something went wrong
            </h1>
            <p className="text-xs text-on-surface-variant leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-5 py-2.5 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold cursor-pointer"
            >
              Reload StudyBuddy MY
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
