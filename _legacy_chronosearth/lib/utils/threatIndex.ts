import type { WorldEvent } from '@/types/event'

export interface ThreatIndexBreakdown {
  score: number // 0 - 100
  level: 'DÜŞÜK' | 'ORTA' | 'YÜKSEK' | 'CİDDİ' | 'KRİTİK'
  color: string
  borderColor: string
  bgGradient: string
  conflictWeight: number
  cyberWeight: number
  disasterWeight: number
  criticalEventsCount: number
  summary: string
}

/**
 * Küresel olayların şiddet, kategori ve yoğunluğuna göre dinamik Tehdit Endeksi (0-100) hesaplar.
 * Palantir Gotham & OSINT komuta merkezleri risk analitiği standartlarına göre modellenmiştir.
 */
export function calculateThreatIndex(events: WorldEvent[]): ThreatIndexBreakdown {
  if (!events || events.length === 0) {
    return {
      score: 10,
      level: 'DÜŞÜK',
      color: '#10b981',
      borderColor: 'border-emerald-500/30',
      bgGradient: 'from-emerald-500/10 to-transparent',
      conflictWeight: 0,
      cyberWeight: 0,
      disasterWeight: 0,
      criticalEventsCount: 0,
      summary: 'Küresel istihbarat akışında olağan dışı risk tespit edilmedi.',
    }
  }

  let conflictScore = 0
  let cyberScore = 0
  let disasterScore = 0
  let criticalCount = 0

  for (const e of events) {
    const severityFactor = e.severity === 3 ? 3.5 : e.severity === 2 ? 1.8 : 0.8
    if (e.severity === 3) criticalCount++

    if (e.category === 'conflict') {
      conflictScore += 4.5 * severityFactor
    } else if (e.category === 'cyber') {
      cyberScore += 3.2 * severityFactor
    } else if (e.category === 'disaster') {
      const quakeBonus = e.magnitude ? Math.max(0, (e.magnitude - 4.5) * 2.5) : 1
      disasterScore += 2.0 * severityFactor + quakeBonus
    }
  }

  // Normalize toplam skor (0 - 100 arası kısıtla)
  const rawTotal = (conflictScore * 0.5) + (cyberScore * 0.3) + (disasterScore * 0.2)
  const baseScore = Math.min(100, Math.max(12, Math.round(rawTotal)))
  // Kritik olay çarpanı
  const adjustedScore = Math.min(100, Math.round(baseScore + Math.min(15, criticalCount * 2.5)))

  let level: ThreatIndexBreakdown['level'] = 'DÜŞÜK'
  let color = '#10b981'
  let borderColor = 'border-emerald-500/30'
  let bgGradient = 'from-emerald-500/10 to-transparent'
  let summary = 'Küresel tehdit seviyesi nominal ve kontrol altında.'

  if (adjustedScore >= 80) {
    level = 'KRİTİK'
    color = '#ef4444'
    borderColor = 'border-red-500/50'
    bgGradient = 'from-red-600/20 to-transparent'
    summary = 'Çoklu sıcak çatışma ve kritik tehdit vektörleri tespit edildi; DEFCON 1 alarmı tavsiye edilir.'
  } else if (adjustedScore >= 65) {
    level = 'CİDDİ'
    color = '#f97316'
    borderColor = 'border-orange-500/40'
    bgGradient = 'from-orange-500/15 to-transparent'
    summary = 'Yüksek jeopolitik sürtüşme ve aktif siber/sismik operasyonlar yoğunlaşmış durumda.'
  } else if (adjustedScore >= 45) {
    level = 'YÜKSEK'
    color = '#eab308'
    borderColor = 'border-yellow-500/40'
    bgGradient = 'from-yellow-500/10 to-transparent'
    summary = 'Bölgesel kriz merkezlerinde askeri ve hibrit istihbarat hareketliliği gözlemleniyor.'
  } else if (adjustedScore >= 25) {
    level = 'ORTA'
    color = '#38bdf8'
    borderColor = 'border-sky-500/30'
    bgGradient = 'from-sky-500/10 to-transparent'
    summary = 'Rutin bölgesel olaylar ve diplomatik temaslar takip ediliyor.'
  }

  return {
    score: adjustedScore,
    level,
    color,
    borderColor,
    bgGradient,
    conflictWeight: Math.round(conflictScore),
    cyberWeight: Math.round(cyberScore),
    disasterWeight: Math.round(disasterScore),
    criticalEventsCount: criticalCount,
    summary,
  }
}
