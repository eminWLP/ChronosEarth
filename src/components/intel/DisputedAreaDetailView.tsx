import React from 'react';
import { Globe, ShieldAlert } from 'lucide-react';
import { formatRelativeTimeTr } from '../../services/dataService';
import type { DisputedAreaFeature, IntelEvent } from '../../types/intel';
import { CategoryBadge } from './CategoryBadge';

interface DisputedAreaDetailViewProps {
  area: DisputedAreaFeature;
  nearbyEvents: IntelEvent[];
  onSelectEvent: (event: IntelEvent) => void;
}

export const DisputedAreaDetailView: React.FC<DisputedAreaDetailViewProps> = ({
  area,
  nearbyEvents,
  onSelectEvent,
}) => {
  const { properties } = area;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tartışmalı / Fiili Kontrol Alanı</span>
            </div>
            <h3 className="mt-1 text-base font-bold text-white">{properties.nameTr}</h3>
            {properties.name !== properties.nameTr && (
              <p className="text-[11px] text-slate-400">{properties.name}</p>
            )}
          </div>
          <span className="shrink-0 rounded-full border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
            {properties.type}
          </span>
        </div>

        <dl className="mt-3 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
            <dt className="text-slate-400">Fiili Yönetim (Admin):</dt>
            <dd className="font-semibold text-amber-200">{properties.administeringCountry}</dd>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
            <dt className="text-slate-400">Egemenlik Kaydı:</dt>
            <dd className="font-medium text-slate-200">{properties.sovereign}</dd>
          </div>
          <div className="border-t border-white/10 pt-2">
            <dt className="text-slate-400">Statü &amp; Hak İddiaları:</dt>
            <dd className="mt-1 leading-relaxed text-slate-200">{properties.note}</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-xl content-solid-layer p-3 text-[11px] leading-relaxed text-slate-300">
        <div className="flex items-center gap-1.5 font-semibold text-cyan-200">
          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kaynak: Natural Earth 10m Disputed Areas</span>
        </div>
        <p className="mt-1 text-slate-400">
          Bu katman anlık askeri cephe hattı değildir; açık kaynak harita veri kümesindeki tartışmalı sınır ve fiili yönetim kayıtlarını gösterir.
        </p>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <span>280 km Yakınındaki Canlı Olaylar</span>
          <span className="font-mono text-cyan-300">{nearbyEvents.length}</span>
        </div>
        {nearbyEvents.length === 0 ? (
          <p className="rounded-xl content-item-surface p-3 text-xs text-slate-400">
            Etkin filtrelerde bu bölge yakınında konumlu canlı olay bulunmuyor.
          </p>
        ) : (
          <div className="space-y-2">
            {nearbyEvents.slice(0, 12).map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onSelectEvent(ev)}
                className="w-full rounded-xl content-item-surface p-2.5 text-left apple-interactive hover:bg-white/10"
              >
                <div className="flex items-center justify-between gap-2">
                  <CategoryBadge category={ev.category} />
                  <span className="font-mono text-[10px] text-slate-400">
                    {formatRelativeTimeTr(ev.publishedAt)}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-100 line-clamp-2">{ev.titleTr}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
