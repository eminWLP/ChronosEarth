import type { WorldEvent } from '@/types/event'
import { calculateGeoDistance } from '@/lib/utils/geoDistance'

export interface StrategicChokepoint {
  id: string
  name: string
  region: string
  lat: number
  lng: number
  significance: string
  oilTransitShare?: string
  dailyVessels?: string
  monitoringRadiusKm: number
}

export interface ChokepointStatus extends StrategicChokepoint {
  incidentCount: number
  criticalCount: number
  threatLevel: 'NORMAL' | 'DİKKAT' | 'YÜKSEK GERİLİM' | 'KRİTİK RİSK'
  color: string
  nearestEventDistanceKm?: number
}

export const STRATEGIC_CHOKEPOINTS: StrategicChokepoint[] = [
  {
    id: 'hormuz',
    name: 'Hürmüz Boğazı',
    region: 'Basra Körfezi / Umman Denizi',
    lat: 26.56,
    lng: 56.25,
    significance: 'Küresel petrol tüketiminin %21\'inin geçtiği birincil enerji boğazı.',
    oilTransitShare: '%21 Küresel Ham Petrol',
    dailyVessels: '~85 tanker/gün',
    monitoringRadiusKm: 450,
  },
  {
    id: 'babelmandeb',
    name: 'Babülmendep & Kızıldeniz',
    region: 'Kızıldeniz / Aden Körfezi',
    lat: 12.58,
    lng: 43.33,
    significance: 'Süveyş Kanalı güney kapısı; ticari gemilere drone ve seyir füzesi riski.',
    oilTransitShare: '%9 Küresel Deniz Ticareti',
    dailyVessels: '~60 gemi/gün',
    monitoringRadiusKm: 500,
  },
  {
    id: 'malacca',
    name: 'Malakka Boğazı',
    region: 'Güneydoğu Asya (Malezya/Endonezya)',
    lat: 2.5,
    lng: 101.5,
    significance: 'Doğu Asya ve Çin ekonomisinin ana ticaret ve hidrokarbon arteri.',
    oilTransitShare: '%25 Küresel Deniz Ticareti',
    dailyVessels: '~250 gemi/gün',
    monitoringRadiusKm: 400,
  },
  {
    id: 'suez',
    name: 'Süveyş Kanalı',
    region: 'Mısır / Akdeniz - Kızıldeniz',
    lat: 30.7,
    lng: 32.34,
    significance: 'Avrupa ve Asya arasındaki en kısa deniz ticaret rotası.',
    oilTransitShare: '%12 Küresel Ticaret',
    dailyVessels: '~55 gemi/gün',
    monitoringRadiusKm: 350,
  },
  {
    id: 'taiwan-strait',
    name: 'Tayvan Boğazı',
    region: 'Doğu Asya / Batı Pasifik',
    lat: 24.5,
    lng: 119.8,
    significance: 'Küresel yarı iletken tedarik zinciri ve donanma devriyeleri odak noktası.',
    oilTransitShare: '%48 Küresel Konteyner',
    dailyVessels: '~120 gemi/gün',
    monitoringRadiusKm: 400,
  },
  {
    id: 'turkish-straits',
    name: 'Türk Boğazları (İstanbul & Çanakkale)',
    region: 'Karadeniz / Marmara / Ege Denizi',
    lat: 41.12,
    lng: 29.05,
    significance: 'Karadeniz ülkelerinin açık denizlere tek çıkış kapısı (Montrö Sözleşmesi).',
    oilTransitShare: '%3 Küresel Petrol + Tahıl',
    dailyVessels: '~115 gemi/gün',
    monitoringRadiusKm: 350,
  },
  {
    id: 'panama',
    name: 'Panama Kanalı',
    region: 'Orta Amerika / Atlantik - Pasifik',
    lat: 9.08,
    lng: -79.68,
    significance: 'Atlantik ve Pasifik okyanusları arası kritik kargo geçişi.',
    oilTransitShare: '%5 Küresel Deniz Ticareti',
    dailyVessels: '~36 gemi/gün',
    monitoringRadiusKm: 300,
  },
  {
    id: 'gibraltar',
    name: 'Cebelitarık Boğazı',
    region: 'İber Yarımadası / Kuzey Afrika',
    lat: 35.96,
    lng: -5.6,
    significance: 'Akdeniz\'in Atlantik Okyanusu\'na tek doğal çıkış koridoru.',
    oilTransitShare: 'Stratejik Donanma Kapısı',
    dailyVessels: '~300 gemi/gün',
    monitoringRadiusKm: 350,
  },
]

/**
 * Canlı olayları jeodezik mesafe ile boğaz yarıçapında tarar ve anlık durum raporu üretir.
 */
export function analyzeChokepoints(events: WorldEvent[]): ChokepointStatus[] {
  return STRATEGIC_CHOKEPOINTS.map((cp) => {
    let incidentCount = 0
    let criticalCount = 0
    let nearestKm = Infinity

    for (const e of events) {
      const dist = calculateGeoDistance(cp.lat, cp.lng, e.lat, e.lng).km
      if (dist < nearestKm) {
        nearestKm = dist
      }
      if (dist <= cp.monitoringRadiusKm) {
        incidentCount++
        if (e.severity === 3) criticalCount++
      }
    }

    let threatLevel: ChokepointStatus['threatLevel'] = 'NORMAL'
    let color = '#10b981'

    if (criticalCount >= 2 || incidentCount >= 5) {
      threatLevel = 'KRİTİK RİSK'
      color = '#ef4444'
    } else if (criticalCount === 1 || incidentCount >= 3) {
      threatLevel = 'YÜKSEK GERİLİM'
      color = '#f97316'
    } else if (incidentCount >= 1) {
      threatLevel = 'DİKKAT'
      color = '#eab308'
    }

    return {
      ...cp,
      incidentCount,
      criticalCount,
      threatLevel,
      color,
      nearestEventDistanceKm: nearestKm === Infinity ? undefined : nearestKm,
    }
  })
}
