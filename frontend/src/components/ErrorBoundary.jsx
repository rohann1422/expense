import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected UI error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-500/15 text-red-500 flex items-center justify-center mb-4">
            <AlertTriangle size={28} />
          </div>
          <h2 className="font-display text-xl font-bold text-ink dark:text-white">
            Something went wrong
          </h2>
          <p className="text-sm text-muted max-w-md mt-2">
            {this.state.message || 'An unexpected error occurred while rendering this view.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="pw-btn-primary mt-5"
          >
            <RefreshCw size={16} /> Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
