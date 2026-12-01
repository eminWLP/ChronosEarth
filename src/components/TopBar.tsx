import React from 'react';
import {
  Activity,
  CircleHelp,
  Clock,
  Globe2,
  LocateFixed,
  Pause,
  Play,
  Radio,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatRelativeTimeTr } from '../services/dataService';
import type { DataSourceHealth, GlobeViewMode, SearchResultItem, TimeRangeOption } from '../types/intel';
import { SearchCombobox } from './topbar/SearchCombobox';
import { SourceHealthPopover } from './topbar/SourceHealthPopover';

interface TopBarProps {
  totalActiveEvents: number;
  lastUpdated: string | null;
  timeRange: TimeRangeOption;
  viewMode: GlobeViewMode;
  autoRotate: boolean;
  isRefreshing: boolean;
  loadedFromCache?: boolean;
  sourceHealth: DataSourceHealth[];
  sourcePanelOpen: boolean;
  onToggleSourcePanel: () => void;
  onCloseSourcePanel?: () => void;
  feedOpen?: boolean;
  onToggleFeed?: () => void;
  searchQuery: string;
  searchResults: SearchResultItem[];
  searchInputRef: React.RefObject<HTMLInputElement>;
  onSearchChange: (q: string) => void;
  onSelectSearchResult: (item: SearchResultItem) => void;
  onToggleViewMode: () => void;
  onToggleAutoRotate: () => void;
  onZoomInGlobe: () => void;
  onZoomOutGlobe: () => void;
  onResetView: () => void;
  onRefreshLive: () => void;
  onOpenHelp?: () => void;
}

const TIME_LABELS: Record<TimeRangeOption, string> = {
  '24h': 'Son 24 Saat',
  '3d': 'Son 3 Gün',
  '7d': 'Son 7 Gün',
};

export const TopBar: React.FC<TopBarProps> = ({
  totalActiveEvents,
  lastUpdated,
  timeRange,
  viewMode,
  autoRotate,
  isRefreshing,
  loadedFromCache = false,
  sourceHealth,
  sourcePanelOpen,
  onToggleSourcePanel,
  onCloseSourcePanel,
  feedOpen = false,
  onToggleFeed,
  searchQuery,
  searchResults,
  searchInputRef,
  onSearchChange,
  onSelectSearchResult,
  onToggleViewMode,
  onToggleAutoRotate,
  onZoomInGlobe,
  onZoomOutGlobe,
  onResetView,
  onRefreshLive,
  onOpenHelp,
}) => {
  const onlineSourceCount = sourceHealth.filter((source) => source.status === 'online').length;
  const hasLiveProvider = onlineSourceCount > 0;
  const liveStatus = isRefreshing
    ? 'GÜNCELLENİYOR'
    : onlineSourceCount === sourceHealth.length
      ? `KAYNAKLAR AÇIK · ${onlineSourceCount}/${sourceHealth.length}`
      : hasLiveProvider
        ? `KISMİ AKIŞ · ${onlineSourceCount}/${sourceHealth.length}`
        : sourceHealth.every((source) => source.status === 'loading')
          ? 'KAYNAKLAR KONTROL EDİLİYOR'
          : 'CANLI AKIŞ YOK';
  const liveStatusTone = isRefreshing || sourceHealth.every((source) => source.status === 'loading')
    ? 'border-amber-400/35 bg-amber-500/15 text-amber-200'
    : hasLiveProvider
      ? 'border-emerald-400/35 bg-emerald-500/20 text-emerald-300'
      : 'border-rose-400/35 bg-rose-500/15 text-rose-200';

  return (
    <header className="pointer-events-auto relative z-30 mx-3 mt-2.5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-4 py-1.5 obsidian-bar select-none">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white">
          <Globe2 className="h-4 w-4 text-cyan-300" aria-hidden="true" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-sans text-xs font-bold tracking-wider text-white">
              CHRONOSEARTH
            </h1>
            <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wider ${liveStatusTone}`} role="status" aria-live="polite">
              <span className={`h-1.5 w-1.5 rounded-full ${isRefreshing ? 'animate-pulse bg-amber-300' : hasLiveProvider ? 'bg-emerald-400' : 'bg-rose-300'}`} />
              {liveStatus}
            </span>
          </div>
          <p className="hidden sm:block text-[10px] font-medium text-slate-400">
            Açık Kaynak Küresel Durumsal Farkındalık
          </p>
        </div>
      </div>

      <div className="hidden xl:flex items-center gap-5 border-x border-white/15 px-5">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Aktif Olay</div>
            <div className="font-mono text-xs font-semibold tabular-nums text-white">{totalActiveEvents}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Son Başarılı Kontrol</div>
            <div className="font-mono text-xs font-medium text-slate-200">
              {lastUpdated ? (formatRelativeTimeTr(lastUpdated) || 'Az önce') : 'Henüz yok'}
            </div>
          </div>
        </div>
        <div className="rounded-full border border-white/20 bg-white/10 px-3 py-0.5 text-xs font-medium text-cyan-200">
          {TIME_LABELS[timeRange]}
        </div>
      </div>

      <SearchCombobox
        searchQuery={searchQuery}
        searchResults={searchResults}
        searchInputRef={searchInputRef}
        onSearchChange={onSearchChange}
        onSelectSearchResult={onSelectSearchResult}
      />

      <SourceHealthPopover
        sourceHealth={sourceHealth}
        sourcePanelOpen={sourcePanelOpen}
        loadedFromCache={loadedFromCache}
        hasLiveProvider={hasLiveProvider}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated}
        onToggleSourcePanel={onToggleSourcePanel}
        onCloseSourcePanel={onCloseSourcePanel}
        onRefreshLive={onRefreshLive}
      />

      <div className="flex flex-wrap items-center justify-end gap-2">
        <div className="flex items-center gap-1" role="group" aria-label="Küre görünüm denetimleri">
          <button
            type="button"
            onClick={onZoomInGlobe}
            aria-label="Küreyi yakınlaştır"
            title="Küreyi yakınlaştır (+)"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-slate-100 apple-interactive hover:bg-white/15"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onZoomOutGlobe}
            aria-label="Küreyi uzaklaştır"
            title="Küreyi uzaklaştır (-)"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-slate-100 apple-interactive hover:bg-white/15"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onResetView}
            aria-label="Başlangıç görünümüne dön"
            title="Başlangıç görünümüne dön (Esc)"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-slate-100 apple-interactive hover:bg-white/15"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <span className="hidden sm:inline-block h-5 w-px bg-white/15" aria-hidden="true" />

        {onToggleFeed && (
          <button
            type="button"
            onClick={onToggleFeed}
            aria-pressed={feedOpen}
            title="Küresel Olay Akışını aç veya kapat (A)"
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium apple-interactive ${
              feedOpen
                ? 'border-cyan-400/50 bg-cyan-500/25 text-cyan-100 font-semibold'
                : 'border-white/20 bg-white/10 text-slate-100 hover:bg-white/15'
            }`}
          >
            <Radio className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
            <span>Olay Akışı</span>
            <span className="rounded-full bg-black/40 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-cyan-200">
              {totalActiveEvents}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleViewMode}
          aria-pressed={viewMode === 'tactical'}
          className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-slate-100 apple-interactive hover:bg-white/15"
        >
          {viewMode === 'satellite' ? 'Uydu & Gece Işıkları' : 'Taktik Vektör'}
        </button>

        <button
          type="button"
          onClick={onToggleAutoRotate}
          aria-pressed={autoRotate}
          title="Küre dönüşünü durdur veya başlat (Space)"
          className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-100 apple-interactive hover:bg-white/15"
        >
          {autoRotate ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
          <span className="hidden sm:inline">{autoRotate ? 'Durdur' : 'Döndür'}</span>
        </button>

        <button
          type="button"
          onClick={onRefreshLive}
          disabled={isRefreshing}
          className="flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/25 px-3.5 py-1.5 text-xs font-semibold text-cyan-200 apple-interactive hover:bg-cyan-500/35 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Canlı Yenile</span>
        </button>

        {onOpenHelp && (
          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="Klavye kısayolları ve veri metodolojisi"
            title="Klavye kısayolları ve veri metodolojisi (?)"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-slate-200 apple-interactive hover:bg-white/15 hover:text-white"
          >
            <CircleHelp className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  );
};
