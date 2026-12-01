import React, { useMemo, useState } from 'react';
import { Bookmark, Download, Globe2, MapPin, Newspaper, Radio, RotateCcw, Trash2, X } from 'lucide-react';
import { CATEGORY_META, formatRelativeTimeTr } from '../services/dataService';
import { downloadTextFile, eventsToCsvExport, eventsToJsonExport } from '../services/exportService';
import type { CountryIntel, IntelEvent } from '../types/intel';

interface GlobalFeedPanelProps {
  open: boolean;
  events: IntelEvent[];
  selectedEventId: string | null;
  watchedCountries?: CountryIntel[];
  watchedEvents?: IntelEvent[];
  onSelectEvent: (event: IntelEvent) => void;
  onSelectCountry?: (country: CountryIntel) => void;
  onUnwatchCountry?: (iso3: string) => void;
  onUnwatchEvent?: (event: IntelEvent) => void;
  onResetFilters: () => void;
  onClose: () => void;
}

type FeedTab = 'all' | 'located' | 'unlocated' | 'watched';

export const GlobalFeedPanel: React.FC<GlobalFeedPanelProps> = ({
  open,
  events,
  selectedEventId,
  watchedCountries = [],
  watchedEvents = [],
  onSelectEvent,
  onSelectCountry,
  onUnwatchCountry,
  onUnwatchEvent,
  onResetFilters,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<FeedTab>('all');
  const [visibleLimit, setVisibleLimit] = useState(120);
  const tabRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});

  const locatedCount = useMemo(
    () => events.filter((ev) => ev.lat !== null && ev.lng !== null).length,
    [events]
  );
  const unlocatedCount = events.length - locatedCount;
  const watchedTotal = watchedCountries.length + watchedEvents.length;

  const visibleEvents = useMemo(() => {
    if (activeTab === 'located') {
      return events.filter((ev) => ev.lat !== null && ev.lng !== null);
    }
    if (activeTab === 'unlocated') {
      return events.filter((ev) => ev.lat === null || ev.lng === null);
    }
    if (activeTab === 'watched') {
      return watchedEvents;
    }
    return events;
  }, [events, activeTab, watchedEvents]);

  if (!open) return null;

  const handleExportJson = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`chronosearth-${activeTab}-${stamp}.json`, eventsToJsonExport(visibleEvents), 'application/json;charset=utf-8');
  };

  const handleExportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`chronosearth-${activeTab}-${stamp}.csv`, eventsToCsvExport(visibleEvents), 'text/csv;charset=utf-8');
  };

  return (
    <aside
      aria-label="Küresel Canlı Olay Akışı"
      className="pointer-events-auto relative z-20 mr-3 mt-2.5 flex w-[350px] lg:w-[410px] max-w-[calc(100vw-24px)] max-h-full flex-col rounded-2xl obsidian-panel overflow-hidden animate-panel-enter"
    >
      <div className="flex items-center justify-between border-b border-white/15 px-5 py-3.5 bg-white/5">
        <div className="flex items-center gap-2.5">
          <Radio className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          <h2 className="text-xs font-bold uppercase tracking-apple-tight text-white">
            Küresel Olay Akışı
          </h2>
          <span className="rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-cyan-200">
            {events.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={visibleEvents.length === 0}
            aria-label="Görünür olayları JSON olarak indir"
            title="Görünür olayları JSON olarak dışa aktar"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-1 font-mono text-[10px] text-slate-200 hover:bg-white/15 disabled:opacity-40"
          >
            <Download className="h-3 w-3 text-cyan-300" aria-hidden="true" />
            <span>JSON</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleEvents.length === 0}
            aria-label="Görünür olayları CSV olarak indir"
            title="Görünür olayları CSV olarak dışa aktar"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-1 font-mono text-[10px] text-slate-200 hover:bg-white/15 disabled:opacity-40"
          >
            <Download className="h-3 w-3 text-amber-300" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-300 apple-interactive hover:bg-white/15 hover:text-white"
            aria-label="Olay akışını kapat"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="px-4 pt-3 pb-2 border-b border-white/10">
        <div
          role="tablist"
          aria-label="Olay akışı görünüm filtresi"
          onKeyDown={(e) => {
            const order: FeedTab[] = ['all', 'located', 'unlocated', 'watched'];
            const idx = order.indexOf(activeTab);
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              const nextId = order[(idx + 1) % order.length];
              setActiveTab(nextId);
              tabRefs.current[nextId]?.focus();
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              const nextId = order[(idx - 1 + order.length) % order.length];
              setActiveTab(nextId);
              tabRefs.current[nextId]?.focus();
            }
          }}
          className="flex rounded-full border border-white/15 bg-black/40 p-1 text-xs"
        >
          {(
            [
              { id: 'all', label: 'Tümü', count: events.length },
              { id: 'located', label: 'Konumlu', count: locatedCount },
              { id: 'unlocated', label: 'Pimsiz', count: unlocatedCount },
              { id: 'watched', label: 'İzlenenler', count: watchedTotal },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                tabIndex={selected ? 0 : -1}
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 rounded-full py-1.5 px-2 font-semibold apple-interactive flex items-center justify-center gap-1.5 ${
                  selected
                    ? 'bg-white/20 text-white shadow-sm border border-white/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className="rounded-full bg-black/50 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-cyan-200">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 px-1 text-[10px] leading-relaxed text-slate-400">
          Koordinatı olmayan GDELT haberleri ve konumsız uyarılar haritada pimlenmez; bu akışta her zaman listelenir.
        </p>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3.5 custom-scrollbar">
        {activeTab === 'watched' && watchedCountries.length > 0 && (
          <div className="space-y-1.5 pb-2 border-b border-white/10">
            <div className="flex items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
              <Bookmark className="h-3 w-3" aria-hidden="true" />
              <span>İzlenen Ülkeler ({watchedCountries.length})</span>
            </div>
            {watchedCountries.map((country) => (
              <div
                key={country.iso3}
                className="flex items-center justify-between gap-2 rounded-xl content-item-surface px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => onSelectCountry?.(country)}
                  className="flex-1 text-left text-xs font-semibold text-white hover:text-cyan-200 truncate"
                >
                  {country.nameTr} <span className="font-mono text-[10px] text-slate-400">({country.iso3})</span>
                </button>
                {onUnwatchCountry && (
                  <button
                    type="button"
                    onClick={() => onUnwatchCountry(country.iso3)}
                    aria-label={`${country.nameTr} ülkesini izlemeden çıkar`}
                    className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {visibleEvents.length === 0 && (activeTab !== 'watched' || watchedCountries.length === 0) ? (
          <div role="status" className="rounded-2xl content-solid-layer p-6 text-center">
            <Globe2 className="mx-auto h-8 w-8 text-slate-500" aria-hidden="true" />
            <p className="mt-2 text-xs font-semibold text-slate-200">
              {activeTab === 'watched' ? 'İzleme listeniz henüz boş' : 'Bu görünümde gösterilecek olay yok'}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {activeTab === 'watched'
                ? 'Ülke veya olay detay kartlarındaki "İzlemeye Al" düğmesiyle takip listesi oluşturabilirsiniz.'
                : 'Etkin kategori, kaynak veya zaman penceresi filtreleri tüm kayıtları gizlemiş olabilir.'}
            </p>
            {activeTab !== 'watched' && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/20 px-3.5 py-1.5 text-xs font-semibold text-cyan-200 apple-interactive hover:bg-cyan-500/30"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Filtreleri Sıfırla</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {visibleEvents.slice(0, visibleLimit).map((ev) => {
            const meta = CATEGORY_META[ev.category];
            const hasCoords = ev.lat !== null && ev.lng !== null;
            const isSelected = selectedEventId === ev.id;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => onSelectEvent(ev)}
                className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left apple-interactive transition ${
                  isSelected
                    ? 'border border-cyan-400/60 bg-cyan-950/35'
                    : 'content-item-surface hover:bg-white/10'
                }`}
              >
                <span
                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: meta.color,
                    boxShadow: `0 0 10px ${meta.glowColor}`,
                  }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: meta.color }}
                      >
                        {meta.shortLabel}
                      </span>
                      <span className="rounded-full border border-white/15 bg-black/45 px-1.5 py-0.5 font-mono text-[9px] text-slate-200">
                        {ev.provider}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[10px] tabular-nums text-slate-300">
                        {formatRelativeTimeTr(ev.publishedAt)}
                      </span>
                      {activeTab === 'watched' && onUnwatchEvent && (
                        <span
                          role="button"
                          tabIndex={0}
                          aria-label={`${ev.titleTr} olayını izlemeden çıkar`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onUnwatchEvent(ev);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              onUnwatchEvent(ev);
                            }
                          }}
                          className="rounded-full p-0.5 text-slate-400 hover:bg-white/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-1 line-clamp-2 text-xs font-semibold leading-snug text-white">
                    {ev.titleTr}
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1 truncate">
                      {hasCoords ? (
                        <MapPin className="h-3 w-3 shrink-0 text-cyan-300" aria-hidden="true" />
                      ) : (
                        <Newspaper className="h-3 w-3 shrink-0 text-amber-300" aria-hidden="true" />
                      )}
                      <span className="truncate">
                        {hasCoords ? ev.locationNameTr : 'Koordinat yok · pimsiz kayıt'}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-emerald-300 shrink-0">
                      Kaynak {ev.sourceScore}/100
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
            {visibleEvents.length > visibleLimit && (
              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 120)}
                  className="rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-[11px] font-medium text-cyan-200 hover:bg-white/15"
                >
                  Daha fazla göster ({visibleEvents.length - visibleLimit} kayıt daha)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
