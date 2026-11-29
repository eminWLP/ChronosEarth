'use client'

import { useMemo, useState, type FC } from 'react'
import type { WorldEvent } from '@/types/event'
import type { SpaceWeatherReport } from '@/lib/api/spaceWeather'
import type { CyberThreatReport } from '@/lib/api/cyber'
import {
  IconConflict,
  IconCyber,
  IconDisaster,
  IconSun,
  IconShield,
  IconReport,
} from '@/lib/utils/icons'

interface CrisisSummaryPanelProps {
  events: WorldEvent[]
  isOpen: boolean
  onClose: () => void
  spaceWeather?: SpaceWeatherReport | null
  cyberReport?: CyberThreatReport | null
}

export const CrisisSummaryPanel: FC<CrisisSummaryPanelProps> = ({
  events,
  isOpen,
  onClose,
  spaceWeather,
  cyberReport,
}) => {
  const [copied, setCopied] = useState(false)

  const sitrep = useMemo(() => {
    const conflicts = events.filter((e) => e.category === 'conflict')
    const diplomacies = events.filter((e) => e.category === 'diplomacy')
    const cyberevents = events.filter((e) => e.category === 'cyber')
    const disasters = events.filter((e) => e.category === 'disaster')
    const criticalEvents = events.filter((e) => e.severity === 3)

    const maxQuake = disasters.reduce<WorldEvent | null>((acc, curr) => {
      if (!curr.magnitude) return acc
      if (!acc || (acc.magnitude ?? 0) < curr.magnitude) return curr
      return acc
    }, null)

    return {
      total: events.length,
      criticalCount: criticalEvents.length,
      conflictCount: conflicts.length,
      diplomacyCount: diplomacies.length,
      cyberCount: cyberevents.length,
      disasterCount: disasters.length,
      topConflict: conflicts[0] || null,
      topDiplomacy: diplomacies[0] || null,
      topCyber: cyberevents[0] || null,
      maxQuake,
      timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    }
  }, [events])

  const handleCopySitrep = async () => {
    const dateStr = new Date().toISOString()
    const reportText = [
      '═══════════════════════════════════════════════',
      'CHRONOSEARTH — GÜNLÜK KÜRESEL KRİZ BRİFİNGİ (SITREP)',
      `Oluşturulma: ${dateStr}`,
      '═══════════════════════════════════════════════',
      'İSTİHBARAT VE TEHDİT ÖZETİ:',
      `• Toplam Olay Sayısı : ${sitrep.total}`,
      `• Kritik Seviye 3    : ${sitrep.criticalCount}`,
      `• Sıcak Çatışma      : ${sitrep.conflictCount}`,
      `• Siber Tehdit       : ${sitrep.cyberCount}`,
      `• Doğal Afet         : ${sitrep.disasterCount}`,
      `• Diplomatik Süreç   : ${sitrep.diplomacyCount}`,
      '───────────────────────────────────────────────',
      'ÖNCELİKLİ RAPORLAR:',
      sitrep.topConflict ? `[ÇATIŞMA] ${sitrep.topConflict.title} (${sitrep.topConflict.country})\n${sitrep.topConflict.description || ''}` : '',
      sitrep.maxQuake ? `[DEPREM] ${sitrep.maxQuake.title} (Büyüklük: M ${sitrep.maxQuake.magnitude?.toFixed(1)}, Derinlik: ${sitrep.maxQuake.depthKm?.toFixed(1)} km)` : '',
      sitrep.topCyber ? `[SİBER] ${sitrep.topCyber.title}\n${sitrep.topCyber.description || ''}` : '',
      sitrep.topDiplomacy ? `[DİPLOMASİ] ${sitrep.topDiplomacy.title}` : '',
      spaceWeather ? `[UZAY HAVASI] Kp-Index: ${spaceWeather.kpIndex.toFixed(1)}/9 (${spaceWeather.stormLevel}) · GPS Etkisi: ${spaceWeather.gpsImpact}` : '',
      cyberReport ? `[C2 BOTNET] Aktif Komuta Sunucusu: ${cyberReport.activeBotnetCount} · Baskın: ${cyberReport.topMalwareFamilies[0]?.name || 'QakBot'}` : '',
      '═══════════════════════════════════════════════',
      'Kaynaklar: GDELT 2.0 · USGS FDSN · NASA EONET · NOAA SWPC · Abuse.ch Feodo Tracker · BBC/AJ News',
    ].filter(Boolean).join('\n')

    try {
      await navigator.clipboard.writeText(reportText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch (err) {
      console.warn('Clipboard kopyalama başarısız:', err)
    }
  }

  if (!isOpen) return null

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-45 bg-black/70 backdrop-blur-sm"
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Günlük Küresel Kriz Özeti"
        className="scale-in fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-blue-500/20 bg-zinc-950/98 shadow-[0_25px_80px_rgba(0,0,0,0.9)] backdrop-blur-2xl overflow-hidden"
      >
        {/* Üst Bar */}
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 border border-blue-500/20">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-blue-400">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
            </div>
            <div>
              <h3 className="text-xs font-black tracking-tight text-white uppercase">
                Günlük Küresel Kriz Raporu
              </h3>
              <p className="text-[9px] text-zinc-500 tracking-wide mt-0.5">
                OSINT SITREP · Son güncelleme: {sitrep.timestamp}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/8 hover:text-white"
            aria-label="Kapat"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* İçerik */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Özet Kartları — 4'lü grid */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'Toplam', icon: null, count: sitrep.total, color: 'text-zinc-200', border: 'border-white/8', bg: 'bg-white/[0.02]' },
              { label: 'Çatışma', icon: <IconConflict className="h-3 w-3 text-red-400" />, count: sitrep.conflictCount, color: 'text-red-400', border: 'border-red-500/20', bg: 'bg-red-500/[0.04]' },
              { label: 'Siber', icon: <IconCyber className="h-3 w-3 text-yellow-400" />, count: sitrep.cyberCount, color: 'text-yellow-400', border: 'border-yellow-500/20', bg: 'bg-yellow-500/[0.04]' },
              { label: 'Afet', icon: <IconDisaster className="h-3 w-3 text-orange-400" />, count: sitrep.disasterCount, color: 'text-orange-400', border: 'border-orange-500/20', bg: 'bg-orange-500/[0.04]' },
            ].map(({ label, icon, count, color, border, bg }) => (
              <div key={label} className={`rounded-xl border ${border} ${bg} p-2.5 text-center`}>
                <div className={`text-lg font-black tabular-nums ${color}`}>{count}</div>
                <div className="flex items-center justify-center gap-1 text-[9px] text-zinc-400 font-medium mt-0.5">
                  {icon}
                  <span>{label}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Kritik uyarı barı */}
          {sitrep.criticalCount > 0 && (
            <div className="flex items-center gap-2.5 rounded-xl border border-red-500/30 bg-red-950/20 px-3 py-2.5">
              <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
              </span>
              <span className="text-xs font-bold text-red-400">
                {sitrep.criticalCount} adet Kritik Seviye 3 olayı aktif &mdash; acil değerlendirme gerekli
              </span>
            </div>
          )}

          {/* Brifing Noktaları */}
          <div className="space-y-2">
            {sitrep.topConflict && (
              <BriefingItem
                dot="bg-red-500"
                label="Birincil Sıcak Çatışma Hattı"
                labelColor="text-red-400"
                title={`${sitrep.topConflict.title} (${sitrep.topConflict.country})`}
                body={sitrep.topConflict.description}
              />
            )}

            {sitrep.maxQuake && (
              <BriefingItem
                dot="bg-orange-500"
                label="En Şiddetli Sismik Aktivite"
                labelColor="text-orange-400"
                title={sitrep.maxQuake.title}
                body={`M ${sitrep.maxQuake.magnitude?.toFixed(1)} büyüklüğünde, ${sitrep.maxQuake.depthKm?.toFixed(1)} km derinlikte tespit edildi.`}
              />
            )}

            {sitrep.topCyber && (
              <BriefingItem
                dot="bg-yellow-500"
                label="Aktif Siber Tehdit Vektörü"
                labelColor="text-yellow-400"
                title={sitrep.topCyber.title}
                body={sitrep.topCyber.description}
              />
            )}

            {sitrep.topDiplomacy && (
              <BriefingItem
                dot="bg-blue-500"
                label="Diplomatik Süreç & Müzakere"
                labelColor="text-blue-400"
                title={sitrep.topDiplomacy.title}
              />
            )}

            {/* Siber ve Uzay Güvenliği Canlı Telemetrisi */}
            {(spaceWeather || cyberReport) && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/[0.06]">
                {spaceWeather && (
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.04] p-2.5">
                    <div className="text-[9px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                      <IconSun className="h-3 w-3 text-amber-400" />
                      <span>Uzay Havası</span>
                    </div>
                    <div className="text-xs font-black text-white mt-1">
                      Kp {spaceWeather.kpIndex.toFixed(1)}/9 · {spaceWeather.stormLevel}
                    </div>
                    <div className="text-[9px] text-zinc-500 mt-0.5">GPS: {spaceWeather.gpsImpact}</div>
                  </div>
                )}
                {cyberReport && (
                  <div className="rounded-xl border border-red-500/20 bg-red-500/[0.04] p-2.5">
                    <div className="text-[9px] font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                      <IconShield className="h-3 w-3 text-red-400" />
                      <span>C2 Botnet Tehditleri</span>
                    </div>
                    <div className="text-xs font-black text-white mt-1">
                      {cyberReport.activeBotnetCount} Aktif Sunucu
                    </div>
                    <div className="text-[9px] text-zinc-500 mt-0.5">
                      {cyberReport.topMalwareFamilies[0]?.name || 'QakBot'} Baskın
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Alt Bar: Paylaş / Kopyala & Kapat */}
        <div className="flex items-center justify-between border-t border-white/[0.05] px-5 py-3 bg-white/[0.015]">
          <button
            onClick={handleCopySitrep}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
              copied
                ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                : 'border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <IconReport className="h-3.5 w-3.5" />
            <span>{copied ? 'Brifing Kopyalandı' : 'Raporu Kopyala'}</span>
          </button>

          <button
            onClick={onClose}
            className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-bold text-white shadow-lg transition-all hover:bg-blue-500"
          >
            Haritaya Dön
          </button>
        </div>
      </div>
    </>
  )
}

const BriefingItem: FC<{
  dot: string
  label: string
  labelColor: string
  title: string
  body?: string
}> = ({ dot, label, labelColor, title, body }) => (
  <div className="flex items-start gap-3 rounded-xl border border-white/[0.04] bg-zinc-900/20 p-3">
    <span className={`mt-1 h-1.5 w-1.5 rounded-full flex-shrink-0 ${dot}`} />
    <div className="min-w-0">
      <span className={`text-[9px] font-bold uppercase tracking-widest ${labelColor}`}>
        {label}
      </span>
      <h4 className="text-xs font-semibold text-zinc-200 mt-0.5 leading-snug line-clamp-2">
        {title}
      </h4>
      {body && (
        <p className="text-[10px] text-zinc-500 mt-1 line-clamp-2 leading-relaxed">
          {body}
        </p>
      )}
    </div>
  </div>
)
