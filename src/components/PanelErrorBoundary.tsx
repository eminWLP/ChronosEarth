import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface PanelErrorBoundaryProps {
  label: string;
  children: React.ReactNode;
}

interface PanelErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Arayüz panellerini tekil olarak izole eder; beklenmedik bir veri veya render
 * hatasında tüm uygulamanın çökmesini önleyip kullanıcıya yeniden deneme sunar.
 */
export class PanelErrorBoundary extends React.Component<
  PanelErrorBoundaryProps,
  PanelErrorBoundaryState
> {
  constructor(props: PanelErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): PanelErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Bileşen işlenirken hata oluştu.',
    };
  }

  private handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="pointer-events-auto m-2 rounded-2xl border border-amber-400/35 bg-slate-950/90 p-4 text-xs text-slate-200 shadow-xl backdrop-blur-md"
        >
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{this.props.label} yüklenemedi</span>
          </div>
          {this.state.errorMessage && (
            <p className="mt-1.5 font-mono text-[10px] text-slate-400">{this.state.errorMessage}</p>
          )}
          <button
            type="button"
            onClick={this.handleRetry}
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-white hover:bg-white/20"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Yeniden Dene</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
