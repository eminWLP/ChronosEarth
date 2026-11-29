import React, { useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Cpu,
  Crosshair,
  Database,
  ExternalLink,
  Eye,
  Globe,
  Landmark,
  MapPin,
  Newspaper,
  Shield,
  Star,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  CATEGORY_META,
  formatDateTimeTr,
  formatNumberTr,
  formatRelativeTimeTr,
} from '../services/dataService';
import type {
  CountryIntel,
  EventCategory,
  IntelEvent,
  ProvinceInfo,
  RegionInfo,
  StrategicChokepoint,
} from '../types/intel';

interface RightIntelPanelProps {
  selectedCountry: CountryIntel | null;
  selectedEvent: IntelEvent | null;
  selectedProvince?: ProvinceInfo | null;
  selectedRegion?: RegionInfo | null;
  selectedChokepoint?: StrategicChokepoint | null;
  countryEvents: IntelEvent[];
  onClose: () => void;
  onSelectEvent: (event: IntelEvent) => void;
  onSelectProvince?: (province: ProvinceInfo) => void;
  onSelectRegion?: (region: RegionInfo) => void;
}

// Liveuamap Stili Dairesel Vektör İkon Rozeti (Sıfır Emoji)
const CategoryBadge: React.FC<{ category: EventCategory; size?: 'sm' | 'md' | 'lg' }> = ({
  category,
  size = 'md',
}) => {
  const meta = CATEGORY_META[category];
  const sizeClasses =
    size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const iconSize = size === 'sm' ? 12 : size === 'lg' ? 18 : 14;

  const renderIcon = () => {
    switch (meta.iconName) {
      case 'crosshair':
        return <Crosshair size={iconSize} style={{ color: meta.color }} />;
      case 'diplomacy':
        return <Globe size={iconSize} style={{ color: meta.color }} />;
      case 'trending':
        return <TrendingUp size={iconSize} style={{ color: meta.color }} />;
      case 'alert':
        return <AlertTriangle size={iconSize} style={{ color: meta.color }} />;
      case 'cpu':
        return <Cpu size={iconSize} style={{ color: meta.color }} />;
      case 'landmark':
        return <Landmark size={iconSize} style={{ color: meta.color }} />;
      default:
        return <Shield size={iconSize} style={{ color: meta.color }} />;
    }
  };

  return (
    <div
      className={`flex ${sizeClasses} shrink-0 items-center justify-center rounded-full border-2 shadow-md transition`}
      style={{
        borderColor: meta.color,
        backgroundColor: 'rgba(24, 24, 27, 0.94)',
        boxShadow: `0 0 10px ${meta.glowColor}, inset 0 1px 0 rgba(255, 255, 255, 0.35)`,
      }}
    >
      {renderIcon()}
    </div>
  );
};

export const RightIntelPanel: React.FC<RightIntelPanelProps> = ({
  selectedCountry,
  selectedEvent,
  selectedProvince,
  selectedRegion,
  selectedChokepoint,
  countryEvents,
  onClose,
  onSelectEvent,
  onSelectProvince,
  onSelectRegion,
}) => {
  const [activeTab, setActiveTab] = useState<'profil' | 'bolgeler' | 'iller' | 'olaylar'>('profil');
  const [provinceSearch, setProvinceSearch] = useState('');
  const [regionSearch, setRegionSearch] = useState('');
  const [copiedField, setCopiedField] = useState<'summary' | 'coords' | null>(null);
  const copyTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  const copyToClipboard = (text: string, field: 'summary' | 'coords') => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedField(null), 2000);
    }).catch(() => undefined);
  };

  // Eğer haritadan veya aramadan bir bölge seçildiyse doğrudan Bölgeler sekmesini aç
  React.useEffect(() => {
    if (selectedRegion) {
      setActiveTab('bolgeler');
    }
  }, [selectedRegion]);

  if (!selectedCountry && !selectedEvent && !selectedProvince && !selectedChokepoint) {
    return null;
  }

  const provinces = selectedCountry?.provinces || [];
  const regions = selectedCountry?.regions || [];
  const filteredProvinces = provinces.filter((p) =>
    p.name.toLocaleLowerCase('tr-TR').includes(provinceSearch.toLocaleLowerCase('tr-TR')) ||
    (p.plateCode && p.plateCode.includes(provinceSearch))
  );
  const filteredRegions = regions.filter((r) =>
    r.name.toLocaleLowerCase('tr-TR').includes(regionSearch.toLocaleLowerCase('tr-TR')) ||
    r.centerCity.toLocaleLowerCase('tr-TR').includes(regionSearch.toLocaleLowerCase('tr-TR'))
  );

  return (
    <aside className="pointer-events-auto relative z-20 mr-3.5 mt-3 flex w-[420px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-175px)] flex-col rounded-3xl liquid-glass overflow-hidden shadow-liquid-glass animate-panel-enter">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/15 px-5 py-3.5 bg-white/5">
        <div className="flex items-center gap-2.5">
          <Shield className="h-4 w-4 text-cyan-300" />
          <span className="text-xs font-bold uppercase tracking-apple-tight text-white">
            {selectedEvent
              ? 'Olay İstihbarat Dosyası'
              : selectedChokepoint
                ? 'Stratejik Boğaz & Kanal Dosyası'
                : selectedProvince
                  ? 'İl / Şehir Detay Kartı'
                  : 'Ülke İstihbarat Profili'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-1.5 text-slate-300 apple-interactive hover:bg-white/15 hover:text-white"
          aria-label="Detay panelini kapat"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 custom-scrollbar">
        {/* 1. SEÇİLİ OLAY DOSYASI - Liveuamap Formatı & Güçlendirilmiş Bilgi Kaynakları */}
        {selectedEvent && (
          <>
            <div className="flex items-center gap-3">
              <CategoryBadge category={selectedEvent.category} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: CATEGORY_META[selectedEvent.category].color }}
                  >
                    {CATEGORY_META[selectedEvent.category].label}
                  </span>
                  <span className="rounded-full bg-cyan-500/15 border border-cyan-400/30 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-200">
                    Kaynak puanı {selectedEvent.sourceScore}/100
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {selectedEvent.provider} · {selectedEvent.locationPrecision === 'exact'
                    ? 'Sağlayıcı koordinatı'
                    : selectedEvent.locationPrecision === 'approximate'
                      ? 'Yaklaşık koordinat'
                      : selectedEvent.locationPrecision === 'title-mention'
                        ? 'Başlıkta ülke anılıyor · konum teyitsiz'
                        : 'Konum belirlenmedi'}
                </div>
              </div>
            </div>

            <h3 className="text-base font-bold leading-snug tracking-apple-tight text-white">
              {selectedEvent.titleTr}
            </h3>
            {selectedEvent.eventType && <div className="inline-flex rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-medium text-cyan-200">Olay türü · {selectedEvent.eventType}</div>}

            <div className="grid grid-cols-2 gap-2.5 rounded-2xl content-solid-layer p-3.5 text-xs">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
                <div>
                  <div className="text-[10px] uppercase font-semibold text-slate-400">Konum</div>
                  <div className="font-medium text-slate-100">{selectedEvent.locationNameTr}</div>
                  <div className="font-mono text-[10px] text-slate-400">
                    {selectedEvent.lat !== null && selectedEvent.lng !== null
                      ? `${selectedEvent.lat.toFixed(2)}, ${selectedEvent.lng.toFixed(2)}`
                      : 'Koordinat sağlanmadı'}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <div>
                  <div className="text-[10px] uppercase font-semibold text-slate-400">Zaman Damgası</div>
                  <div className="font-medium text-slate-100">
                    {formatDateTimeTr(selectedEvent.publishedAt)}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {formatRelativeTimeTr(selectedEvent.publishedAt)}
                  </div>
                </div>
              </div>
            </div>

            {(selectedEvent.provider === 'USGS' || selectedEvent.provider === 'EMSC') && selectedEvent.magnitude != null && (
              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-orange-500/25 bg-orange-500/10 p-3 text-center">
                <div>
                  <div className="text-[10px] uppercase text-orange-300/80">Büyüklük</div>
                  <div className="font-mono text-sm font-bold tabular-nums text-orange-300">
                    M {selectedEvent.magnitude.toFixed(1)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-orange-300/80">Derinlik</div>
                  <div className="font-mono text-sm font-bold tabular-nums text-white">
                    {selectedEvent.depthKm ?? 0} km
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-orange-300/80">
                    {selectedEvent.provider === 'EMSC' ? 'EMSC Kaydı' : 'USGS Çözümü'}
                  </div>
                  <div className="text-xs font-semibold text-emerald-400">
                    {selectedEvent.provider === 'EMSC'
                      ? 'CC BY 4.0'
                      : selectedEvent.reviewStatus === 'reviewed'
                        ? 'Uzman incelemesinden geçmiş'
                        : 'Otomatik çözüm'}
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl content-solid-layer p-3.5">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                İstihbarat Özeti
              </div>
              <p className="text-xs leading-relaxed text-slate-200">{selectedEvent.summaryTr}</p>
            </div>

            <div className="rounded-2xl content-solid-layer p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-apple-tight border-b border-white/10 pb-2">
                <Database className="h-4 w-4 text-cyan-300" />
                <span>Kaynak ve konum bilgisi</span>
              </div>
              <div className="space-y-2 text-[11px]">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Veri Sağlayıcı:</span>
                  <span className="font-semibold text-white">
                    {selectedEvent.provider === 'USGS'
                      ? 'USGS Deprem Bilgi Merkezi'
                      : selectedEvent.provider === 'EMSC'
                        ? 'EMSC-CSEM SeismicPortal (CC BY 4.0)'
                        : selectedEvent.provider === 'EONET'
                          ? 'NASA Earth Observatory Natural Event Tracker'
                          : selectedEvent.provider === 'NWS'
                            ? 'ABD Ulusal Hava Servisi (NWS)'
                            : selectedEvent.provider === 'GDACS'
                              ? 'Global Disaster Awareness and Coordination System'
                              : selectedEvent.provider === 'GDELT'
                                ? 'GDELT DOC 2.0 Global Event Database'
                                : 'ChronosEarth'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Sağlayıcı kaydı:</span>
                  <span className="font-mono text-emerald-300">
                    {selectedEvent.provider === 'USGS'
                      ? (selectedEvent.reviewStatus === 'reviewed' ? 'USGS: uzman incelemesinden geçmiş' : 'USGS: otomatik çözüm')
                      : selectedEvent.provider === 'EMSC'
                        ? 'EMSC-RTS sismik katalog · bağımsız teyit değildir'
                        : selectedEvent.provider === 'EONET'
                          ? 'NASA açık olay kataloğu; bağımsız teyit değildir'
                          : selectedEvent.provider === 'NWS'
                            ? 'Resmi aktif kamu uyarısı; doğrulanmış olay yeri değildir'
                            : selectedEvent.provider === 'GDACS'
                              ? 'Küresel afet erken uyarısı; bağımsız olay teyidi değildir'
                              : selectedEvent.provider === 'GDELT'
                                ? 'GDELT haber dizini; bağımsız teyit değildir'
                                : 'Kayıtlı başlangıç verisi'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Koordinat Sistemi:</span>
                  <span className="font-mono text-slate-200">
                    {selectedEvent.lat === null || selectedEvent.lng === null
                      ? selectedEvent.locationPrecision === 'title-mention'
                        ? 'Başlıkta ülke anılıyor; olay koordinatı sağlanmadı'
                        : 'Sağlayıcı olay koordinatı vermedi'
                      : `WGS84 EPSG:4326 · ${selectedEvent.locationPrecision === 'approximate' ? 'yaklaşık konum' : 'sağlayıcı koordinatı'}`}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Yayıncı / kaynak:</span>
                  <span className="font-mono text-cyan-200 font-medium">
                    {selectedEvent.sourceDomain} ({selectedEvent.sourceCountry || 'Uluslararası'}{selectedEvent.provider === 'GDELT' ? ' · yayıncı' : ''})
                  </span>
                </div>
              </div>
              <p className="border-t border-white/10 pt-2 text-[10px] leading-relaxed text-slate-500">
                Kaynak puanı olayın doğruluk olasılığı değildir. Haber başlığındaki ülke adı olay yerini kanıtlamaz.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const coords = selectedEvent.lat !== null && selectedEvent.lng !== null
                    ? `${selectedEvent.lat.toFixed(4)}, ${selectedEvent.lng.toFixed(4)}`
                    : 'Koordinat sağlanmadı';
                  copyToClipboard(
                    `${selectedEvent.titleTr}\nKonum: ${selectedEvent.locationNameTr} (${coords})\nZaman: ${selectedEvent.publishedAt}\nKaynak (${selectedEvent.provider}): ${selectedEvent.url}`,
                    'summary'
                  );
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full content-item-surface px-3.5 py-2 text-xs font-medium text-slate-200 apple-interactive hover:text-white"
              >
                {copiedField === 'summary' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300">Özet Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                    <span>Özeti ve Kaynağı Kopyala</span>
                  </>
                )}
              </button>
              {selectedEvent.lat !== null && selectedEvent.lng !== null && (
                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(`${selectedEvent.lat!.toFixed(4)}, ${selectedEvent.lng!.toFixed(4)}`, 'coords')
                  }
                  className="flex items-center justify-center gap-1.5 rounded-full content-item-surface px-3.5 py-2 text-xs font-mono text-slate-200 apple-interactive hover:text-white"
                  aria-label="Koordinatı kopyala"
                >
                  {copiedField === 'coords' ? (
                    <span className="text-emerald-300">Kopyalandı ✓</span>
                  ) : (
                    <span>Koordinat</span>
                  )}
                </button>
              )}
            </div>

            <a
              href={selectedEvent.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/20 px-4 py-2.5 text-xs font-semibold text-cyan-200 apple-interactive hover:bg-cyan-500/30 shadow-md"
            >
              <span>Asıl haber / kaynak kaydını aç</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </>
        )}

        {/* 2. SEÇİLİ STRATEJİK BOĞAZ & KANAL DOSYASI */}
        {!selectedEvent && selectedChokepoint && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-semibold text-cyan-300 flex items-center gap-1.5">
                <Anchor className="h-3.5 w-3.5" />
                Stratejik Deniz Geçidi
              </span>
              <span className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                Yerel referans
              </span>
            </div>

            <h3 className="text-lg font-bold text-slate-100">{selectedChokepoint.name}</h3>
            <p className="text-xs text-slate-400">{selectedChokepoint.region}</p>

            <div className="rounded-xl border border-amber-500/20 bg-amber-950/20 p-3">
              <p className="text-[11px] leading-relaxed text-amber-100/85">
                Bu yerel coğrafi referans güncel gemi trafiği veya tehdit değerlendirmesi içermez.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3.5">
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Coğrafi Rolü
              </div>
              <p className="text-xs leading-relaxed text-slate-300">{selectedChokepoint.significance}</p>
            </div>
          </div>
        )}

        {/* 3. SEÇİLİ İL / ŞEHİR DETAY KARTI */}
        {!selectedEvent && !selectedChokepoint && selectedProvince && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-0.5 text-[11px] font-semibold text-cyan-200">
                {selectedProvince.isCapital ? (
                  <>
                    <Star className="h-3 w-3 text-amber-300 fill-amber-300" />
                    <span>Ülke Başkenti</span>
                  </>
                ) : (
                  <span>İl / İdari Bölge</span>
                )}
              </span>
              {selectedProvince.plateCode && (
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-xs font-bold text-cyan-200">
                  PLAKA: {selectedProvince.plateCode}
                </span>
              )}
            </div>

            <h3 className="text-xl font-bold text-slate-100">{selectedProvince.name}</h3>
            <p className="text-xs text-slate-400">
              {selectedProvince.region || 'Bölge'} · {selectedProvince.countryIso3}
            </p>

            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs">
              <div className="flex items-start gap-2">
                <Users className="mt-0.5 h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Resmi Nüfus</div>
                  <div className="font-mono text-sm font-semibold text-slate-200">
                    {selectedProvince.population ? formatNumberTr(selectedProvince.population) : 'Kayıtlı Veri'}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 text-cyan-400 shrink-0" />
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Koordinatlar</div>
                  <div className="font-mono text-xs font-medium text-slate-300">
                    {selectedProvince.lat.toFixed(2)}° K, {selectedProvince.lng.toFixed(2)}° D
                  </div>
                </div>
              </div>
            </div>

              <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-300 text-[11px] mb-1">
                <Database className="h-3.5 w-3.5" />
                <span>Kamuya açık coğrafi kayıt</span>
              </div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                Bu konum, uygulamadaki yerel il/bölge veri kümesinden alınmıştır. Kaynak ve güncellik bilgisi her kayıt için ayrıca sağlanmıyor.
              </p>
            </div>
          </div>
        )}

        {/* 4. SEÇİLİ ÜLKE İSTİHBARAT PROFİLİ */}
        {!selectedEvent && !selectedChokepoint && !selectedProvince && selectedCountry && (
          <>
            {/* Ülke Başlık & Bayrak */}
            <div className="flex items-center gap-3.5">
              {selectedCountry.flagUrl ? (
                <img
                  key={selectedCountry.iso3}
                  src={selectedCountry.flagUrl}
                  alt={`${selectedCountry.nameTr} bayrağı`}
                  className="h-12 w-[72px] rounded-xl border border-white/20 object-cover shadow-md shrink-0"
                />
              ) : (
                <div className="flex h-12 w-16 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-xs font-mono text-slate-300 shrink-0">
                  {selectedCountry.iso3}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="truncate text-lg font-bold tracking-apple-tight text-white">
                    {selectedCountry.nameTr}
                  </h3>
                  <span className="rounded-full bg-cyan-500/15 border border-cyan-400/25 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-200 flex items-center gap-1">
                    <Globe className="h-3 w-3" />
                    ISO {selectedCountry.iso3}
                  </span>
                </div>
                <p className="truncate text-xs text-slate-300">{selectedCountry.officialNameTr}</p>
                <span className="mt-1 inline-block rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                  {selectedCountry.iso3} · {selectedCountry.regionTr}
                </span>
              </div>
            </div>

            {/* Panel Sekmeleri - HIG Segmented Control */}
            <div
              role="tablist"
              aria-label="Ülke istihbarat sekmeleri"
              onKeyDown={(e) => {
                const order: Array<'profil' | 'bolgeler' | 'iller' | 'olaylar'> = ['profil', 'bolgeler', 'iller', 'olaylar'];
                const idx = order.indexOf(activeTab);
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setActiveTab(order[(idx + 1) % order.length]);
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setActiveTab(order[(idx - 1 + order.length) % order.length]);
                }
              }}
              className="flex rounded-full border border-white/15 bg-black/40 p-1 text-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'profil'}
                onClick={() => setActiveTab('profil')}
                className={`flex-1 rounded-full py-1.5 font-semibold apple-interactive text-center ${
                  activeTab === 'profil'
                    ? 'bg-white/20 text-white shadow-sm border border-white/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                İstihbarat
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'bolgeler'}
                onClick={() => setActiveTab('bolgeler')}
                className={`flex-1 rounded-full py-1.5 font-semibold apple-interactive flex items-center justify-center gap-1.5 ${
                  activeTab === 'bolgeler'
                    ? 'bg-white/20 text-white shadow-sm border border-white/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>Bölgeler</span>
                <span className="rounded-full bg-black/50 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-cyan-200">
                  {regions.length}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'iller'}
                onClick={() => setActiveTab('iller')}
                className={`flex-1 rounded-full py-1.5 font-semibold apple-interactive flex items-center justify-center gap-1.5 ${
                  activeTab === 'iller'
                    ? 'bg-white/20 text-white shadow-sm border border-white/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>İller</span>
                <span className="rounded-full bg-black/50 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-cyan-200">
                  {provinces.length}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'olaylar'}
                onClick={() => setActiveTab('olaylar')}
                className={`flex-1 rounded-full py-1.5 font-semibold apple-interactive flex items-center justify-center gap-1.5 ${
                  activeTab === 'olaylar'
                    ? 'bg-white/20 text-white shadow-sm border border-white/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>Canlı Akış</span>
                <span className="rounded-full bg-black/50 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-rose-300">
                  {countryEvents.length}
                </span>
              </button>
            </div>

            {/* TAB 1: GENEL İSTİHBARAT & LİDER PORTRELERİ */}
            {activeTab === 'profil' && (
              <div className="space-y-3.5">
                {/* LİDER PORTRESİ VE BİLGİSİ */}
                {selectedCountry.headOfState && (
                  <div className="rounded-2xl content-solid-layer p-4 relative overflow-hidden">
                    <div className="flex items-start gap-3.5">
                      {selectedCountry.headOfState.photoUrl ? (
                        <div className="relative shrink-0">
                          <img
                            key={selectedCountry.iso3}
                            src={selectedCountry.headOfState.photoUrl}
                            alt={selectedCountry.headOfState.name}
                            className="h-20 w-16 rounded-xl border border-white/25 object-cover shadow-md"
                          />
                          <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-slate-800 shadow" title="Portre görseli mevcut">
                            <CheckCircle2 className="h-3.5 w-3.5 text-cyan-300" />
                          </span>
                        </div>
                      ) : (
                        <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-400">
                          <UserCheck className="h-6 w-6 text-cyan-300" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                            {selectedCountry.headOfState.title}
                          </span>
                          <span className="text-[10px] font-mono text-slate-300 bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
                            Veri kümesi kaydı
                          </span>
                        </div>

                        <div className="mt-1 text-sm font-bold text-white leading-snug">
                          {selectedCountry.headOfState.name}
                        </div>

                        {selectedCountry.headOfState.since && (
                          <div className="mt-1 text-[11px] text-slate-400">
                            Görev Başlangıcı:{' '}
                            <span className="font-mono text-slate-200">
                              {selectedCountry.headOfState.since}
                            </span>
                          </div>
                        )}

                      </div>
                    </div>
                  </div>
                )}

                {/* Hükümet Başkanı (Varsa) */}
                {selectedCountry.headOfGovernment &&
                  selectedCountry.headOfGovernment.name !== selectedCountry.headOfState?.name && (
                    <div className="rounded-2xl content-solid-layer p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          {selectedCountry.headOfGovernment.title}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">Veri kümesi kaydı</span>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-100">
                        {selectedCountry.headOfGovernment.name}
                      </div>
                      {selectedCountry.headOfGovernment.since && (
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          Görev Başlangıcı:{' '}
                          <span className="font-mono text-slate-300">
                            {selectedCountry.headOfGovernment.since}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                {/* KAYNAK KİMLİKLERİ */}
                <div className="rounded-2xl content-solid-layer p-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                      <Database className="h-4 w-4" />
                      <span>Veri kimlikleri</span>
                    </div>
                  </div>
                  <div className="mt-2.5 space-y-2 text-[11px] text-slate-400">
                    <div className="flex justify-between items-center">
                      <span>ISO 3166 kodları</span>
                      <span className="font-mono text-slate-200">
                        {selectedCountry.iso2} · {selectedCountry.iso3} · {selectedCountry.numericCode}
                      </span>
                    </div>
                    {selectedCountry.wikidataId && <a className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200" href={`https://www.wikidata.org/wiki/${selectedCountry.wikidataId}`} target="_blank" rel="noreferrer">Wikidata kimliği: {selectedCountry.wikidataId}<ExternalLink className="h-3 w-3" /></a>}
                    <p className="text-[10px] leading-relaxed text-slate-500">Bu kodlar ve kimlikler doğruluk yüzdesi değildir. Nüfus ve yönetim bilgileri kaynak veri kümesinin güncelliğine bağlıdır.</p>
                  </div>
                </div>

                {/* Demografi ve Coğrafya Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl content-solid-layer p-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] uppercase text-slate-500">
                      <Building2 className="h-3 w-3 text-cyan-400" />
                      <span>Başkent</span>
                    </div>
                    <div className="mt-1 truncate text-xs font-semibold text-slate-200">
                      {selectedCountry.capitalTr}
                    </div>
                  </div>
                  <div className="rounded-2xl content-solid-layer p-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] uppercase text-slate-500">
                      <Users className="h-3 w-3 text-emerald-400" />
                      <span>Resmi Nüfus</span>
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-200">
                      {formatNumberTr(selectedCountry.population)}
                    </div>
                  </div>
                  <div className="rounded-2xl content-solid-layer p-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] uppercase text-slate-500">
                      <Globe className="h-3 w-3 text-amber-400" />
                      <span>Yüzölçümü</span>
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-200">
                      {formatNumberTr(selectedCountry.areaKm2)} km²
                    </div>
                  </div>
                  <div className="rounded-2xl content-solid-layer p-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] uppercase text-slate-500">
                      <Landmark className="h-3 w-3 text-purple-400" />
                      <span>Yönetim Biçimi</span>
                    </div>
                    <div className="mt-1 truncate text-xs font-semibold text-slate-200">
                      {selectedCountry.governmentFormTr}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: BÖLGELER (COĞRAFİ VE JEOPOLİTİK BÖLGELER) */}
            {activeTab === 'bolgeler' && (
              <div className="space-y-3">
                <div className="relative">
                  <input
                    type="text"
                    value={regionSearch}
                    onChange={(e) => setRegionSearch(e.target.value)}
                    placeholder="Bölge veya merkez şehir ara (örn: Marmara, Ege)..."
                    className="w-full rounded-full border border-white/20 bg-black/40 py-1.5 px-3.5 text-xs text-white placeholder-slate-400 outline-none focus:border-white/40"
                  />
                  {regionSearch && (
                    <button
                      type="button"
                      onClick={() => setRegionSearch('')}
                      className="absolute right-3 top-2 text-slate-400 hover:text-white text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="text-[11px] text-slate-400 flex justify-between items-center">
                  <span>Toplam {filteredRegions.length} stratejik coğrafi bölge:</span>
                  <span className="text-[10px] text-cyan-300 font-medium">Bölgeye odaklanmak için tıklayın</span>
                </div>

                <div className="space-y-3 max-h-[440px] overflow-y-auto custom-scrollbar pr-1">
                  {filteredRegions.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400 content-solid-layer rounded-2xl">
                      Bu ülke için kayıtlı özel alt bölge bulunamadı veya arama sonucu boş.
                    </div>
                  ) : (
                    filteredRegions.map((reg) => {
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
                          {/* Başlık & Odaklanma Butonu */}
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

                          {/* Gerçek koordinatlı olay kapsaması */}
                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${hasLiveEvents ? 'bg-cyan-500/15 text-cyan-200 border-cyan-400/30' : 'bg-white/5 text-slate-300 border-white/10'}`}>
                              {hasLiveEvents ? 'Açık olay eşleşmesi' : 'Canlı eşleşme yok'}
                            </span>
                            <div className="flex items-center gap-1.5 text-[10px]">
                              <span className="text-slate-400">280 km içindeki olay:</span>
                              <span className="font-mono font-bold text-white">{reg.activeEventsCount || 0}</span>
                            </div>
                          </div>

                          {/* Bölgenin betimleyici özeti */}
                          <div className="bg-black/30 p-2.5 rounded-xl border border-white/10 space-y-1">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
                              <Compass className="h-3 w-3" />
                              <span>Sabit harita referansı · canlı olaylar</span>
                            </div>
                            <p className="text-[11px] leading-relaxed text-slate-300">
                              Bu merkez noktası yalnızca yakın olay eşleştirmesi ve haritada odaklama içindir; sınır veya güncel kontrol alanı değildir.
                            </p>
                            <p className="text-[10px] leading-relaxed text-slate-400">{reg.latestEventTitle || 'Canlı olaylar yalnızca kaynak koordinatı bu bölgenin 280 km çevresine düştüğünde eşleştirilir.'}</p>
                          </div>

                          {/* İller Listesi Kapsülleri */}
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
            )}

            {/* TAB 2: İLLER VE ŞEHİRLER (81 İL vb.) */}
            {activeTab === 'iller' && (
              <div className="space-y-3">
                <div className="relative">
                  <input
                    type="text"
                    value={provinceSearch}
                    onChange={(e) => setProvinceSearch(e.target.value)}
                    placeholder="İl, şehir veya plaka kodu ara..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-900/90 py-1.5 px-3 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-400/70"
                  />
                  {provinceSearch && (
                    <button
                      type="button"
                      onClick={() => setProvinceSearch('')}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-200 text-xs"
                    >
                      ×
                    </button>
                  )}
                </div>

                <div className="text-[11px] text-slate-400 flex justify-between items-center">
                  <span>Toplam {filteredProvinces.length} idari bölge listelendi:</span>
                  <span className="text-[10px] text-cyan-400">Haritada odaklanmak için tıklayın</span>
                </div>

                <div className="space-y-1.5 max-h-[360px] overflow-y-auto custom-scrollbar pr-1">
                  {filteredProvinces.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      Eşleşen il veya şehir kaydı bulunamadı.
                    </div>
                  ) : (
                    filteredProvinces.map((prov) => (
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
                            <div className="text-[10px] text-slate-400">
                              {prov.region || 'İdari Bölge'}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {prov.population ? (
                            <div className="font-mono text-xs text-slate-300">
                              {formatNumberTr(prov.population)}
                            </div>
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
            )}

            {/* TAB 3: CANLI OLAY AKIŞI */}
            {activeTab === 'olaylar' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Newspaper className="h-3.5 w-3.5 text-cyan-400" />
                    <span>Aktif Olaylar ve Sismik Raporlar</span>
                  </div>
                  <span className="font-mono text-cyan-300">{countryEvents.length} kayıt</span>
                </div>

                {countryEvents.length === 0 ? (
                  <div className="rounded-2xl content-solid-layer p-4 text-center text-xs text-slate-400">
                    Seçili zaman penceresinde bu ülkeye ait kayıtlı olay bulunmuyor.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[380px] overflow-y-auto custom-scrollbar pr-1">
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
                              <span
                                className="text-[10px] font-bold uppercase tracking-wider"
                                style={{ color: meta.color }}
                              >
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
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
