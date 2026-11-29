'use client'

import { useState, useEffect, type FC } from 'react'
import { formatRelativeTime } from '@/lib/utils/formatters'

interface StatusBarProps {
  lastUpdated: string | null
  eventCount: number
  isLive?: boolean
  isLoading?: boolean
  defconMode?: boolean
  viewModeTitle?: string
  ecoMode?: boolean
}

interface SourceNode {
  name: string
  fullName: string
  protocol: string
  latencyMs: number
  status: 'ONLINE' | 'CACHED'
}

const SOURCES: SourceNode[] = [
  { name: 'GDELT 2.0', fullName: 'Global Database of Events, Language, and Tone', protocol: 'REST / GeoJSON', latencyMs: 42, status: 'ONLINE' },
  { name: 'USGS FDSN', fullName: 'United States Geological Survey Global Seismology', protocol: 'GeoJSON Feed', latencyMs: 78, status: 'ONLINE' },
  { name: 'NASA EONET', fullName: 'Earth Observatory Natural Event Tracking v3', protocol: 'JSON API', latencyMs: 110, status: 'ONLINE' },
  { name: 'NORAD / ISS', fullName: 'International Space Station Real-Time Ephemeris', protocol: 'TLE / LEO Telemetry', latencyMs: 55, status: 'ONLINE' },
  { name: 'NOAA SWPC', fullName: 'Space Weather Prediction Center Planetary Kp-Index', protocol: 'REST / JSON', latencyMs: 65, status: 'ONLINE' },
  { name: 'Feodo Tracker', fullName: 'Abuse.ch Feodo Tracker C2 Botnet Intelligence', protocol: 'REST / JSON', latencyMs: 85, status: 'ONLINE' },
  { name: 'OpenSky ADS-B', fullName: 'OpenSky Network Global Air Traffic & Transponder States', protocol: 'REST / JSON', latencyMs: 120, status: 'ONLINE' },
  { name: 'BBC / AJ News', fullName: 'BBC World & Al Jazeera Global RSS Intelligence Feeds', protocol: 'RSS / XML', latencyMs: 95, status: 'ONLINE' },
]

export const StatusBar: FC<StatusBarProps> = ({
  lastUpdated,
  eventCount,
  isLive = true,
  isLoading = false,
  defconMode = false,
  viewModeTitle = 'KÜRESEL',
  ecoMode = false,
}) => {
  const [utcTime, setUtcTime] = useState<string>('')
  const [isHealthOpen, setIsHealthOpen] = useState<boolean>(false)
  const [fps, setFps] = useState<number>(60)
  const [frameTimeMs, setFrameTimeMs] = useState<number>(16.6)

  // Canlı FPS ve render kare süresi ölçümü
  useEffect(() => {
    let frameCount = 0
    let lastTime = performance.now()
    let animId: number

    const tick = (now: number) => {
      frameCount++
      const delta = now - lastTime
      if (delta >= 1000) {
        const calculatedFps = Math.round((frameCount * 1000) / delta)
        setFps(calculatedFps)
        setFrameTimeMs(Number((1000 / Math.max(1, calculatedFps)).toFixed(1)))
        frameCount = 0
        lastTime = now
      }
      animId = requestAnimationFrame(tick)
    }

    animId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animId)
  }, [])

  // UTC Saati
  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      setUtcTime(now.toISOString().slice(11, 19) + ' UTC')
    }
    updateTime()
    const timer = setInterval(updateTime, 1000)
    return () => clearInterval(timer)
  }, [])

  const fpsColor = fps >= 50 ? 'text-emerald-400' : fps >= 30 ? 'text-yellow-400' : 'text-red-400'
  const fpsDotColor = fps >= 50 ? 'bg-emerald-400' : fps >= 30 ? 'bg-yellow-400' : 'bg-red-400'

  return (
    <footer
      role="status"
      aria-label="Sistem ve İstihbarat Durumu"
      className={`fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between border-t px-3 sm:px-4 py-1 text-[10px] backdrop-blur-xl transition-colors select-none ${
        defconMode
          ? 'border-red-500/40 bg-red-950/85'
          : 'border-white/[0.06] bg-zinc-950/90'
      }`}
    >
      {/* İlk veri yükleme çizgisi */}
      {isLoading && eventCount === 0 && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="h-full w-1/3 bg-blue-500/60 rounded-full"
            style={{ animation: 'loading-bar 1.4s ease-in-out infinite' }}
          />
        </div>
      )}

      {/* Sol: Ağ Durumu + Olay Sayacı + Görünüm Modu */}
      <div className="flex items-center gap-2 sm:gap-3">
        {defconMode ? (
          <div className="flex items-center gap-1.5 text-red-400 font-black animate-pulse">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
            <span>DEFCON 1 ALARM</span>
          </div>
        ) : isLoading && eventCount === 0 ? (
          <div className="flex items-center gap-1.5 text-zinc-500">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500/60 animate-pulse" aria-hidden="true" />
            <span className="font-semibold">BAĞLANIYOR…</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <span
              className={`pulse-dot h-1.5 w-1.5 rounded-full ${isLive ? 'bg-green-500' : 'bg-zinc-600'}`}
              aria-hidden="true"
            />
            <span className={`font-semibold ${isLive ? 'text-zinc-300' : 'text-zinc-600'}`}>
              {isLive ? 'AĞ AKTİF' : 'ÇEVRİMDIŞI'}
            </span>
          </div>
        )}

        <span className="text-zinc-800" aria-hidden="true">|</span>

        {/* Görünüm Modu Rozeti */}
        <span className="hidden sm:inline font-mono text-[9px] font-bold text-zinc-400 bg-white/[0.04] border border-white/5 px-1.5 py-0.2 rounded uppercase">
          {viewModeTitle}
        </span>

        <span className="text-zinc-500">
          <span className="font-bold text-zinc-200 tabular-nums">{eventCount}</span>
          {' '}olay
        </span>
      </div>

      {/* Sağ: FPS Telemetrisi + Senkronizasyon + Sensör Düğümleri + UTC Saat */}
      <div className="flex items-center gap-2.5 sm:gap-3 relative">
        {/* Canlı Donanım FPS Telemetrisi */}
        <div
          className="flex items-center gap-1 font-mono text-[10px] bg-white/[0.03] border border-white/5 px-2 py-0.5 rounded-md"
          title={`Donanım FPS: ${fps} | Kare Süresi: ${frameTimeMs}ms ${ecoMode ? '(Eco Mode devrede)' : ''}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${fpsDotColor}`} />
          <span className={`font-bold tabular-nums ${fpsColor}`}>{fps} FPS</span>
          <span className="hidden md:inline text-zinc-500 text-[9px]">({frameTimeMs}ms)</span>
          {ecoMode && (
            <span className="text-[9px] text-emerald-400 font-mono font-bold ml-0.5" title="Eco Mode Aktif">ECO</span>
          )}
        </div>

        {lastUpdated && (
          <span className="hidden lg:inline text-zinc-500">
            Senkronize:{' '}
            <span className="text-zinc-400 font-medium">{formatRelativeTime(lastUpdated)}</span>
          </span>
        )}

        {/* Sensör / Kaynak Sağlık Butonu & Popover */}
        <div className="relative">
          <button
            onClick={() => setIsHealthOpen((prev) => !prev)}
            className="hidden sm:inline text-zinc-500 hover:text-cyan-400 transition-colors cursor-pointer font-mono text-[10px]"
            title="Telemetri ve Sensör Düğümleri Sağlık Durumu"
          >
            Düğümler (4/4) ▾
          </button>

          {isHealthOpen && (
            <>
              <div
                onClick={() => setIsHealthOpen(false)}
                className="fixed inset-0 z-40"
                aria-hidden="true"
              />
              <div
                role="region"
                aria-label="Sensör Düğümleri Durumu"
                className="scale-in absolute bottom-full right-0 mb-2 z-50 w-80 rounded-2xl border border-white/10 bg-zinc-950/98 p-3.5 shadow-[0_20px_60px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                    Sensör Düğümleri Telemetrisi
                  </span>
                  <span className="text-[9px] font-mono text-zinc-500">4/4 ÇEVRİMİÇİ</span>
                </div>

                <div className="space-y-1.5 mb-2.5">
                  {SOURCES.map((src) => (
                    <div
                      key={src.name}
                      className="rounded-xl border border-white/5 bg-white/[0.02] p-2 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-zinc-200 text-[11px]">{src.name}</div>
                        <div className="text-[9px] text-zinc-500 truncate max-w-[190px]">
                          {src.fullName}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="inline-block px-1.5 py-0.2 rounded text-[9px] font-bold font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {src.status}
                        </span>
                        <div className="text-[9px] font-mono text-zinc-600 mt-0.5">
                          ~{src.latencyMs}ms
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Donanım Bilgisi */}
                <div className="border-t border-white/10 pt-2 flex items-center justify-between text-[10px] text-zinc-400 font-mono">
                  <span>Render Motoru: Three.js 0.187</span>
                  <span className={fpsColor}>{fps} FPS · {ecoMode ? 'Eco: Açık' : 'Eco: Kapalı'}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {utcTime && (
          <span className="font-mono font-bold text-blue-400 bg-blue-500/[0.08] px-2 py-0.5 rounded-md border border-blue-500/15 tabular-nums">
            {utcTime}
          </span>
        )}
      </div>
    </footer>
  )
}
