import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ZAWAKI ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F6F1E7] text-[#29221D] p-6">
          <div className="max-w-lg w-full bg-white border border-[#603512]/15 p-8 space-y-4">
            <p className="text-xs tracking-wider uppercase text-[#603512]">ZAWAKI · System Notice</p>
            <h1 className="text-2xl font-display font-semibold text-[#351A0C]">
              Something interrupted this view
            </h1>
            <p className="text-sm text-[#29221D]/75 break-words">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#603512] text-[#F6F1E7] text-sm font-medium hover:bg-[#351A0C] transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
