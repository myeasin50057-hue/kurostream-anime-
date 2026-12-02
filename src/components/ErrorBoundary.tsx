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
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0A0B0F] p-6 text-[#F5F5F7]">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#13151C] p-6 text-center">
            <h1 className="font-display text-xl font-bold text-white">
              Something went wrong
            </h1>
            <p className="mt-2 text-xs text-[#9CA3AF] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[44px] rounded-lg bg-[#E53935] px-5 text-sm font-medium text-white hover:bg-[#D32F2F]"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
