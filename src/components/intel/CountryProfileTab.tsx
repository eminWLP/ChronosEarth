import React from 'react';
import { Building2, CheckCircle2, Database, ExternalLink, Globe, Landmark, UserCheck, Users } from 'lucide-react';
import { formatNumberTr } from '../../services/dataService';
import type { CountryIntel } from '../../types/intel';

export const CountryProfileTab: React.FC<{ country: CountryIntel }> = ({ country }) => {
  const [portraitErrorIso3, setPortraitErrorIso3] = React.useState<string | null>(null);

  React.useEffect(() => {
    setPortraitErrorIso3(null);
  }, [country.iso3]);

  return (
  <div className="space-y-3.5">
    {country.headOfState && (
      <div className="rounded-2xl content-solid-layer p-4 relative overflow-hidden">
        <div className="flex items-start gap-3.5">
          {country.headOfState.photoUrl && portraitErrorIso3 !== country.iso3 ? (
            <div className="relative shrink-0">
              <img
                key={country.iso3}
                src={country.headOfState.photoUrl}
                alt={country.headOfState.name}
                onError={() => setPortraitErrorIso3(country.iso3)}
                className="h-20 w-16 rounded-xl border border-white/25 object-cover shadow-md"
              />
              <span
                className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-slate-800 shadow"
                title="Portre görseli mevcut"
              >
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
                {country.headOfState.title}
              </span>
              <span className="text-[10px] font-mono text-slate-300 bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
                Veri kümesi kaydı
              </span>
            </div>
            <div className="mt-1 text-sm font-bold text-white leading-snug">
              {country.headOfState.name}
            </div>
            {country.headOfState.since && (
              <div className="mt-1 text-[11px] text-slate-400">
                Görev Başlangıcı:{' '}
                <span className="font-mono text-slate-200">{country.headOfState.since}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    )}

    {country.headOfGovernment &&
      country.headOfGovernment.name !== country.headOfState?.name && (
        <div className="rounded-2xl content-solid-layer p-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {country.headOfGovernment.title}
            </span>
            <span className="text-[10px] font-mono text-slate-400">Veri kümesi kaydı</span>
          </div>
          <div className="mt-1 text-sm font-semibold text-slate-100">
            {country.headOfGovernment.name}
          </div>
          {country.headOfGovernment.since && (
            <div className="mt-0.5 text-[11px] text-slate-400">
              Görev Başlangıcı:{' '}
              <span className="font-mono text-slate-300">{country.headOfGovernment.since}</span>
            </div>
          )}
        </div>
      )}

    <div className="rounded-2xl content-solid-layer p-3.5">
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
        <Database className="h-4 w-4" />
        <span>Veri kimlikleri</span>
      </div>
      <div className="mt-2.5 space-y-2 text-[11px] text-slate-400">
        <div className="flex justify-between items-center">
          <span>ISO 3166 kodları</span>
          <span className="font-mono text-slate-200">
            {[country.iso2, country.iso3, country.numericCode].filter(Boolean).join(' · ')}
          </span>
        </div>
        {country.wikidataId && (
          <a
            className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200"
            href={`https://www.wikidata.org/wiki/${country.wikidataId}`}
            target="_blank"
            rel="noreferrer"
          >
            Wikidata kimliği: {country.wikidataId}
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
        <p className="text-[10px] leading-relaxed text-slate-400">
          Bu kodlar ve kimlikler doğruluk yüzdesi değildir. Nüfus ve yönetim bilgileri kaynak veri kümesinin güncelliğine bağlıdır.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-2 gap-2.5">
      <div className="rounded-2xl content-solid-layer p-2.5">
        <div className="flex items-center gap-1.5 text-[10px] uppercase text-slate-400">
          <Building2 className="h-3 w-3 text-cyan-400" />
          <span>Başkent</span>
        </div>
        <div className="mt-1 truncate text-xs font-semibold text-slate-200">{country.capitalTr}</div>
      </div>
      <div className="rounded-2xl content-solid-layer p-2.5">
        <div className="flex items-center gap-1.5 text-[10px] uppercase text-slate-400">
          <Users className="h-3 w-3 text-emerald-400" />
          <span>Resmi Nüfus</span>
        </div>
        <div className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-200">
          {formatNumberTr(country.population)}
        </div>
      </div>
      <div className="rounded-2xl content-solid-layer p-2.5">
        <div className="flex items-center gap-1.5 text-[10px] uppercase text-slate-400">
          <Globe className="h-3 w-3 text-amber-400" />
          <span>Yüzölçümü</span>
        </div>
        <div className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-200">
          {formatNumberTr(country.areaKm2)} km²
        </div>
      </div>
      <div className="rounded-2xl content-solid-layer p-2.5">
        <div className="flex items-center gap-1.5 text-[10px] uppercase text-slate-400">
          <Landmark className="h-3 w-3 text-purple-400" />
          <span>Yönetim Biçimi</span>
        </div>
        <div className="mt-1 truncate text-xs font-semibold text-slate-200">
          {country.governmentFormTr}
        </div>
      </div>
    </div>
  </div>
  );
};
