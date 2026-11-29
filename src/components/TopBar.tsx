import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Anchor,
  Building2,
  Clock,
  Globe2,
  LocateFixed,
  MapPin,
  Pause,
  Play,
  Radio,
  ZoomIn,
  ZoomOut,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import { formatRelativeTimeTr } from '../services/dataService';
import type { GlobeViewMode, SearchResultItem, TimeRangeOption } from '../types/intel';
import type { DataSourceHealth } from '../types/intel';

interface TopBarProps {
  totalActiveEvents: number;
  lastUpdated: string | null;
  timeRange: TimeRangeOption;
  viewMode: GlobeViewMode;
  autoRotate: boolean;
  isRefreshing: boolean;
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
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const sourcePopoverRef = useRef<HTMLDivElement | null>(null);
  const listboxRef = useRef<HTMLDivElement | null>(null);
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

  useEffect(() => {
    setHighlightedIndex(-1);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wrapperRef.current && !wrapperRef.current.contains(target)) {
        setDropdownOpen(false);
      }
      if (sourcePanelOpen && sourcePopoverRef.current && !sourcePopoverRef.current.contains(target)) {
        onCloseSourcePanel?.();
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        if (sourcePanelOpen) onCloseSourcePanel?.();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [sourcePanelOpen, onCloseSourcePanel]);

  const showSearchResults = dropdownOpen && searchQuery.trim().length >= 2;

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSearchResults || searchResults.length === 0) {
      if (e.key === 'Escape') setDropdownOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (highlightedIndex + 1) % searchResults.length;
      setHighlightedIndex(next);
      listboxRef.current?.children[next]?.scrollIntoView?.({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = highlightedIndex <= 0 ? searchResults.length - 1 : highlightedIndex - 1;
      setHighlightedIndex(next);
      listboxRef.current?.children[next]?.scrollIntoView?.({ block: 'nearest' });
    } else if (e.key === 'Enter' && highlightedIndex >= 0 && searchResults[highlightedIndex]) {
      e.preventDefault();
      onSelectSearchResult(searchResults[highlightedIndex]);
      setDropdownOpen(false);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setDropdownOpen(false);
    }
  };

  return (
    <header className="pointer-events-auto relative z-30 mx-3.5 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-2.5 liquid-glass-toolbar shadow-liquid-toolbar select-none">
      <div className="flex items-center gap-3.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white shadow-inner">
          <Globe2 className="h-[18px] w-[18px] text-cyan-300" aria-hidden="true" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-sans text-sm font-bold tracking-apple-tight text-white">
              CHRONOSEARTH
            </h1>
            <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wider ${liveStatusTone}`} role="status" aria-live="polite">
              <span className={`h-1.5 w-1.5 rounded-full ${isRefreshing ? 'animate-pulse bg-amber-300' : hasLiveProvider ? 'bg-emerald-400' : 'bg-rose-300'}`} />
              {liveStatus}
            </span>
          </div>
          <p className="text-[11px] font-medium text-slate-400">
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

      <div ref={wrapperRef} className="relative flex-1 min-w-[240px] max-w-md">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="text"
            role="combobox"
            aria-label="Ülke, il, şehir, boğaz veya olay ara"
            aria-expanded={showSearchResults}
            aria-controls="chronos-search-listbox"
            aria-activedescendant={
              showSearchResults && highlightedIndex >= 0 && searchResults[highlightedIndex]
                ? `search-opt-${searchResults[highlightedIndex].id}`
                : undefined
            }
            aria-autocomplete="list"
            value={searchQuery}
            onFocus={() => setDropdownOpen(true)}
            onKeyDown={handleSearchKeyDown}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder="Ülke, il, şehir (örn: İzmir), boğaz veya olay ara... (/)"
            className="w-full rounded-full border border-white/20 bg-black/35 py-1.5 pl-9 pr-8 text-xs text-white placeholder-slate-400 outline-none transition focus:border-white/40 focus:ring-1 focus:ring-white/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 text-slate-400 hover:text-white"
              aria-label="Aramayı temizle"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {showSearchResults && (
          <div
            ref={listboxRef}
            id="chronos-search-listbox"
            role="listbox"
            aria-label="Arama sonuçları"
            className="absolute left-0 right-0 top-full mt-2 max-h-80 overflow-y-auto rounded-2xl content-solid-layer p-2 shadow-2xl custom-scrollbar z-50"
          >
            {searchResults.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-slate-400">
                Eşleşen ülke, il, şehir veya boğaz kaydı bulunamadı.
              </div>
            ) : (
              searchResults.map((item, idx) => {
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={item.id}
                    id={`search-opt-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={isHighlighted}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => {
                      onSelectSearchResult(item);
                      setDropdownOpen(false);
                    }}
                    className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left apple-interactive ${
                      isHighlighted ? 'bg-cyan-500/20 ring-1 ring-cyan-400/50' : 'hover:bg-white/10'
                    }`}
                  >
                    <div className="mt-0.5 text-cyan-400">
                      {item.type === 'country' && <MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
                      {item.type === 'province' && <Building2 className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />}
                      {item.type === 'chokepoint' && <Anchor className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />}
                      {item.type === 'leader' && <UserCheck className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />}
                      {item.type === 'event' && <ShieldAlert className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-white">{item.title}</div>
                      <div className="truncate text-[11px] text-slate-300">{item.subtitle}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      <div ref={sourcePopoverRef} className="relative flex items-center">
        <button type="button" onClick={onToggleSourcePanel} aria-expanded={sourcePanelOpen} aria-label="Veri kaynağı durumlarını göster" className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/20 px-2 py-1 apple-interactive hover:border-white/25">
          {sourceHealth.map((source) => {
            const tone = source.status === 'online' ? 'bg-emerald-400' : source.status === 'loading' ? 'bg-amber-400' : 'bg-rose-400';
            const statusLabel = source.status === 'online' ? 'TTL içinde başarılı kontrol' : source.status === 'loading' ? 'kontrol ediliyor' : source.updatedAt ? 'son bilinen veri, güncellik kontrolü gerekli' : 'henüz başarılı kontrol yok';
            return <span key={source.id} title={`${source.label}: ${statusLabel} · ${source.eventCount} olay${source.updatedAt ? ` · son başarılı kontrol ${formatRelativeTimeTr(source.updatedAt)}` : ''}`} className="flex items-center gap-1 rounded-full border border-white/10 bg-black/20 px-1.5 py-1 text-[9px] text-slate-300"><i className={`h-1.5 w-1.5 rounded-full ${tone}`} /><span className="hidden sm:inline">{source.id}</span></span>;
          })}
        </button>
        {sourcePanelOpen && (
          <div className="absolute right-0 top-full mt-2 w-80 rounded-2xl border border-white/15 bg-slate-950/95 p-3.5 shadow-2xl backdrop-blur-xl z-50 animate-panel-enter" role="status" aria-label="Veri kaynakları">
            <h2 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-300">Kaynak sağlığı · ücretsiz açık akışlar</h2>
            {sourceHealth.map((source) => (
              <div key={source.id} className="flex items-start gap-2 border-t border-white/10 py-2 first:border-0">
                <i className={`mt-1 h-2 w-2 shrink-0 rounded-full ${source.status === 'online' ? 'bg-emerald-400' : source.status === 'loading' ? 'bg-amber-400' : 'bg-rose-400'}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2 text-[11px] text-white">
                    <span className="font-medium">{source.label}</span>
                    <span className="font-mono tabular-nums text-cyan-200">{source.eventCount} olay</span>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    {source.detail} · {source.updatedAt ? formatRelativeTimeTr(source.updatedAt) : source.status === 'loading' ? 'Bağlanıyor…' : source.status === 'stale' ? 'Henüz başarılı güncelleme yok' : 'Güncelleme bekleniyor'}
                  </p>
                </div>
              </div>
            ))}
            <p className="mt-1.5 border-t border-white/10 pt-1.5 text-[9px] leading-relaxed text-slate-500">
              Kaynaklar kesintiye uğrayabilir; olayların tümünü kapsamaz ve bağımsız teyit anlamına gelmez.
            </p>
          </div>
        )}
      </div>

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
          className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-slate-100 apple-interactive hover:bg-white/15"
        >
          {viewMode === 'satellite' ? 'Uydu & Gece Işıkları' : 'Taktik Vektör'}
        </button>

        <button
          type="button"
          onClick={onToggleAutoRotate}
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
      </div>
    </header>
  );
};
