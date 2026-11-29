'use client'

import type { FC } from 'react'
import {
  IconSun,
  IconFire,
  IconShield,
  IconGlobe,
  IconConflict,
  IconVolume,
  IconRadar,
  IconPlane,
} from '@/lib/utils/icons'

interface QuickControlsProps {
  autoRotate: boolean
  onToggleAutoRotate: () => void
  showArcs: boolean
  onToggleArcs: () => void
  showRings: boolean
  onToggleRings: () => void
  showBorders: boolean
  onToggleBorders: () => void
  showHeatmap: boolean
  onToggleHeatmap: () => void
  showTerminator: boolean
  onToggleTerminator: () => void
  showNightLights: boolean
  onToggleNightLights: () => void
  showSatellite: boolean
  onToggleSatellite: () => void
  showSpaceWeather?: boolean
  onToggleSpaceWeather?: () => void
  showCyberPanel?: boolean
  onToggleCyberPanel?: () => void
  showFlights?: boolean
  onToggleFlights?: () => void
  showThermal?: boolean
  onToggleThermal?: () => void
  showInfrastructure?: boolean
  onToggleInfrastructure?: () => void
  onOpenInfrastructure?: () => void
  showFrontlines?: boolean
  onToggleFrontlines?: () => void
  ecoMode?: boolean
  onToggleEcoMode?: () => void
  voiceEnabled?: boolean
  onToggleVoice?: () => void
  isMuted: boolean
  onToggleAudio: () => void
  onResetView: () => void
  onRefresh: () => void
  onOpenSitrep: () => void
  onOpenChokepoints?: () => void
  isValidating: boolean
}

export const QuickControls: FC<QuickControlsProps> = ({
  autoRotate,
  onToggleAutoRotate,
  showArcs,
  onToggleArcs,
  showRings,
  onToggleRings,
  showBorders,
  onToggleBorders,
  showHeatmap,
  onToggleHeatmap,
  showTerminator,
  onToggleTerminator,
  showNightLights,
  onToggleNightLights,
  showSatellite,
  onToggleSatellite,
  showSpaceWeather = false,
  onToggleSpaceWeather,
  showThermal = true,
  onToggleThermal,
  showCyberPanel = false,
  onToggleCyberPanel,
  showFlights = false,
  onToggleFlights,
  showInfrastructure = false,
  onToggleInfrastructure,
  onOpenInfrastructure,
  showFrontlines = false,
  onToggleFrontlines,
  ecoMode = false,
  onToggleEcoMode,
  voiceEnabled = false,
  onToggleVoice,
  isMuted,
  onToggleAudio,
  onResetView,
  onRefresh,
  onOpenSitrep,
  onOpenChokepoints,
  isValidating,
}) => {
  return (
    <div
      role="toolbar"
      aria-label="3D Küre Görsel Kontrolleri"
      className="fixed bottom-12 right-3 sm:right-4 z-30 flex flex-col items-center gap-1 rounded-2xl border border-white/10 bg-zinc-950/90 p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.8)] backdrop-blur-md"
    >
      {/* 1. GRUP: KATMAN KONTROLLERİ */}
      <div className="flex flex-col items-center gap-1">
        {/* 3D Kriz Isı Haritası (HexBin Heatmap) */}
        <button
          onClick={onToggleHeatmap}
          title={showHeatmap ? '3D Isı Haritasını Gizle' : '3D Kriz Isı Haritasını Göster'}
          className={`rounded-xl p-2 text-xs transition-all ${
            showHeatmap
              ? 'bg-red-600 text-white shadow-md'
              : 'text-zinc-400 hover:bg-white/10 hover:text-white'
          }`}
          aria-label="Isı haritasını aç/kapat"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
          </svg>
        </button>

        {/* Ülke Sınırları */}
        <button
          onClick={onToggleBorders}
          title={showBorders ? 'Ülke Sınırlarını Gizle' : 'Ülke Sınırlarını Göster'}
          className={`rounded-xl p-2 text-xs transition-all ${
            showBorders
              ? 'bg-cyan-600 text-white shadow-md'
              : 'text-zinc-400 hover:bg-white/10 hover:text-white'
          }`}
          aria-label="Ülke sınırlarını aç/kapat"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
            <line x1="8" y1="2" x2="8" y2="18" />
            <line x1="16" y1="6" x2="16" y2="22" />
          </svg>
        </button>

        {/* Yaylar (Arcs) */}
        <button
          onClick={onToggleArcs}
          title={showArcs ? 'Jeopolitik Yayları Gizle' : 'Jeopolitik Yayları Göster'}
          className={`rounded-xl p-2 text-xs transition-all ${
            showArcs
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-zinc-400 hover:bg-white/10 hover:text-white'
          }`}
          aria-label="Yay katmanını aç/kapat"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path d="M4 14.5A7.5 7.5 0 0 1 19 14.5M7 14.5A4.5 4.5 0 0 1 16 14.5M10 14.5a1.5 1.5 0 0 1 3 0" />
          </svg>
        </button>

        {/* Dalgalar (Rings) */}
        <button
          onClick={onToggleRings}
          title={showRings ? 'Afet/Deprem Dalgalarını Gizle' : 'Afet/Deprem Dalgalarını Göster'}
          className={`rounded-xl p-2 text-xs transition-all ${
            showRings
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-zinc-400 hover:bg-white/10 hover:text-white'
          }`}
          aria-label="Dalga katmanını aç/kapat"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <circle cx="12" cy="12" r="10" />
            <circle cx="12" cy="12" r="6" />
          </svg>
        </button>

        {/* Güneş Terminatörü (Day/Night Terminator Line) */}
        <button
          onClick={onToggleTerminator}
          title={showTerminator ? 'Güneş Terminatörünü Gizle (T)' : 'Güneş Terminatörünü Göster (T)'}
          className={`rounded-xl p-2 text-xs transition-all ${
            showTerminator
              ? 'bg-yellow-500 text-zinc-950 shadow-md font-bold'
              : 'text-zinc-400 hover:bg-white/10 hover:text-white'
          }`}
          aria-label="Güneş terminatörünü aç/kapat"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <circle cx="12" cy="12" r="5" />
            <line x1="12" y1="1" x2="12" y2="3" />
            <line x1="12" y1="21" x2="12" y2="23" />
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
            <line x1="1" y1="12" x2="3" y2="12" />
            <line x1="21" y1="12" x2="23" y2="12" />
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
          </svg>
        </button>

        {/* Gece Şehir Işıkları Harita Dokusu */}
        <button
          onClick={onToggleNightLights}
          title={showNightLights ? 'Gündüz/Varsayılan Harita Modu (N)' : 'Gece Şehir Işıkları Modu (N)'}
          className={`rounded-xl p-2 text-xs transition-all ${
            showNightLights
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-zinc-400 hover:bg-white/10 hover:text-white'
          }`}
          aria-label="Gece harita modunu aç/kapat"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        </button>

        {/* Canlı ISS Uydu Yörünge Katmanı */}
        <button
          onClick={onToggleSatellite}
          title={showSatellite ? 'Canlı Uydu Yörüngesini Gizle (S)' : 'Canlı Uydu Yörüngesini Göster (S)'}
          className={`rounded-xl p-2 text-xs transition-all ${
            showSatellite
              ? 'bg-emerald-600 text-white shadow-md font-bold'
              : 'text-zinc-400 hover:bg-white/10 hover:text-white'
          }`}
          aria-label="Uydu yörüngesini aç/kapat"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
        </button>

        {/* NOAA Uzay Havası & İyonosfer Katmanı */}
        {onToggleSpaceWeather && (
          <button
            onClick={onToggleSpaceWeather}
            title={showSpaceWeather ? 'Uzay Havasını Gizle (K)' : 'NOAA Canlı İyonosfer & Uzay Havası (K)'}
            className={`rounded-xl p-2 text-xs transition-all ${
              showSpaceWeather
                ? 'bg-amber-600 text-white shadow-md font-bold'
                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
            }`}
            aria-label="Uzay havasını aç/kapat"
          >
            <IconSun className="h-4 w-4" />
          </button>
        )}

        {/* NASA FIRMS Canlı Termal & Yangın Uydu Katmanı */}
        {onToggleThermal && (
          <button
            onClick={onToggleThermal}
            title={showThermal ? 'Termal Anomalileri Gizle (Y)' : 'NASA FIRMS Termal Uydu Katmanını Aç (Y)'}
            className={`rounded-xl p-2 text-xs transition-all ${
              showThermal
                ? 'bg-orange-600 text-white shadow-md font-bold'
                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
            }`}
            aria-label="Termal yangın katmanını aç/kapat"
          >
            <IconFire className="h-4 w-4" />
          </button>
        )}

        {/* Canlı Siber Tehdit & C2 Botnet Monitörü */}
        {onToggleCyberPanel && (
          <button
            onClick={onToggleCyberPanel}
            title={showCyberPanel ? 'Siber Tehdit Panelini Gizle (C)' : 'Canlı C2 Botnet Monitörü — Feodo Tracker (C)'}
            className={`rounded-xl p-2 text-xs transition-all ${
              showCyberPanel
                ? 'bg-red-700 text-white shadow-md font-bold'
                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
            }`}
            aria-label="Siber tehdit panelini aç/kapat"
          >
            <IconShield className="h-4 w-4" />
          </button>
        )}

        {/* Canlı ADS-B Uçuş Radarı (OpenSky Network) */}
        {onToggleFlights && (
          <button
            onClick={onToggleFlights}
            title={showFlights ? 'Uçuş Radarını Gizle (A)' : 'Canlı ADS-B Uçuş Radarı — OpenSky (A)'}
            className={`rounded-xl p-2 text-xs transition-all ${
              showFlights
                ? 'bg-sky-600 text-white shadow-md font-bold'
                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
            }`}
            aria-label="Uçuş radarını aç/kapat"
          >
            <IconPlane className="h-4 w-4" />
          </button>
        )}

        {/* Kritik Altyapı & Nükleer Tesisler Katmanı */}
        {onToggleInfrastructure && (
          <button
            onClick={onToggleInfrastructure}
            title={showInfrastructure ? 'Kritik Altyapıyı Gizle (I)' : 'Kritik Nükleer/Kablo Altyapısını Göster (I)'}
            className={`rounded-xl p-2 text-xs transition-all ${
              showInfrastructure
                ? 'bg-purple-600 text-white shadow-md font-bold'
                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
            }`}
            aria-label="Kritik altyapıyı aç/kapat"
          >
            <IconGlobe className="h-4 w-4" />
          </button>
        )}

        {/* Aktif Cephe & Çatışma Koridorları (Liveuamap Standardı) */}
        {onToggleFrontlines && (
          <button
            onClick={onToggleFrontlines}
            title={showFrontlines ? 'Aktif Cephe Hatlarını Gizle (F)' : 'Liveuamap Aktif Cephe & Tampon Hatlarını Göster (F)'}
            className={`rounded-xl p-2 text-xs transition-all ${
              showFrontlines
                ? 'bg-red-600 text-white shadow-md font-bold'
                : 'text-zinc-400 hover:bg-white/10 hover:text-white'
            }`}
            aria-label="Aktif cephe hatlarını aç/kapat"
          >
            <IconConflict className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* GRUPLAR ARASI AYRIM ÇİZGİSİ */}
      <div className="my-1 h-[1px] w-6 bg-white/15" aria-hidden="true" />

      {/* 2. GRUP: SİSTEM VE İSTİHBARAT ARAÇLARI */}
      <div className="flex flex-col items-center gap-1">
        {/* Kriz Brifingi (SITREP) */}
        <button
          onClick={onOpenSitrep}
          title="Günlük Kriz Raporunu (SITREP) Görüntüle"
          className="rounded-xl bg-blue-600/20 p-2 text-xs font-semibold text-blue-400 border border-blue-500/30 transition-all hover:bg-blue-600/30 hover:text-white"
          aria-label="Kriz raporunu aç"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </button>

        {/* Stratejik Boğazlar ve Deniz Geçitleri */}
        {onOpenChokepoints && (
          <button
            onClick={onOpenChokepoints}
            title="Stratejik Deniz Boğazları & Enerji Hatları Monitörü (M)"
            className="rounded-xl bg-cyan-600/20 p-2 text-xs font-semibold text-cyan-400 border border-cyan-500/30 transition-all hover:bg-cyan-600/30 hover:text-white"
            aria-label="Stratejik deniz boğazlarını aç"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <circle cx="12" cy="5" r="3" />
              <line x1="12" y1="22" x2="12" y2="8" />
              <path d="M5 12H2a10 10 0 0 0 20 0h-3" />
            </svg>
          </button>
        )}

        {/* Kritik Tesisler ve Altyapı Paneli */}
        {onOpenInfrastructure && (
          <button
            onClick={onOpenInfrastructure}
            title="Kritik Tesisler ve Nükleer Santraller Listesi"
            className="rounded-xl bg-purple-600/20 p-2 text-xs font-semibold text-purple-400 border border-purple-500/30 transition-all hover:bg-purple-600/30 hover:text-white"
            aria-label="Kritik tesisler panelini aç"
          >
            <IconGlobe className="h-4 w-4" />
          </button>
        )}

        {/* Taktiksel Ses (Mute / Unmute) */}
        <button
          onClick={onToggleAudio}
          title={isMuted ? 'Taktiksel Sesleri Aç' : 'Sesi Kapat'}
          className={`rounded-xl p-2 text-xs transition-all ${
            !isMuted
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-zinc-500 hover:bg-white/10 hover:text-white'
          }`}
          aria-label="Taktiksel sesleri aç/kapat"
        >
          {!isMuted ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          )}
        </button>

        {/* Taktiksel Sesli Anons (Yerel Web Speech TTS) */}
        {onToggleVoice && (
          <button
            onClick={onToggleVoice}
            title={voiceEnabled ? 'Sesli Telsiz Anonsunu Kapat' : 'Sesli Telsiz Anonsunu Aç (Yerel TTS)'}
            className={`rounded-xl p-2 text-xs transition-all ${
              voiceEnabled
                ? 'bg-amber-600 text-white shadow-md font-bold'
                : 'text-zinc-500 hover:bg-white/10 hover:text-white'
            }`}
            aria-label="Sesli anonsu aç/kapat"
          >
            <IconVolume className="h-4 w-4" />
          </button>
        )}

        {/* Tek Bilgisayar Donanım Koruma: Eco Modu */}
        {onToggleEcoMode && (
          <button
            onClick={onToggleEcoMode}
            title={ecoMode ? 'Eco Modu Aktif (Donanım Tasarrufu Devrede)' : 'Eco Modunu Aç (GPU/Pil Tasarrufu)'}
            className={`rounded-xl p-2 text-xs transition-all ${
              ecoMode
                ? 'bg-emerald-600 text-white shadow-md font-bold'
                : 'text-zinc-500 hover:bg-white/10 hover:text-white'
            }`}
            aria-label="Eco donanım tasarruf modunu aç/kapat"
          >
            <IconRadar className="h-4 w-4" />
          </button>
        )}

        {/* Otomatik Dönüş */}
        <button
          onClick={onToggleAutoRotate}
          title={autoRotate ? 'Dönüşü Durdur (Space)' : 'Otomatik Döndür (Space)'}
          className={`rounded-xl p-2 text-xs transition-all ${
            autoRotate
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-zinc-400 hover:bg-white/10 hover:text-white'
          }`}
          aria-label="Otomatik dönüşü aç/kapat"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
          </svg>
        </button>

        {/* Sıfırla */}
        <button
          onClick={onResetView}
          title="Kamerayı Varsayılana Getir"
          className="rounded-xl p-2 text-xs text-zinc-400 transition-all hover:bg-white/10 hover:text-white"
          aria-label="Kamerayı sıfırla"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
          </svg>
        </button>

        {/* Yenile */}
        <button
          onClick={onRefresh}
          disabled={isValidating}
          title="Canlı Verileri Yenile"
          className={`rounded-xl p-2 text-xs text-zinc-400 transition-all hover:bg-white/10 hover:text-white ${
            isValidating ? 'animate-spin text-blue-400' : ''
          }`}
          aria-label="Verileri yenile"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5" />
          </svg>
        </button>
      </div>
    </div>
  )
}
