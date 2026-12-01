import React, { useState } from 'react';
import {
  Anchor,
  Building2,
  ChevronLeft,
  Filter,
  Flame,
  Keyboard,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { CATEGORY_META } from '../services/dataService';
import type { DataSourceId, EventCategory, FilterState, SourceScoreTier } from '../types/intel';
import { CollapsedIconRail } from './filters/CollapsedIconRail';

interface LeftFilterPanelProps {
  filters: FilterState;
  categoryCounts: Record<EventCategory, number>;
  sourceCounts: Record<DataSourceId, number>;
  densityEventCount: number;
  provinceCountryName: string | null;
  provinceLayerStatus: 'idle' | 'loading' | 'available' | 'unavailable';
  provinceFeatureCount: number;
  districtLayerStatus?: 'idle' | 'loading' | 'available' | 'unavailable';
  districtFeatureCount?: number;
  disputedLayerStatus?: 'idle' | 'loading' | 'available' | 'unavailable';
  disputedAreaCount?: number;
  onToggleCategory: (category: EventCategory) => void;
  onToggleSource: (source: DataSourceId) => void;
  onEnableAllCategories?: () => void;
  onEnableAllSources?: () => void;
  onChangeSeverity: (severity: 'tumu' | 'kritik' | 'yuksek') => void;
  onChangeSourceScore: (score: SourceScoreTier) => void;
  onToggleProvinces: () => void;
  onToggleDistricts?: () => void;
  onToggleDisputedAreas?: () => void;
  onToggleChokepoints: () => void;
  onToggleEventDensity: () => void;
  onToggleCountryChoropleth?: () => void;
}

const CATEGORIES_ORDER: EventCategory[] = [
  'catisma',
  'diplomasi',
  'ekonomi',
  'afet',
  'teknoloji',
  'gundem',
];

export const LeftFilterPanel: React.FC<LeftFilterPanelProps> = ({
  filters,
  categoryCounts,
  sourceCounts,
  densityEventCount,
  provinceCountryName,
  provinceLayerStatus,
  provinceFeatureCount,
  districtLayerStatus = 'idle',
  districtFeatureCount = 0,
  disputedLayerStatus = 'idle',
  disputedAreaCount = 0,
  onToggleCategory,
  onToggleSource,
  onEnableAllCategories,
  onEnableAllSources,
  onChangeSeverity,
  onChangeSourceScore,
  onToggleProvinces,
  onToggleDistricts,
  onToggleDisputedAreas,
  onToggleChokepoints,
  onToggleEventDensity,
  onToggleCountryChoropleth,
}) => {
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768
  );

  if (collapsed) {
    return (
      <CollapsedIconRail
        filters={filters}
        onExpand={() => setCollapsed(false)}
        onToggleProvinces={onToggleProvinces}
        onToggleChokepoints={onToggleChokepoints}
        onToggleEventDensity={onToggleEventDensity}
      />
    );
  }

  return (
    <aside className="pointer-events-auto relative z-20 ml-3 mt-2.5 flex w-[276px] lg:w-[296px] max-h-full flex-col rounded-2xl obsidian-panel overflow-hidden select-none animate-panel-enter">
      <div className="flex items-center justify-between border-b border-white/15 px-4 py-3 bg-white/5">
        <div className="flex items-center gap-2.5">
          <Layers className="h-4 w-4 text-cyan-300" />
          <h2 className="text-xs font-bold uppercase tracking-apple-tight text-white">
            İstihbarat Katmanları
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="rounded-full p-1 text-slate-300 transition hover:bg-white/15 hover:text-white"
          aria-label="Paneli daralt"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-3.5 custom-scrollbar">
        {/* ÖZEL JEOPOLİTİK VE İL/İLÇE KATMANLARI */}
        <section>
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Coğrafi ve Jeopolitik Katmanlar
          </div>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onToggleProvinces}
              aria-pressed={filters.showProvinces}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left apple-interactive ${
                filters.showProvinces
                  ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                  : 'content-item-surface text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5 text-cyan-300" />
                <span className="text-xs font-medium text-slate-100">İl & Bölge Vektörleri</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${filters.showProvinces ? 'bg-cyan-400/30 text-cyan-200 font-bold' : 'bg-white/10 text-slate-400'}`}>
                {filters.showProvinces ? 'AÇIK' : 'KAPALI'}
              </span>
            </button>
            <p className="px-2 pt-1 text-[10px] leading-relaxed text-slate-400" role="status" aria-live="polite">
              {!filters.showProvinces
                ? 'İl katmanı kapalı.'
                : !provinceCountryName || provinceLayerStatus === 'idle'
                  ? 'İl sınırlarını görmek için önce bir ülke seçin.'
                  : provinceLayerStatus === 'loading'
                    ? `${provinceCountryName}: idari sınırlar yükleniyor…`
                    : provinceLayerStatus === 'available'
                      ? `${provinceCountryName}: ${provinceFeatureCount} idari alan çiziliyor.`
                      : `${provinceCountryName} için açık sınır verisi bulunamadı.`}
            </p>

            {onToggleDistricts && (
              <>
                <button
                  type="button"
                  onClick={onToggleDistricts}
                  aria-pressed={Boolean(filters.showDistricts)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left apple-interactive ${
                    filters.showDistricts
                      ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                      : 'content-item-surface text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 text-cyan-300" />
                    <span className="text-xs font-medium text-slate-100">İlçe Sınırları (ADM2)</span>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${filters.showDistricts ? 'bg-cyan-400/30 text-cyan-200 font-bold' : 'bg-white/10 text-slate-400'}`}>
                    {filters.showDistricts ? 'AÇIK' : 'KAPALI'}
                  </span>
                </button>
                {filters.showDistricts && (
                  <p className="px-2 text-[10px] leading-relaxed text-slate-400" role="status" aria-live="polite">
                    {!provinceCountryName
                      ? 'İlçe sınırları (ADM2) için önce bir ülke seçin.'
                      : districtLayerStatus === 'loading'
                        ? `${provinceCountryName}: ilçe sınırları indiriliyor…`
                        : districtLayerStatus === 'available'
                          ? `${provinceCountryName}: ${districtFeatureCount} ilçe/alt birim çiziliyor.`
                          : `${provinceCountryName} için ADM2 ilçe verisi bulunamadı.`}
                  </p>
                )}
              </>
            )}

            {onToggleDisputedAreas && (
              <>
                <button
                  type="button"
                  onClick={onToggleDisputedAreas}
                  aria-pressed={Boolean(filters.showDisputedAreas)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left apple-interactive ${
                    filters.showDisputedAreas
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                      : 'content-item-surface text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                    <span className="text-xs font-medium text-slate-100">Tartışmalı &amp; Fiili Kontrol</span>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${filters.showDisputedAreas ? 'bg-amber-400/30 text-amber-200 font-bold' : 'bg-white/10 text-slate-400'}`}>
                    {filters.showDisputedAreas ? 'AÇIK' : 'KAPALI'}
                  </span>
                </button>
                {filters.showDisputedAreas && (
                  <p className="px-2 text-[10px] leading-relaxed text-slate-400" role="status" aria-live="polite">
                    {disputedLayerStatus === 'loading'
                      ? 'Natural Earth tartışmalı alanlar yükleniyor…'
                      : disputedLayerStatus === 'available'
                        ? `Natural Earth 10m: ${disputedAreaCount} tartışmalı/fiili kontrol alanı.`
                        : 'Tartışmalı alanlar yüklenemedi.'}
                  </p>
                )}
              </>
            )}

            <button
              type="button"
              onClick={onToggleChokepoints}
              aria-pressed={filters.showChokepoints}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left apple-interactive ${
                filters.showChokepoints
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'content-item-surface text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <Anchor className="h-3.5 w-3.5 text-amber-300" />
                <span className="text-xs font-medium text-slate-100">Stratejik Boğazlar & Kanallar</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${filters.showChokepoints ? 'bg-amber-400/30 text-amber-200 font-bold' : 'bg-white/10 text-slate-400'}`}>
                {filters.showChokepoints ? 'AÇIK' : 'KAPALI'}
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleEventDensity}
              aria-pressed={filters.showEventDensity}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left apple-interactive ${
                filters.showEventDensity
                  ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                  : 'content-item-surface text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <Flame className="h-3.5 w-3.5 text-rose-300" />
                <span className="text-xs font-medium text-slate-100">Olay Yoğunluğu</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${filters.showEventDensity ? 'bg-rose-400/30 text-rose-200 font-bold' : 'bg-white/10 text-slate-400'}`}>
                {filters.showEventDensity ? 'AÇIK' : 'KAPALI'}
              </span>
            </button>
            <p className="px-2 pt-1 text-[10px] leading-relaxed text-slate-400">
              Kesin ve yaklaşık konumlu, etkin filtrelerden geçen kayıtları içerir. Bilinmeyen konumlar dışarıda kalır; yaklaşık noktalar kesin olay yeri değildir.
            </p>
            {onToggleCountryChoropleth && (
              <button
                type="button"
                onClick={onToggleCountryChoropleth}
                aria-pressed={Boolean(filters.showCountryChoropleth)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left apple-interactive ${
                  filters.showCountryChoropleth
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                    : 'content-item-surface text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-cyan-300" />
                  <span className="text-xs font-medium text-slate-100">Ülke Aktivite Renklendirmesi</span>
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${filters.showCountryChoropleth ? 'bg-cyan-400/30 text-cyan-200 font-bold' : 'bg-white/10 text-slate-400'}`}>
                  {filters.showCountryChoropleth ? 'AÇIK' : 'KAPALI'}
                </span>
              </button>
            )}
            {filters.showEventDensity && (
              <div className="rounded-lg border border-white/10 bg-black/20 px-2.5 py-2" aria-live="polite">
                <div className="mb-1.5 flex items-center justify-between text-[9px] text-slate-300">
                  <span>Etkin filtrelerde</span>
                  <span>{densityEventCount.toLocaleString('tr-TR')} konumlu kayıt</span>
                </div>
                {densityEventCount >= 3 ? (
                  <>
                    <div role="img" aria-label="Olay yoğunluğu renk ölçeği: azdan yoğuna" className="h-1.5 rounded-full" style={{ background: 'linear-gradient(90deg, #2dd4bf 0%, #facc15 52%, #ef4444 100%)' }} />
                    <div className="mt-1 flex justify-between text-[8px] text-slate-400"><span>Az</span><span>Yoğun</span></div>
                  </>
                ) : (
                  <p className="text-[9px] leading-relaxed text-amber-200">
                    {densityEventCount === 0
                      ? 'Bu filtrelerde koordinatlı kayıt yok; yoğunluk yüzeyi gösterilmiyor.'
                      : 'Yoğunluk yüzeyi için en az 3 koordinatlı kayıt gerekir.'}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* OLAY KATEGORİLERİ */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Olay Kategorileri
            </div>
            {CATEGORIES_ORDER.some((catId) => !filters.categories[catId]) && onEnableAllCategories && (
              <button
                type="button"
                onClick={onEnableAllCategories}
                className="text-[10px] font-semibold text-cyan-300 hover:text-cyan-200"
              >
                Tümünü Aç
              </button>
            )}
          </div>
          {CATEGORIES_ORDER.every((catId) => !filters.categories[catId]) && (
            <p className="mb-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[10px] text-amber-200" role="status">
              Hiçbir kategori seçili değil; kürede olay görünmüyor.
            </p>
          )}
          <div className="space-y-1.5">
            {CATEGORIES_ORDER.map((catId) => {
              const meta = CATEGORY_META[catId];
              const active = filters.categories[catId];
              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => onToggleCategory(catId)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-1.5 text-left apple-interactive ${
                    active
                      ? 'border-white/25 bg-white/15 text-white'
                      : 'content-item-surface text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: active ? meta.color : '#64748b',
                        boxShadow: active ? `0 0 10px ${meta.color}` : 'none',
                      }}
                    />
                    <span className="truncate text-xs font-medium">{meta.label}</span>
                  </div>
                  <span className="ml-2 rounded-full bg-black/40 px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-200">
                    {categoryCounts[catId] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Veri Kaynakları</div>
            {(['USGS', 'EMSC', 'GDELT', 'EONET', 'NWS', 'GDACS', 'SWPC', 'WIKIMEDIA'] as const).some((src) => !filters.sources[src]) && onEnableAllSources && (
              <button
                type="button"
                onClick={onEnableAllSources}
                className="text-[10px] font-semibold text-cyan-300 hover:text-cyan-200"
              >
                Tümünü Aç
              </button>
            )}
          </div>
          <div className="space-y-1.5">
            {(['USGS', 'EMSC', 'GDELT', 'EONET', 'NWS', 'GDACS', 'SWPC', 'WIKIMEDIA'] as const).map((source) => (
              <button key={source} type="button" onClick={() => onToggleSource(source)} className={`flex w-full items-center justify-between rounded-xl border px-3 py-1.5 text-left apple-interactive ${filters.sources[source] ? 'border-cyan-400/40 bg-cyan-500/15 text-white' : 'border-white/10 bg-black/20 text-slate-400'}`}>
                <span className="text-xs font-medium">
                  {source === 'EMSC'
                    ? 'EMSC Depremler (CC BY 4.0)'
                    : source === 'NWS'
                      ? 'ABD NWS Hava Uyarıları'
                      : source === 'GDACS'
                        ? 'GDACS Küresel Afetler'
                        : source === 'SWPC'
                          ? 'NOAA SWPC Uzay Havası'
                          : source === 'WIKIMEDIA'
                            ? 'Wikimedia Güncel Olaylar'
                            : source}
                </span>
                <span className="font-mono text-[10px] tabular-nums">{sourceCounts[source] ?? 0}</span>
              </button>
            ))}
          </div>
        </section>

        {/* ÖNEM SEVİYESİ */}
        <section>
          <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Filter className="h-3.5 w-3.5 text-cyan-300" />
            <span>Olay Önem Seviyesi</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'tumu', label: 'Tümü' },
                { id: 'yuksek', label: 'Yüksek+' },
                { id: 'kritik', label: 'Kritik' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeSeverity(opt.id)}
                className={`rounded-full py-1.5 text-xs font-medium text-center apple-interactive ${
                  filters.minSeverity === opt.id
                    ? 'border border-cyan-400/60 bg-cyan-500/25 text-cyan-200 font-semibold'
                    : 'content-item-surface text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>Kaynak Puanı</span>
          </div>
          <div className="space-y-1.5">
            {(
              [
                { id: 'tumu', label: 'Tüm kaynaklar' },
                { id: '85plus', label: 'Kaynak puanı 85+' },
                { id: '93plus', label: 'Kaynak puanı 93+' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeSourceScore(opt.id)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-1.5 text-xs apple-interactive ${
                  filters.sourceScoreFilter === opt.id
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200 font-semibold'
                    : 'content-item-surface text-slate-300 hover:text-white'
                }`}
              >
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            Puan, sağlayıcı/yayıncı kaynağına ait kaba bir göstergedir; olayın doğrulandığını göstermez.
          </p>
        </section>

        {/* KISAYOLLAR */}
        <section className="border-t border-white/10 pt-3">
          <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Keyboard className="h-3.5 w-3.5" />
            <span>Komuta Kısayolları</span>
          </div>
          <div className="space-y-1.5 text-[11px] text-slate-300">
            <div className="flex justify-between items-center">
              <span>Hızlı İl/Ülke Arama</span>
              <kbd className="rounded-md border border-white/20 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-slate-200">
                /
              </kbd>
            </div>
            <div className="flex justify-between items-center">
              <span>Dönüşü Durdur / Başlat</span>
              <kbd className="rounded-md border border-white/20 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-slate-200">
                Space
              </kbd>
            </div>
            <div className="flex justify-between items-center">
              <span>Küreyi Yakınlaştır / Uzaklaştır</span>
              <kbd className="rounded-md border border-white/20 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-slate-200">
                + / −
              </kbd>
            </div>
            <div className="flex justify-between items-center">
              <span>Küresel Olay Akışı</span>
              <kbd className="rounded-md border border-white/20 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-slate-200">
                A
              </kbd>
            </div>
            <div className="flex justify-between items-center">
              <span>Görünümü Sıfırla</span>
              <kbd className="rounded-md border border-white/20 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-slate-200">
                ESC
              </kbd>
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
};
