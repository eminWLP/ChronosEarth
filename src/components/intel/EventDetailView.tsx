import React from 'react';
import { Calendar, Check, Copy, Database, ExternalLink, MapPin } from 'lucide-react';
import { CATEGORY_META, explainSourceScore, formatDateTimeTr, formatRelativeTimeTr } from '../../services/dataService';
import type { IntelEvent } from '../../types/intel';
import { CategoryBadge } from './CategoryBadge';

interface EventDetailViewProps {
  selectedEvent: IntelEvent;
  copiedField: 'summary' | 'coords' | null;
  onCopy: (text: string, field: 'summary' | 'coords') => void;
}

const PROVIDER_DISPLAY_NAMES: Record<IntelEvent['provider'], string> = {
  USGS: 'USGS Deprem Bilgi Merkezi',
  EMSC: 'EMSC-CSEM SeismicPortal (CC BY 4.0)',
  EONET: 'NASA Earth Observatory Natural Event Tracker',
  NWS: 'ABD Ulusal Hava Servisi (NWS)',
  GDACS: 'GDACS · Küresel Afet Uyarı ve Koordinasyon Sistemi',
  GDELT: 'GDELT DOC 2.0 Global Event Database',
  SWPC: 'NOAA Uzay Hava Tahmin Merkezi (SWPC)',
  WIKIMEDIA: 'Wikimedia Güncel Olaylar (CC BY-SA 4.0)',
  SİSTEM: 'ChronosEarth',
};

function getProviderRecordLabel(ev: IntelEvent): string {
  switch (ev.provider) {
    case 'USGS':
      return ev.reviewStatus === 'reviewed' ? 'USGS: uzman incelemesinden geçmiş' : 'USGS: otomatik çözüm';
    case 'EMSC':
      return 'EMSC-RTS sismik katalog · bağımsız teyit değildir';
    case 'EONET':
      return 'NASA açık olay kataloğu; bağımsız teyit değildir';
    case 'NWS':
      return 'Resmi aktif kamu uyarısı; doğrulanmış olay yeri değildir';
    case 'GDACS':
      return 'Küresel afet erken uyarısı; bağımsız olay teyidi değildir';
    case 'SWPC':
      return 'NOAA resmi uzay hava uyarısı; yeryüzü pimi içermez';
    case 'WIKIMEDIA':
      return 'Wikipedia güncel olay özeti; koordinat içermez';
    case 'GDELT':
      return 'GDELT haber dizini; bağımsız teyit değildir';
    default:
      return 'Kayıtlı başlangıç verisi';
  }
}

export const EventDetailView: React.FC<EventDetailViewProps> = ({
  selectedEvent,
  copiedField,
  onCopy,
}) => (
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
          {selectedEvent.provider} ·{' '}
          {selectedEvent.locationPrecision === 'exact'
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
    {selectedEvent.eventType && (
      <div className="inline-flex rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-medium text-cyan-200">
        Olay türü · {selectedEvent.eventType}
      </div>
    )}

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

    {(selectedEvent.provider === 'USGS' || selectedEvent.provider === 'EMSC') &&
      selectedEvent.magnitude != null && (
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
        <div className="flex justify-between items-start gap-3">
          <span className="text-slate-400 shrink-0">Veri Sağlayıcı:</span>
          <span className="font-semibold text-white text-right break-words">
            {PROVIDER_DISPLAY_NAMES[selectedEvent.provider] || 'ChronosEarth'}
          </span>
        </div>
        <div className="flex justify-between items-start gap-3">
          <span className="text-slate-400 shrink-0">Sağlayıcı kaydı:</span>
          <span className="font-mono text-emerald-300 text-right break-words">{getProviderRecordLabel(selectedEvent)}</span>
        </div>
        <div className="flex justify-between items-start gap-3">
          <span className="text-slate-400 shrink-0">Koordinat Sistemi:</span>
          <span className="font-mono text-slate-200 text-right break-words">
            {selectedEvent.lat === null || selectedEvent.lng === null
              ? selectedEvent.locationPrecision === 'title-mention'
                ? 'Başlıkta ülke anılıyor; olay koordinatı sağlanmadı'
                : 'Sağlayıcı olay koordinatı vermedi'
              : `WGS84 EPSG:4326 · ${selectedEvent.locationPrecision === 'approximate' ? 'yaklaşık konum' : 'sağlayıcı koordinatı'}`}
          </span>
        </div>
        <div className="flex justify-between items-start gap-3">
          <span className="text-slate-400 shrink-0">Yayıncı / kaynak:</span>
          <span className="font-mono text-cyan-200 font-medium text-right break-words">
            {selectedEvent.sourceDomain} ({selectedEvent.sourceCountry || 'Uluslararası'}
            {selectedEvent.provider === 'GDELT' ? ' · yayıncı' : ''})
          </span>
        </div>
      </div>
      <div className="border-t border-white/10 pt-2 space-y-1 text-[10px] leading-relaxed text-slate-400">
        <div className="font-mono text-cyan-200">
          {explainSourceScore(selectedEvent).basisLabel}
        </div>
        <p>
          {explainSourceScore(selectedEvent).explanation} Bağımsız doğrulama için aşağıdaki birincil kaynak bağlantısını inceleyin.
        </p>
      </div>
    </div>

    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => {
          const coords =
            selectedEvent.lat !== null && selectedEvent.lng !== null
              ? `${selectedEvent.lat.toFixed(4)}, ${selectedEvent.lng.toFixed(4)}`
              : 'Koordinat sağlanmadı';
          onCopy(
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
            onCopy(`${selectedEvent.lat!.toFixed(4)}, ${selectedEvent.lng!.toFixed(4)}`, 'coords')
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
);
