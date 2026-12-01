import React from 'react';
import { Anchor, Database, MapPin, Star, Users } from 'lucide-react';
import { formatNumberTr } from '../../services/dataService';
import type { ProvinceInfo, StrategicChokepoint } from '../../types/intel';

export const ChokepointDetailView: React.FC<{ chokepoint: StrategicChokepoint }> = ({ chokepoint }) => (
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

    <h3 className="text-lg font-bold text-slate-100">{chokepoint.name}</h3>
    <p className="text-xs text-slate-400">{chokepoint.region}</p>

    <div className="rounded-xl border border-amber-500/20 bg-amber-950/20 p-3">
      <p className="text-[11px] leading-relaxed text-amber-100/85">
        Bu yerel coğrafi referans güncel gemi trafiği veya tehdit değerlendirmesi içermez.
      </p>
    </div>

    <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3.5">
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        Coğrafi Rolü
      </div>
      <p className="text-xs leading-relaxed text-slate-300">{chokepoint.significance}</p>
    </div>
  </div>
);

export const ProvinceDetailView: React.FC<{ province: ProvinceInfo }> = ({ province }) => (
  <div className="space-y-3.5">
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-0.5 text-[11px] font-semibold text-cyan-200">
        {province.isCapital ? (
          <>
            <Star className="h-3 w-3 text-amber-300 fill-amber-300" />
            <span>Ülke Başkenti</span>
          </>
        ) : (
          <span>İl / İdari Bölge</span>
        )}
      </span>
      {province.plateCode && (
        <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-xs font-bold text-cyan-200">
          PLAKA: {province.plateCode}
        </span>
      )}
    </div>

    <h3 className="text-xl font-bold text-slate-100">{province.name}</h3>
    <p className="text-xs text-slate-400">
      {province.region || 'Bölge'} · {province.countryIso3}
    </p>

    <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs">
      <div className="flex items-start gap-2">
        <Users className="mt-0.5 h-3.5 w-3.5 text-emerald-400 shrink-0" />
        <div>
          <div className="text-[10px] uppercase text-slate-400">Resmi Nüfus</div>
          <div className="font-mono text-sm font-semibold text-slate-200">
            {province.population ? formatNumberTr(province.population) : 'Kayıtlı Veri'}
          </div>
        </div>
      </div>
      <div className="flex items-start gap-2">
        <MapPin className="mt-0.5 h-3.5 w-3.5 text-cyan-400 shrink-0" />
        <div>
          <div className="text-[10px] uppercase text-slate-400">Koordinatlar</div>
          <div className="font-mono text-xs font-medium text-slate-300">
            {Math.abs(province.lat).toFixed(2)}° {province.lat >= 0 ? 'K' : 'G'}, {Math.abs(province.lng).toFixed(2)}° {province.lng >= 0 ? 'D' : 'B'}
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
);
