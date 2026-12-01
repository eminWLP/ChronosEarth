import React from 'react';
import { AlertTriangle, Compass, Crosshair, Eye, MapPin, Newspaper, Star } from 'lucide-react';
import { CATEGORY_META, formatNumberTr, formatRelativeTimeTr } from '../../services/dataService';
import type { IntelEvent, ProvinceInfo, RegionInfo } from '../../types/intel';
import { CategoryBadge } from './CategoryBadge';

export const CountryRegionsTab: React.FC<{
  regions: RegionInfo[];
  selectedRegion?: RegionInfo | null;
  regionSearch: string;
  onChangeRegionSearch: (q: string) => void;
  onSelectRegion?: (region: RegionInfo) => void;
}> = ({ regions, selectedRegion, regionSearch, onChangeRegionSearch, onSelectRegion }) => {
  const filtered = regions.filter(
    (r) =>
      r.name.toLocaleLowerCase('tr-TR').includes(regionSearch.toLocaleLowerCase('tr-TR')) ||
      r.centerCity.toLocaleLowerCase('tr-TR').includes(regionSearch.toLocaleLowerCase('tr-TR'))
  );

  return (
    <div className="space-y-3">
      <div className="relative">
        <input
          id="chronos-region-search"
          name="regionSearch"
          type="text"
          aria-label="Bölge veya merkez şehir ara"
          value={regionSearch}
          onChange={(e) => onChangeRegionSearch(e.target.value)}
          placeholder="Bölge veya merkez şehir ara (örn: Marmara, Ege)..."
          className="w-full rounded-full border border-white/20 bg-black/40 py-1.5 px-3.5 text-xs text-white placeholder-slate-400 outline-none focus:border-white/40"
        />
        {regionSearch && (
          <button
            type="button"
            aria-label="Bölge aramasını temizle"
            onClick={() => onChangeRegionSearch('')}
            className="absolute right-3 top-2 text-slate-400 hover:text-white text-xs"
          >
            ✕
          </button>
        )}
      </div>

      <div className="text-[11px] text-slate-400 flex justify-between items-center">
        <span>Toplam {filtered.length} stratejik coğrafi bölge:</span>
        <span className="text-[10px] text-cyan-300 font-medium">Bölgeye odaklanmak için tıklayın</span>
      </div>

      <div className="space-y-3 max-h-[440px] overflow-y-auto custom-scrollbar pr-1">
        {filtered.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-400 content-solid-layer rounded-2xl">
            Bu ülke için kayıtlı özel alt bölge bulunamadı veya arama sonucu boş.
          </div>
        ) : (
          filtered.map((reg) => {
            const isSelected = selectedRegion?.id === reg.id;
            const hasLiveEvents = (reg.activeEventsCount || 0) > 0;
            return (
              <div
                key={reg.id}
                className={`rounded-2xl content-solid-layer p-3.5 space-y-2.5 transition border ${
                  isSelected
                    ? 'border-cyan-400 bg-cyan-950/30 shadow-lg shadow-cyan-500/15'
                    : 'border-white/15 hover:border-white/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                        hasLiveEvents && reg.eventCategoriesPresent?.includes('catisma')
                          ? 'bg-red-500/20 text-red-400 border-red-500/30'
                          : 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30'
                      }`}
                    >
                      {hasLiveEvents && reg.eventCategoriesPresent?.includes('catisma') ? (
                        <Crosshair className="h-3.5 w-3.5 animate-pulse" />
                      ) : hasLiveEvents ? (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      ) : (
                        <Compass className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white tracking-apple-tight flex items-center gap-1.5">
                        <span>{reg.name}</span>
                        {isSelected && (
                          <span className="text-[9px] font-mono bg-cyan-400 text-slate-950 font-bold px-1.5 py-0.5 rounded-full">
                            SEÇİLİ
                          </span>
                        )}
                      </h4>
                      <div className="text-[10px] text-slate-400">
                        Merkez Şehir: <span className="font-semibold text-slate-200">{reg.centerCity}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectRegion && onSelectRegion(reg)}
                    className="flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-500/20 px-2.5 py-1 text-[10px] font-semibold text-cyan-200 apple-interactive hover:bg-cyan-500/30 shrink-0"
                  >
                    <Eye className="h-3 w-3" />
                    <span>Küreye Odakla</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      hasLiveEvents
                        ? 'bg-cyan-500/15 text-cyan-200 border-cyan-400/30'
                        : 'bg-white/5 text-slate-300 border-white/10'
                    }`}
                  >
                    {hasLiveEvents ? 'Açık olay eşleşmesi' : 'Canlı eşleşme yok'}
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <span className="text-slate-400">280 km içindeki olay:</span>
                    <span className="font-mono font-bold text-white">{reg.activeEventsCount || 0}</span>
                  </div>
                </div>

                <div className="bg-black/30 p-2.5 rounded-xl border border-white/10 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
                    <Compass className="h-3 w-3" />
                    <span>Sabit harita referansı · canlı olaylar</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    Bu merkez noktası yalnızca yakın olay eşleştirmesi ve haritada odaklama içindir; sınır veya güncel kontrol alanı değildir.
                  </p>
                  <p className="text-[10px] leading-relaxed text-slate-400">
                    {reg.latestEventTitle ||
                      'Canlı olaylar yalnızca kaynak koordinatı bu bölgenin 280 km çevresine düştüğünde eşleştirilir.'}
                  </p>
                </div>

                {reg.provincesList && reg.provincesList.length > 0 && (
                  <div className="pt-0.5">
                    <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Bölgedeki İdari Birimler & Şehirler:
                    </div>
                    <div className="flex flex-wrap gap-1 max-h-[64px] overflow-y-auto custom-scrollbar">
                      {reg.provincesList.map((pName) => (
                        <span
                          key={pName}
                          className="rounded-full bg-white/10 border border-white/10 px-2 py-0.5 text-[9px] font-medium text-slate-200"
                        >
                          {pName}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const CountryProvincesTab: React.FC<{
  provinces: ProvinceInfo[];
  provinceSearch: string;
  onChangeProvinceSearch: (q: string) => void;
  onSelectProvince?: (province: ProvinceInfo) => void;
}> = ({ provinces, provinceSearch, onChangeProvinceSearch, onSelectProvince }) => {
  const filtered = provinces.filter(
    (p) =>
      p.name.toLocaleLowerCase('tr-TR').includes(provinceSearch.toLocaleLowerCase('tr-TR')) ||
      (p.plateCode && p.plateCode.includes(provinceSearch))
  );

  return (
    <div className="space-y-3">
      <div className="relative">
        <input
          id="chronos-province-search"
          name="provinceSearch"
          type="text"
          aria-label="İl, şehir veya plaka kodu ara"
          value={provinceSearch}
          onChange={(e) => onChangeProvinceSearch(e.target.value)}
          placeholder="İl, şehir veya plaka kodu ara..."
          className="w-full rounded-lg border border-slate-700 bg-slate-900/90 py-1.5 px-3 text-xs text-slate-100 placeholder-slate-400 outline-none focus:border-cyan-400/70"
        />
        {provinceSearch && (
          <button
            type="button"
            aria-label="İl aramasını temizle"
            onClick={() => onChangeProvinceSearch('')}
            className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-200 text-xs"
          >
            ×
          </button>
        )}
      </div>

      <div className="text-[11px] text-slate-400 flex justify-between items-center">
        <span>Toplam {filtered.length} idari bölge listelendi:</span>
        <span className="text-[10px] text-cyan-400">Haritada odaklanmak için tıklayın</span>
      </div>

      <div className="space-y-1.5 max-h-[360px] overflow-y-auto custom-scrollbar pr-1">
        {filtered.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500">
            Eşleşen il veya şehir kaydı bulunamadı.
          </div>
        ) : (
          filtered.map((prov) => (
            <button
              key={prov.id}
              type="button"
              onClick={() => onSelectProvince && onSelectProvince(prov)}
              className="flex w-full items-center justify-between rounded-2xl content-item-surface px-3 py-2 text-left apple-interactive hover:bg-white/10 group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {prov.plateCode ? (
                  <span className="rounded bg-cyan-500/15 border border-cyan-500/30 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-300 shrink-0">
                    {prov.plateCode}
                  </span>
                ) : (
                  <MapPin className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                )}
                <div className="truncate">
                  <span className="text-xs font-semibold text-slate-100 group-hover:text-cyan-300">
                    {prov.name}
                  </span>
                  {prov.isCapital && (
                    <span className="ml-1.5 inline-flex items-center gap-1 text-[10px] text-amber-300">
                      <Star className="h-2.5 w-2.5 fill-amber-300" />
                      <span>Başkent</span>
                    </span>
                  )}
                  <div className="text-[10px] text-slate-400">{prov.region || 'İdari Bölge'}</div>
                </div>
              </div>
              <div className="text-right shrink-0">
                {prov.population ? (
                  <div className="font-mono text-xs text-slate-300">{formatNumberTr(prov.population)}</div>
                ) : null}
                <div className="text-[10px] text-slate-500 group-hover:text-cyan-400 flex items-center justify-end gap-1">
                  <Eye className="h-3 w-3" />
                  <span>Odaklan</span>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export const CountryEventsTab: React.FC<{
  countryEvents: IntelEvent[];
  mentionedEvents?: IntelEvent[];
  onSelectEvent: (event: IntelEvent) => void;
}> = ({ countryEvents, mentionedEvents = [], onSelectEvent }) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between text-[11px] text-slate-400">
      <div className="flex items-center gap-1.5">
        <Newspaper className="h-3.5 w-3.5 text-cyan-400" />
        <span>Konumlu Olaylar ve Sismik Raporlar</span>
      </div>
      <span className="font-mono text-cyan-300">{countryEvents.length} kayıt</span>
    </div>

    {countryEvents.length === 0 ? (
      <div className="rounded-2xl content-solid-layer p-4 text-center text-xs text-slate-400">
        Seçili zaman penceresinde bu ülkeye ait konumlu olay bulunmuyor.
      </div>
    ) : (
      <div className="space-y-2 max-h-[260px] overflow-y-auto custom-scrollbar pr-1">
        {countryEvents.map((ev) => {
          const meta = CATEGORY_META[ev.category];
          return (
            <button
              key={ev.id}
              type="button"
              onClick={() => onSelectEvent(ev)}
              className="flex w-full items-start gap-3 rounded-2xl content-item-surface p-3 text-left apple-interactive hover:bg-white/10"
            >
              <CategoryBadge category={ev.category} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: meta.color }}>
                    {meta.shortLabel}
                  </span>
                  <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] text-emerald-300 font-mono">
                    Kaynak {ev.sourceScore}/100
                  </span>
                </div>
                <div className="mt-1 line-clamp-2 text-xs font-semibold text-white leading-snug">
                  {ev.titleTr}
                </div>
                <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
                  <span className="truncate max-w-[170px]">{ev.locationNameTr}</span>
                  <span className="font-mono text-slate-300">{formatRelativeTimeTr(ev.publishedAt)}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    )}

    {mentionedEvents.length > 0 && (
      <div className="space-y-2 border-t border-white/10 pt-2.5">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-amber-200">
            Başlıkta Ülke Adı Geçen Haberler (Konum Doğrulanmadı)
          </span>
          <span className="font-mono text-amber-300 shrink-0">{mentionedEvents.length}</span>
        </div>
        <p className="text-[10px] leading-relaxed text-slate-400">
          GDELT haber başlığında ülke adı geçmektedir; olay yeri doğrulanmamıştır ve harita pimi/sayacına eklenmez.
        </p>
        <div className="space-y-2 max-h-[200px] overflow-y-auto custom-scrollbar pr-1">
          {mentionedEvents.map((ev) => {
            const meta = CATEGORY_META[ev.category];
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => onSelectEvent(ev)}
                className="flex w-full items-start gap-3 rounded-2xl content-item-surface p-2.5 text-left apple-interactive hover:bg-white/10"
              >
                <CategoryBadge category={ev.category} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: meta.color }}>
                      {meta.shortLabel}
                    </span>
                    <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] text-emerald-300 font-mono">
                      Kaynak {ev.sourceScore}/100
                    </span>
                  </div>
                  <div className="mt-1 line-clamp-2 text-xs font-semibold text-white leading-snug">
                    {ev.titleTr}
                  </div>
                  <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                    <span className="truncate max-w-[170px]">{ev.sourceDomain}</span>
                    <span className="font-mono text-slate-300">{formatRelativeTimeTr(ev.publishedAt)}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    )}
  </div>
);
