import { Component, type ErrorInfo, type ReactNode } from 'react';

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
    return { hasError: true, errorMessage: error.message || 'An unexpected error occurred.' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application Error:', error, info);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#091B15] text-[#F4F1EA] flex items-center justify-center p-6">
          <div className="max-w-md w-full card-paper rounded-2xl p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#18211D]">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm text-[#4C5852] leading-relaxed">
              Vanguard Map ran into an unexpected interruption. Reloading usually restores the world cleanly.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-6 inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#E0A12C] hover:bg-[#ECA936] text-[#121D19] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
