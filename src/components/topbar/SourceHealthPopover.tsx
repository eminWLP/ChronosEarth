import React, { useEffect, useRef } from 'react';
import { formatRelativeTimeTr } from '../../services/dataService';
import type { DataSourceHealth } from '../../types/intel';

const SOURCE_SCOPE_META: Record<DataSourceHealth['id'], { scope: string; precision: string }> = {
  USGS: { scope: 'Küresel M2.5+ · 60 sn TTL', precision: 'Kesin kaynak koordinatı' },
  EMSC: { scope: 'Avrupa–Akdeniz ağırlıklı · CC BY 4.0 · 90 sn TTL', precision: 'Kesin kaynak koordinatı' },
  GDELT: { scope: 'Küresel haber dizini · 5 dk TTL', precision: 'Konumsuz (harita pimi konmaz)' },
  EONET: { scope: 'NASA açık doğal olaylar · 15 dk TTL', precision: 'Kaynak koordinatı' },
  NWS: { scope: 'Yalnızca ABD resmi uyarıları · 10 dk TTL', precision: 'Yaklaşık uyarı alanı' },
  GDACS: { scope: 'Küresel afet (en fazla 100) · 6 dk TTL', precision: 'Yaklaşık kaynak merkezi' },
  SWPC: { scope: 'Küresel uzay havası (NOAA SWPC) · 15 dk TTL', precision: 'Konumsuz (harita pimi konmaz)' },
  WIKIMEDIA: { scope: 'Küresel güncel olaylar (CC BY-SA 4.0) · 30 dk TTL', precision: 'Konumsuz (harita pimi konmaz)' },
};

interface SourceHealthPopoverProps {
  sourceHealth: DataSourceHealth[];
  sourcePanelOpen: boolean;
  loadedFromCache: boolean;
  hasLiveProvider: boolean;
  isRefreshing: boolean;
  lastUpdated: string | null;
  onToggleSourcePanel: () => void;
  onCloseSourcePanel?: () => void;
  onRefreshLive: () => void;
}

export const SourceHealthPopover: React.FC<SourceHealthPopoverProps> = ({
  sourceHealth,
  sourcePanelOpen,
  loadedFromCache,
  hasLiveProvider,
  isRefreshing,
  lastUpdated,
  onToggleSourcePanel,
  onCloseSourcePanel,
  onRefreshLive,
}) => {
  const sourcePopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (sourcePanelOpen && sourcePopoverRef.current && !sourcePopoverRef.current.contains(target)) {
        onCloseSourcePanel?.();
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && sourcePanelOpen) {
        e.stopPropagation();
        onCloseSourcePanel?.();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [sourcePanelOpen, onCloseSourcePanel]);

  return (
    <div ref={sourcePopoverRef} className="relative flex items-center">
      <button
        type="button"
        onClick={onToggleSourcePanel}
        aria-expanded={sourcePanelOpen}
        aria-label="Veri kaynağı durumlarını göster"
        className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/20 px-2 py-1 apple-interactive hover:border-white/25"
      >
        {sourceHealth.map((source) => {
          const tone =
            source.status === 'online'
              ? 'bg-emerald-400'
              : source.status === 'loading'
                ? 'bg-amber-400'
                : 'bg-rose-400';
          const statusLabel =
            source.status === 'online'
              ? 'TTL içinde başarılı kontrol'
              : source.status === 'loading'
                ? 'kontrol ediliyor'
                : source.updatedAt
                  ? 'son bilinen veri, güncellik kontrolü gerekli'
                  : 'henüz başarılı kontrol yok';
          return (
            <span
              key={source.id}
              title={`${source.label}: ${statusLabel} · ${source.eventCount} olay${source.updatedAt ? ` · son başarılı kontrol ${formatRelativeTimeTr(source.updatedAt)}` : ''}`}
              className="flex items-center gap-1 rounded-full border border-white/10 bg-black/20 px-1.5 py-1 text-[9px] text-slate-300"
            >
              <i className={`h-1.5 w-1.5 rounded-full ${tone}`} />
              <span className="hidden sm:inline">{source.id}</span>
            </span>
          );
        })}
      </button>
      {sourcePanelOpen && (
        <div
          className="absolute right-0 top-full mt-2 w-96 max-w-[calc(100vw-24px)] rounded-2xl border border-white/15 bg-slate-950/95 p-3.5 shadow-2xl backdrop-blur-xl z-50 animate-panel-enter"
          role="status"
          aria-label="Veri kaynakları"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Kaynak sağlığı · ücretsiz açık akışlar
            </h2>
            {(loadedFromCache || !hasLiveProvider) && (
              <button
                type="button"
                onClick={onRefreshLive}
                disabled={isRefreshing}
                className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
              >
                {isRefreshing ? 'Deneniyor…' : 'Yeniden Dene'}
              </button>
            )}
          </div>
          {loadedFromCache && (
            <p className="mb-2 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1.5 text-[10px] text-amber-200">
              Çevrimdışı önbellek verisi gösteriliyor{lastUpdated ? ` · önbellek yaşı: ${formatRelativeTimeTr(lastUpdated)}` : ''}.
            </p>
          )}
          {sourceHealth.map((source) => {
            const scopeMeta = SOURCE_SCOPE_META[source.id];
            const isErrorState = source.status === 'stale' || source.status === 'error';
            return (
              <div key={source.id} className="flex items-start gap-2 border-t border-white/10 py-2 first:border-0">
                <i
                  className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                    source.status === 'online'
                      ? 'bg-emerald-400'
                      : source.status === 'loading'
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                  }`}
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex justify-between gap-2 text-[11px] text-white">
                    <span className="font-medium">{source.label}</span>
                    <span className="font-mono tabular-nums text-cyan-200">{source.eventCount} olay</span>
                  </div>
                  <p className="text-[10px] text-slate-300">
                    Kapsam: {scopeMeta.scope} · Konum: {scopeMeta.precision}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Son başarılı kontrol:{' '}
                    {source.updatedAt
                      ? formatRelativeTimeTr(source.updatedAt)
                      : source.status === 'loading'
                        ? 'Bağlanıyor…'
                        : 'Henüz başarılı kontrol yok'}
                  </p>
                  {isErrorState && (
                    <p className="text-[10px] text-rose-300">
                      Sağlayıcı hatası: {source.detail}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
          <p className="mt-1.5 border-t border-white/10 pt-1.5 text-[9px] leading-relaxed text-slate-400">
            Yukarıdaki süreler son başarılı HTTP kontrolüdür; olayın gerçekleşme zamanı her olayın kendi dosyasında gösterilir. Kaynaklar kesintiye uğrayabilir ve bağımsız teyit anlamına gelmez.
          </p>
        </div>
      )}
    </div>
  );
};
