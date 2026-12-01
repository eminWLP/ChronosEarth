import React from 'react';

interface GlobeTelemetryPillProps {
  lat: number;
  lng: number;
  altitude: number;
  webglLost: boolean;
}

export const GlobeTelemetryPill: React.FC<GlobeTelemetryPillProps> = ({
  lat,
  lng,
  altitude,
  webglLost,
}) => {
  const altitudeTier = altitude > 1.8 ? 'Küresel' : altitude > 0.85 ? 'Kıtasal' : 'Bölgesel';
  const latHemisphere = lat >= 0 ? 'K' : 'G';
  const lngHemisphere = lng >= 0 ? 'D' : 'B';

  return (
    <>
      {webglLost && (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-20 z-30 -translate-x-1/2 rounded-full border border-amber-400/40 bg-slate-950/90 px-4 py-1.5 text-xs font-medium text-amber-200 shadow-lg"
        >
          WebGL bağlamı sıfırlandı; grafik sürücüsü geri yükleniyor…
        </div>
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 right-3.5 z-10 hidden 2xl:flex items-center gap-2 rounded-full border border-white/15 bg-[#0b0d11]/90 px-3 py-1 font-mono text-[10px] tabular-nums text-slate-300"
      >
        <span className="text-cyan-300">
          {Math.abs(lat).toFixed(2)}°{latHemisphere} {Math.abs(lng).toFixed(2)}°{lngHemisphere}
        </span>
        <span className="text-white/25">·</span>
        <span>{altitudeTier} ({altitude.toFixed(2)}R)</span>
      </div>
    </>
  );
};
