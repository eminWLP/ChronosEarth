import React from 'react';
import { Anchor, Building2, Flame, Layers, ShieldCheck } from 'lucide-react';
import type { FilterState } from '../../types/intel';

interface LayerTogglesSectionProps {
  filters: FilterState;
  densityEventCount: number;
  provinceCountryName: string | null;
  provinceLayerStatus: 'idle' | 'loading' | 'available' | 'unavailable';
  provinceFeatureCount: number;
  districtLayerStatus: 'idle' | 'loading' | 'available' | 'unavailable';
  districtFeatureCount: number;
  disputedLayerStatus: 'idle' | 'loading' | 'available' | 'unavailable';
  disputedAreaCount: number;
  onToggleProvinces: () => void;
  onToggleDistricts?: () => void;
  onToggleDisputedAreas?: () => void;
  onToggleChokepoints: () => void;
  onToggleEventDensity: () => void;
  onToggleCountryChoropleth?: () => void;
}

export const LayerTogglesSection: React.FC<LayerTogglesSectionProps> = ({
  filters,
  densityEventCount,
  provinceCountryName,
  provinceLayerStatus,
  provinceFeatureCount,
  districtLayerStatus,
  districtFeatureCount,
  disputedLayerStatus,
  disputedAreaCount,
  onToggleProvinces,
  onToggleDistricts,
  onToggleDisputedAreas,
  onToggleChokepoints,
  onToggleEventDensity,
  onToggleCountryChoropleth,
}) => (
  <section>
    <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
      <Layers className="h-3.5 w-3.5 text-cyan-300" />
      <span>Coğrafi ve Jeopolitik Katmanlar</span>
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
          <span className="text-xs font-medium text-slate-100">İl &amp; Bölge Vektörleri</span>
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
          <span className="text-xs font-medium text-slate-100">Stratejik Boğazlar &amp; Kanallar</span>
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
);
