'use client'

import { type FC } from 'react'
import type { CyberThreatReport } from '@/lib/api/cyber'
import type { CveFeedReport } from '@/lib/api/cve'
import { IconShield, IconCyber, IconBug, IconAlert } from '@/lib/utils/icons'

interface CyberThreatPanelProps {
  report: CyberThreatReport
  cveReport?: CveFeedReport
  onClose: () => void
  onRefresh?: () => void
  isValidating?: boolean
}

const MALWARE_COLORS: Record<string, string> = {
  QakBot: '#ef4444',
  Emotet: '#f97316',
  Dridex: '#eab308',
  Pikabot: '#a855f7',
  IcedID: '#06b6d4',
  Cobalt: '#ec4899',
}

const CVE_SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#eab308',
  LOW: '#6b7280',
}

function getMalwareColor(name: string): string {
  return MALWARE_COLORS[name] ?? '#6b7280'
}

export const CyberThreatPanel: FC<CyberThreatPanelProps> = ({
  report,
  cveReport,
  onClose,
  onRefresh,
  isValidating = false,
}) => {
  const alertRatio =
    report.totalTrackedNodes > 0
      ? Math.round((report.activeBotnetCount / report.totalTrackedNodes) * 100)
      : 0

  const alertColor =
    alertRatio >= 60 ? '#ef4444' : alertRatio >= 30 ? '#f97316' : '#eab308'

  return (
    <aside
      aria-label="Canlı Siber Tehdit İstihbaratı Paneli"
      className="fixed inset-y-0 right-0 z-50 flex flex-col w-80 max-w-[calc(100vw-2rem)] border-l border-red-500/30 bg-zinc-950/98 shadow-[0_0_60px_rgba(239,68,68,0.15)] backdrop-blur-xl"
    >
      {/* Üst Başlık */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3 select-none flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <IconCyber className="h-3.5 w-3.5 text-red-400" />
              <h2 className="text-xs font-black uppercase tracking-widest text-red-400 font-mono">
                SİBER TEHDİT MATRİSİ
              </h2>
            </div>
            <p className="text-[9px] text-zinc-500 font-mono leading-none mt-0.5">
              Feodo Tracker C2 · CIRCL CVE
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isValidating}
              className={`rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white transition-all ${isValidating ? 'animate-spin text-red-400' : ''}`}
              title="Yenile"
              aria-label="Siber tehdit verisini yenile"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                <path d="M21 2v6h-6" /><path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
                <path d="M3 22v-6h6" /><path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
              </svg>
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white transition-all"
            aria-label="Siber tehdit panelini kapat"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Özet Metrikler */}
      <div className="grid grid-cols-2 gap-2 p-3 border-b border-white/[0.07] flex-shrink-0">
        <div className="rounded-xl border border-white/[0.07] bg-zinc-900/60 p-2.5 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-0.5">
            <IconShield className="h-3 w-3" />
            <span>Aktif C2</span>
          </div>
          <div className="text-xl font-black font-mono" style={{ color: alertColor }}>
            {report.activeBotnetCount}
          </div>
          <div className="text-[9px] text-zinc-500 font-mono">
            / {report.totalTrackedNodes} toplam
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.07] bg-zinc-900/60 p-2.5 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-1">
            <IconBug className="h-3 w-3" />
            <span>CVE</span>
          </div>
          <div className="text-xl font-black font-mono text-orange-400">
            {cveReport?.advisories.filter(a => a.severityLevel === 'CRITICAL' || a.severityLevel === 'HIGH').length ?? 0}
          </div>
          <div className="text-[9px] text-zinc-500 font-mono">
            krit/yüksek zafiyet
          </div>
        </div>
      </div>

      {/* Top Malware Aileleri */}
      <div className="p-3 border-b border-white/[0.07] flex-shrink-0">
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-2">
          <IconAlert className="h-3 w-3 text-red-400" />
          <span>En Aktif Zararlı Yazılım</span>
        </div>
        <div className="space-y-1.5">
          {report.topMalwareFamilies.slice(0, 4).map((fam) => {
            const color = getMalwareColor(fam.name)
            const pct = report.totalTrackedNodes > 0
              ? Math.round((fam.count / report.totalTrackedNodes) * 100)
              : 0
            return (
              <div key={fam.name} className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-[11px] font-mono font-semibold" style={{ color }}>
                      {fam.name}
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono">{fam.count} C2</span>
                  </div>
                  <div className="h-0.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* CIRCL CVE Zafiyet Feed */}
      {cveReport && cveReport.advisories.length > 0 && (
        <div className="p-3 border-b border-white/[0.07] flex-shrink-0 max-h-48 overflow-y-auto">
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-2 sticky top-0 bg-zinc-950/98 py-0.5">
            <IconBug className="h-3 w-3 text-orange-400" />
            <span>CIRCL CVE — Yeni Zafiyetler</span>
          </div>
          <div className="space-y-1.5">
            {cveReport.advisories.slice(0, 6).map((adv) => {
              const sevColor = CVE_SEVERITY_COLOR[adv.severityLevel] ?? '#6b7280'
              return (
                <div key={adv.id} className="rounded-lg border border-white/[0.05] bg-zinc-900/40 p-2">
                  <div className="flex items-start justify-between gap-1 mb-0.5">
                    <span className="text-[9px] font-black font-mono" style={{ color: sevColor }}>
                      {adv.cveId}
                    </span>
                    <span
                      className="text-[8px] font-bold font-mono px-1 py-0.2 rounded border"
                      style={{ color: sevColor, borderColor: `${sevColor}40`, backgroundColor: `${sevColor}15` }}
                    >
                      {adv.severityLevel}
                    </span>
                  </div>
                  {adv.affectedPackage && (
                    <span className="text-[9px] text-zinc-500 font-mono">{adv.affectedPackage} · </span>
                  )}
                  <span className="text-[9px] text-zinc-400 line-clamp-2 leading-tight">
                    {adv.details.slice(0, 90)}…
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Aktif C2 Düğüm Listesi */}
      <div className="flex flex-col flex-1 overflow-hidden p-3">
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-2">
          <IconShield className="h-3 w-3 text-yellow-400" />
          <span>Tespit Edilen C2 Botnet Düğümleri</span>
        </div>
        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5" style={{ scrollbarWidth: 'thin' }}>
          {report.nodes.slice(0, 20).map((node) => {
            const isOnline = node.status === 'online'
            const malColor = getMalwareColor(node.malware)
            return (
              <div
                key={node.ip_address}
                className={`rounded-xl border p-2.5 transition-all ${
                  isOnline
                    ? 'border-red-500/30 bg-red-500/[0.05]'
                    : 'border-white/[0.05] bg-zinc-900/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${
                        isOnline ? 'bg-red-500 animate-pulse' : 'bg-zinc-600'
                      }`}
                    />
                    <span className="text-[11px] font-mono text-white font-semibold">
                      {node.ip_address}:{node.port}
                    </span>
                  </div>
                  <span
                    className="text-[9px] font-black font-mono px-1.5 py-0.5 rounded border"
                    style={{ color: malColor, borderColor: `${malColor}40`, backgroundColor: `${malColor}15` }}
                  >
                    {node.malware}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[9px] text-zinc-500 font-mono">
                    {node.as_name || 'Unknown ASN'} · {node.country}
                  </span>
                  <a
                    href={`https://feodotracker.abuse.ch/browse/host/${node.ip_address}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[9px] text-zinc-500 hover:text-zinc-300 font-mono underline underline-offset-2 transition-colors"
                    aria-label={`${node.ip_address} için Feodo Tracker sayfasını aç`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    Feodo ↗
                  </a>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Alt Zaman Damgası */}
      <div className="flex items-center justify-between border-t border-white/[0.07] px-4 py-2 flex-shrink-0">
        <span className="text-[9px] text-zinc-500 font-mono">
          Feodo Tracker · CIRCL CVE
        </span>
        <span className="text-[9px] text-zinc-600 font-mono">
          {new Date(report.updatedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </aside>
  )
}
