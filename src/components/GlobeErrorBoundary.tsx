import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface GlobeErrorBoundaryProps {
  children: React.ReactNode;
}

interface GlobeErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * 3B WebGL küre katmanını izole eder; sürücü sıfırlaması veya yükleme hatasında
 * tüm uygulamanın beyaz ekrana düşmesini engelleyip 2B panellerin çalışmasını korur.
 */
export class GlobeErrorBoundary extends React.Component<
  GlobeErrorBoundaryProps,
  GlobeErrorBoundaryState
> {
  constructor(props: GlobeErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): GlobeErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || '3B WebGL sahnesi başlatılamadı.',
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
          className="absolute inset-0 z-10 flex items-center justify-center bg-[radial-gradient(circle_at_50%_45%,#102a46_0%,#06101f_44%,#020617_72%)] p-6"
        >
          <div className="max-w-md rounded-3xl content-solid-layer p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/35 bg-amber-500/15 text-amber-300">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-bold text-white">3B Küre Görünümü Başlatılamadı</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Tarayıcı WebGL bağlamı veya 3B sahne yüklemesi kesintiye uğradı. Üst çubuktan{' '}
              <span className="font-semibold text-cyan-200">Olay Akışı</span> panelini ve aramayı
              2B modda kullanmaya devam edebilirsiniz.
            </p>
            {this.state.errorMessage && (
              <p className="mt-2 rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 font-mono text-[10px] text-slate-400">
                {this.state.errorMessage}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleRetry}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/25 px-4 py-2 text-xs font-semibold text-cyan-200 apple-interactive hover:bg-cyan-500/35"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>3B Küreyi Yeniden Dene</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
