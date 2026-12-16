import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
      message: error?.message || 'Unexpected error occurred',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF6EE] dark:bg-[#140F0D] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#FFFDF9] dark:bg-[#1E1614] border-2 border-[#D4AF37] rounded-2xl p-5 shadow-xl text-center space-y-3">
            <AlertTriangle className="w-10 h-10 text-[#8B1E1E] mx-auto" />
            <h2 className="text-base font-bold text-[#6E1414] dark:text-[#F5D076]">
              कुछ तकनीकी त्रुटि आई / Something went wrong
            </h2>
            <p className="text-xs text-[#5C4B3B] dark:text-[#D8C8A8] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                if (typeof window !== 'undefined') window.location.reload();
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#8B1E1E] text-white text-xs font-bold shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>पुनः लोड करें / Reload App</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
