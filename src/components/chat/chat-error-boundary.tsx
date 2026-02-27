'use client';

import React, { ReactNode, useCallback } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ChatErrorBoundaryProps {
  children: ReactNode;
}

interface ChatErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Error Boundary specifically for chat area
 * Catches rendering errors and provides a "Reset Chat" fallback UI
 * 
 * Usage: Wrap the chat window component with this boundary
 */
export class ChatErrorBoundary extends React.Component<ChatErrorBoundaryProps, ChatErrorBoundaryState> {
  constructor(props: ChatErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): ChatErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error details for debugging
    console.error('[ChatErrorBoundary]', {
      error: error.toString(),
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
    });

    // Could send to error tracking service here (Sentry, etc.)
  }

  resetChat = () => {
    this.setState({
      hasError: false,
      error: null,
    });

    // Clear chat state if needed - refresh page is safest
    window.location.href = window.location.pathname;
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full items-center justify-center bg-slate-800 p-6">
          <div className="max-w-md rounded-lg border border-slate-700 bg-slate-900 p-8 text-center">
            <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-red-600" />
            
            <h2 className="mb-2 text-xl font-semibold text-slate-100">
              Oops! Something went wrong
            </h2>
            
            <p className="mb-4 text-sm text-slate-400">
              The chat area encountered an unexpected error. We've logged it for analysis.
            </p>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="mb-4 text-left">
                <summary className="cursor-pointer text-xs text-slate-500 hover:text-slate-400">
                  Error details (dev only)
                </summary>
                <pre className="mt-2 overflow-auto rounded bg-slate-950 p-2 text-xs text-red-400">
                  {this.state.error.toString()}
                </pre>
              </details>
            )}

            <button
              onClick={this.resetChat}
              className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 active:bg-indigo-700"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Chat
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
