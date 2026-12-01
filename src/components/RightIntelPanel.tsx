import React, { useState } from 'react';
import { Bookmark, Globe, RefreshCw, Shield, X } from 'lucide-react';
import type {
  CountryIntel,
  DisputedAreaFeature,
  IntelEvent,
  ProvinceInfo,
  RegionInfo,
  StrategicChokepoint,
} from '../types/intel';
import { CountryEventsTab, CountryProvincesTab, CountryRegionsTab } from './intel/CountryListsTabs';
import { CountryProfileTab } from './intel/CountryProfileTab';
import { DisputedAreaDetailView } from './intel/DisputedAreaDetailView';
import { EventDetailView } from './intel/EventDetailView';
import { ChokepointDetailView, ProvinceDetailView } from './intel/GeoEntityDetailView';

interface RightIntelPanelProps {
  selectedCountry: CountryIntel | null;
  selectedEvent: IntelEvent | null;
  selectedProvince?: ProvinceInfo | null;
  selectedRegion?: RegionInfo | null;
  selectedChokepoint?: StrategicChokepoint | null;
  selectedDisputedArea?: DisputedAreaFeature | null;
  disputedAreaEvents?: IntelEvent[];
  countryEvents: IntelEvent[];
  countryMentionedEvents?: IntelEvent[];
  provinceLayerStatus?: 'idle' | 'loading' | 'available' | 'unavailable';
  isCountryWatched?: boolean;
  isEventWatched?: boolean;
  onToggleWatchCountry?: (iso3: string) => void;
  onToggleWatchEvent?: (event: IntelEvent) => void;
  onRefreshBoundaries?: () => void;
  onClose: () => void;
  onSelectEvent: (event: IntelEvent) => void;
  onSelectProvince?: (province: ProvinceInfo) => void;
  onSelectRegion?: (region: RegionInfo) => void;
}

export const RightIntelPanel: React.FC<RightIntelPanelProps> = ({
  selectedCountry,
  selectedEvent,
  selectedProvince,
  selectedRegion,
  selectedChokepoint,
  selectedDisputedArea,
  disputedAreaEvents = [],
  countryEvents,
  countryMentionedEvents = [],
  provinceLayerStatus,
  isCountryWatched = false,
  isEventWatched = false,
  onToggleWatchCountry,
  onToggleWatchEvent,
  onRefreshBoundaries,
  onClose,
  onSelectEvent,
  onSelectProvince,
  onSelectRegion,
}) => {
  const [activeTab, setActiveTab] = useState<'profil' | 'bolgeler' | 'iller' | 'olaylar'>('profil');
  const [provinceSearch, setProvinceSearch] = useState('');
  const [regionSearch, setRegionSearch] = useState('');
  const [copiedField, setCopiedField] = useState<'summary' | 'coords' | null>(null);
  const [flagErrorIso3, setFlagErrorIso3] = useState<string | null>(null);
  const copyTimerRef = React.useRef<number | null>(null);
  const tabRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});

  React.useEffect(
    () => () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    },
    []
  );

  const copyToClipboard = (text: string, field: 'summary' | 'coords') => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).then(() => {
        setCopiedField(field);
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopiedField(null), 2000);
      });
    }
  };

  React.useEffect(() => {
    if (selectedRegion) setActiveTab('bolgeler');
  }, [selectedRegion]);

  React.useEffect(() => {
    setProvinceSearch('');
    setRegionSearch('');
    setFlagErrorIso3(null);
    if (!selectedRegion) {
      setActiveTab('profil');
    }
  }, [selectedCountry?.iso3, selectedRegion]);

  if (!selectedCountry && !selectedEvent && !selectedProvince && !selectedChokepoint && !selectedDisputedArea) {
    return null;
  }

  const provinces = selectedCountry?.provinces || [];
  const regions = selectedCountry?.regions || [];

  return (
    <aside className="pointer-events-auto relative z-20 mr-3 mt-2.5 flex w-[350px] lg:w-[410px] max-w-[calc(100vw-24px)] max-h-full flex-col rounded-2xl obsidian-panel overflow-hidden animate-panel-enter">
      <div className="flex items-center justify-between border-b border-white/15 px-5 py-3.5 bg-white/5">
        <div className="flex items-center gap-2.5">
          <Shield className="h-4 w-4 text-cyan-300" />
          <span className="text-xs font-bold uppercase tracking-apple-tight text-white">
            {selectedEvent
              ? 'Olay İstihbarat Dosyası'
              : selectedDisputedArea
                ? 'Tartışmalı / Fiili Kontrol Alanı'
                : selectedChokepoint
                  ? 'Stratejik Boğaz & Kanal Dosyası'
                  : selectedProvince
                    ? 'İl / Şehir Detay Kartı'
                    : 'Ülke İstihbarat Profili'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {selectedEvent && onToggleWatchEvent && (
            <button
              type="button"
              onClick={() => onToggleWatchEvent(selectedEvent)}
              aria-pressed={isEventWatched}
              aria-label={isEventWatched ? 'Olayı izleme listesinden çıkar' : 'Olayı izlemeye al'}
              title={isEventWatched ? 'İzleniyor — çıkarmak için tıklayın' : 'İzlemeye Al'}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold apple-interactive ${
                isEventWatched
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white'
              }`}
            >
              <Bookmark className="h-3 w-3" aria-hidden="true" />
              <span>{isEventWatched ? 'İzleniyor' : 'İzlemeye Al'}</span>
            </button>
          )}
          {!selectedEvent && !selectedChokepoint && !selectedProvince && selectedCountry && onToggleWatchCountry && (
            <button
              type="button"
              onClick={() => onToggleWatchCountry(selectedCountry.iso3)}
              aria-pressed={isCountryWatched}
              aria-label={isCountryWatched ? 'Ülkeyi izleme listesinden çıkar' : 'Ülkeyi izlemeye al'}
              title={isCountryWatched ? 'İzleniyor — çıkarmak için tıklayın' : 'İzlemeye Al'}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold apple-interactive ${
                isCountryWatched
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white'
              }`}
            >
              <Bookmark className="h-3 w-3" aria-hidden="true" />
              <span>{isCountryWatched ? 'İzleniyor' : 'İzlemeye Al'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-300 apple-interactive hover:bg-white/15 hover:text-white"
            aria-label="Detay panelini kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 custom-scrollbar">
        {selectedEvent && (
          <EventDetailView
            selectedEvent={selectedEvent}
            copiedField={copiedField}
            onCopy={copyToClipboard}
          />
        )}

        {!selectedEvent && selectedDisputedArea && (
          <DisputedAreaDetailView
            area={selectedDisputedArea}
            nearbyEvents={disputedAreaEvents}
            onSelectEvent={onSelectEvent}
          />
        )}

        {!selectedEvent && !selectedDisputedArea && selectedChokepoint && (
          <ChokepointDetailView chokepoint={selectedChokepoint} />
        )}

        {!selectedEvent && !selectedDisputedArea && !selectedChokepoint && selectedProvince && (
          <ProvinceDetailView province={selectedProvince} />
        )}

        {!selectedEvent && !selectedDisputedArea && !selectedChokepoint && !selectedProvince && selectedCountry && (
          <>
            <div className="flex items-center gap-3.5">
              {selectedCountry.flagUrl && flagErrorIso3 !== selectedCountry.iso3 ? (
                <img
                  key={selectedCountry.iso3}
                  src={selectedCountry.flagUrl}
                  alt={`${selectedCountry.nameTr} bayrağı`}
                  onError={() => setFlagErrorIso3(selectedCountry.iso3)}
                  className="h-12 w-[72px] rounded-xl border border-white/20 object-cover shadow-md shrink-0"
                />
              ) : (
                <div className="flex h-12 w-16 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-xs font-mono text-slate-300 shrink-0">
                  {selectedCountry.iso3}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate text-lg font-bold tracking-apple-tight text-white">
                    {selectedCountry.nameTr}
                  </h3>
                  <span className="shrink-0 rounded-full bg-cyan-500/15 border border-cyan-400/25 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-200 flex items-center gap-1">
                    <Globe className="h-3 w-3" />
                    ISO {selectedCountry.iso3}
                  </span>
                </div>
                <p className="truncate text-xs text-slate-300">{selectedCountry.officialNameTr}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="inline-block rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                    {selectedCountry.iso3} · {selectedCountry.regionTr}
                  </span>
                  {onRefreshBoundaries && (
                    <button
                      type="button"
                      onClick={onRefreshBoundaries}
                      disabled={provinceLayerStatus === 'loading'}
                      title="Ülkenin güncel idari sınırlarını ve bölgelerini yeniden çek"
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-200 apple-interactive hover:bg-white/15 disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-2.5 w-2.5 text-cyan-300 ${provinceLayerStatus === 'loading' ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{provinceLayerStatus === 'loading' ? 'Sınırlar yükleniyor' : 'Sınırları Güncelle'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Ülke istihbarat sekmeleri"
              onKeyDown={(e) => {
                const order: Array<'profil' | 'bolgeler' | 'iller' | 'olaylar'> = [
                  'profil',
                  'bolgeler',
                  'iller',
                  'olaylar',
                ];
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
                  { id: 'profil', label: 'İstihbarat' },
                  { id: 'bolgeler', label: 'Bölgeler', count: regions.length, tone: 'text-cyan-200' },
                  { id: 'iller', label: 'İller', count: provinces.length, tone: 'text-cyan-200' },
                  { id: 'olaylar', label: 'Canlı Akış', count: countryEvents.length, tone: 'text-rose-300' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  tabIndex={activeTab === tab.id ? 0 : -1}
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 rounded-full py-1.5 font-semibold apple-interactive flex items-center justify-center gap-1.5 ${
                    activeTab === tab.id
                      ? 'bg-white/20 text-white shadow-sm border border-white/25'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {'count' in tab && (
                    <span className={`rounded-full bg-black/50 px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${tab.tone}`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {activeTab === 'profil' && <CountryProfileTab country={selectedCountry} />}
            {activeTab === 'bolgeler' && (
              <CountryRegionsTab
                regions={regions}
                selectedRegion={selectedRegion}
                regionSearch={regionSearch}
                onChangeRegionSearch={setRegionSearch}
                onSelectRegion={onSelectRegion}
              />
            )}
            {activeTab === 'iller' && (
              <CountryProvincesTab
                provinces={provinces}
                provinceSearch={provinceSearch}
                onChangeProvinceSearch={setProvinceSearch}
                onSelectProvince={onSelectProvince}
              />
            )}
            {activeTab === 'olaylar' && (
              <CountryEventsTab
                countryEvents={countryEvents}
                mentionedEvents={countryMentionedEvents}
                onSelectEvent={onSelectEvent}
              />
            )}
          </>
        )}
      </div>
    </aside>
  );
};
