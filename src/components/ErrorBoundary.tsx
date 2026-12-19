import React from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Error inesperado en el motor del juego.',
    };
  }

  public componentDidCatch(error: Error): void {
    void error;
  }

  private readonly handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private readonly handleReload = (): void => {
    window.location.reload();
  };

  public render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#06090f] p-6 text-slate-100">
        <div className="ffxv-panel w-full max-w-md p-6 space-y-4">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-6 h-6 text-[#e8cb82] shrink-0" />
            <div>
              <h1 className="font-ffxv text-lg font-bold text-[#f6e2ad]">
                Recuperación del Sistema
              </h1>
              <p className="text-xs text-slate-400">
                Se detuvo una pantalla para evitar que el juego se cuelgue.
              </p>
            </div>
          </div>

          <div className="ffxv-gold-rule" />

          <p className="text-xs text-slate-300 bg-slate-950/70 border border-slate-700/60 px-3 py-2.5 leading-relaxed">
            {this.state.errorMessage}
          </p>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="flex-1 px-4 py-2.5 text-xs font-semibold border border-[#e8cb82]/50 bg-slate-900/90 hover:bg-slate-800 text-[#f6e2ad] cursor-pointer"
            >
              Reintentar
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="ffxv-action-btn flex-1 px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Recargar juego</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
