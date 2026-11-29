import type { GlobeArc, GlobeRing, EventCategory, WorldEvent } from '@/types/event'
import { PRESET_COUNTRIES } from '@/lib/data/countries'
import { memoryCache } from '@/lib/api/cache'

export interface CyberThreatVector {
  id: string
  originCountry: string
  originLat: number
  originLng: number
  targetCountry: string
  targetLat: number
  targetLng: number
  attackType: 'DDoS' | 'Ransomware' | 'APT_Espionage' | 'Zero_Day' | 'Critical_Infra' | 'Botnet_C2'
  severity: 1 | 2 | 3
  color: [string, string]
}

export interface FeodoTrackerEntry {
  ip_address: string
  port: number
  status: 'online' | 'offline'
  hostname: string | null
  as_number: number
  as_name: string
  country: string
  first_seen: string
  last_online: string
  malware: string
}

export interface CyberThreatReport {
  activeBotnetCount: number
  totalTrackedNodes: number
  topMalwareFamilies: Array<{ name: string; count: number }>
  nodes: FeodoTrackerEntry[]
  arcs: GlobeArc[]
  rings: GlobeRing[]
  events: WorldEvent[]
  updatedAt: string
}

export const LIVE_CYBER_HUBS = [
  { name: 'Washington D.C. (ABD)', lat: 38.8951, lng: -77.0364 },
  { name: 'Pekin (Çin)', lat: 39.9042, lng: 116.4074 },
  { name: 'Moskova (Rusya)', lat: 55.7558, lng: 37.6176 },
  { name: 'Frankfurt (Almanya)', lat: 50.1109, lng: 8.6821 },
  { name: 'Londra (İngiltere)', lat: 51.5074, lng: -0.1278 },
  { name: 'Tokyo (Japonya)', lat: 35.6762, lng: 139.6503 },
  { name: 'Seul (Güney Kore)', lat: 37.5665, lng: 126.978 },
  { name: 'Tel Aviv (İsrail)', lat: 32.0853, lng: 34.7818 },
  { name: 'Tahran (İran)', lat: 35.6892, lng: 51.389 },
  { name: 'Kiev (Ukrayna)', lat: 50.4501, lng: 30.5234 },
  { name: 'Ankara (Türkiye)', lat: 39.9334, lng: 32.8597 },
]

export const PRESET_CYBER_VECTORS: CyberThreatVector[] = [
  {
    id: 'cyber-v1',
    originCountry: 'Rusya',
    originLat: 55.7558,
    originLng: 37.6176,
    targetCountry: 'Ukrayna',
    targetLat: 50.4501,
    targetLng: 30.5234,
    attackType: 'Critical_Infra',
    severity: 3,
    color: ['#eab308', '#ef4444'],
  },
  {
    id: 'cyber-v2',
    originCountry: 'Çin',
    originLat: 39.9042,
    originLng: 116.4074,
    targetCountry: 'ABD',
    targetLat: 38.8951,
    targetLng: -77.0364,
    attackType: 'APT_Espionage',
    severity: 3,
    color: ['#eab308', '#f59e0b'],
  },
  {
    id: 'cyber-v3',
    originCountry: 'Kuzey Kore',
    originLat: 39.0392,
    originLng: 125.7625,
    targetCountry: 'Güney Kore',
    targetLat: 37.5665,
    targetLng: 126.978,
    attackType: 'Ransomware',
    severity: 2,
    color: ['#eab308', '#f97316'],
  },
  {
    id: 'cyber-v4',
    originCountry: 'İran',
    originLat: 35.6892,
    originLng: 51.389,
    targetCountry: 'İsrail',
    targetLat: 32.0853,
    targetLng: 34.7818,
    attackType: 'DDoS',
    severity: 2,
    color: ['#eab308', '#ef4444'],
  },
  {
    id: 'cyber-v5',
    originCountry: 'Bilinmeyen (Tor/Proxy)',
    originLat: 50.1109,
    originLng: 8.6821,
    targetCountry: 'İngiltere',
    targetLat: 51.5074,
    targetLng: -0.1278,
    attackType: 'Zero_Day',
    severity: 3,
    color: ['#fbbf24', '#eab308'],
  },
]

const COUNTRY_MAP = new Map(PRESET_COUNTRIES.map((c) => [c.code.toUpperCase(), c]))

const CACHE_KEY = 'abuse-ch-feodo-tracker'
const CACHE_TTL_SECONDS = 600 // 10 dakika

export const FALLBACK_CYBER_REPORT: CyberThreatReport = {
  activeBotnetCount: 5,
  totalTrackedNodes: 5,
  topMalwareFamilies: [
    { name: 'QakBot', count: 2 },
    { name: 'Emotet', count: 1 },
    { name: 'Dridex', count: 1 },
    { name: 'Pikabot', count: 1 },
  ],
  nodes: [
    {
      ip_address: '185.120.76.12',
      port: 443,
      status: 'online',
      hostname: 'c2.botnet-mesh.org',
      as_number: 48314,
      as_name: 'SECURITY-HOST-ASN',
      country: 'RU',
      first_seen: '2026-03-01 10:00:00',
      last_online: '2026-03-14',
      malware: 'QakBot',
    },
    {
      ip_address: '50.16.16.211',
      port: 443,
      status: 'online',
      hostname: 'ec2-c2-mirror.amazonaws.com',
      as_number: 14618,
      as_name: 'AMAZON-AES',
      country: 'US',
      first_seen: '2026-02-15 14:00:00',
      last_online: '2026-03-14',
      malware: 'Emotet',
    },
  ],
  arcs: [
    {
      id: 'cyber-v1',
      startLat: 55.7558,
      startLng: 37.6176,
      endLat: 50.4501,
      endLng: 30.5234,
      color: ['#eab308', '#ef4444'],
      label: '🚨 SİBER TEHDİT: Rusya ➔ Ukrayna [Critical_Infra]',
      category: 'cyber',
      stroke: 1.8,
      dashLength: 0.35,
      dashGap: 0.15,
      dashAnimateTime: 1800,
    },
  ],
  rings: [
    {
      id: 'ring-cyber-fallback-1',
      lat: 55.7558,
      lng: 37.6176,
      maxR: 8,
      propagationSpeed: 1.6,
      repeatPeriod: 2000,
      color: 'rgba(239, 68, 68, 0.9)',
    },
  ],
  events: [
    {
      id: 'cyber-fallback-1',
      title: '🚨 Aktif C2 Botnet Sunucusu: QakBot (185.120.76.12)',
      description: 'AS48314 üzerinden bankacılık ve fidye yazılımı komuta-kontrol trafiği tespit edildi.',
      category: 'cyber',
      severity: 3,
      lat: 55.7558,
      lng: 37.6176,
      country: 'Rusya',
      source: 'CYBER',
      timestamp: new Date().toISOString(),
      sourceUrl: 'https://feodotracker.abuse.ch/',
    },
  ],
  updatedAt: new Date().toISOString(),
}

/**
 * Siber saldırı vektörlerini animasyonlu GlobeArc formatına dönüştürür
 */
export function generateCyberThreatArcs(vectors: CyberThreatVector[] = PRESET_CYBER_VECTORS): GlobeArc[] {
  return vectors.map((vec) => ({
    id: vec.id,
    startLat: vec.originLat,
    startLng: vec.originLng,
    endLat: vec.targetLat,
    endLng: vec.targetLng,
    color: vec.color,
    label: `🚨 SİBER TEHDİT: ${vec.originCountry} ➔ ${vec.targetCountry} [${vec.attackType}]`,
    category: 'cyber' as EventCategory,
    stroke: vec.severity === 3 ? 1.8 : 1.2,
    dashLength: 0.35,
    dashGap: 0.15,
    dashAnimateTime: 1800,
  }))
}

/**
 * Bern Uygulamalı Bilimler Üniversitesi Abuse.ch Feodo Tracker API'sinden canlı botnet C2 telemetrisini çeker.
 * %100 Açık, anahtarsız ve ücretsiz kamu siber tehdit istihbaratıdır.
 */
export async function fetchCyberThreatReport(): Promise<CyberThreatReport> {
  return memoryCache.getOrFetch(
    CACHE_KEY,
    CACHE_TTL_SECONDS,
    async () => {
      const res = await fetch('https://feodotracker.abuse.ch/downloads/ipblocklist.json', {
        headers: { 'User-Agent': 'ChronosEarth-OSINT-Monitor' },
      })

      if (!res.ok) {
        throw new Error(`Feodo Tracker HTTP error: ${res.status}`)
      }

      const raw = (await res.json()) as FeodoTrackerEntry[]
      if (!Array.isArray(raw) || raw.length === 0) {
        return FALLBACK_CYBER_REPORT
      }

      const onlineNodes = raw.filter((n) => n.status === 'online')
      const targetNodes = onlineNodes.length > 0 ? onlineNodes : raw.slice(0, 30)

      // Malware aile istatistikleri
      const malwareCounts = new Map<string, number>()
      for (const node of raw) {
        const m = node.malware || 'Bilinmeyen'
        malwareCounts.set(m, (malwareCounts.get(m) || 0) + 1)
      }
      const topMalwareFamilies = Array.from(malwareCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6)

      // Canlı C2 düğümlerini WorldEvent formatına dönüştür
      const cyberEvents: WorldEvent[] = []
      const cyberArcs: GlobeArc[] = []
      const cyberRings: GlobeRing[] = []

      // Aşırı küre yığılmasını önlemek için en güncel 20 C2 düğümünü haritalandır
      const selectedNodes = targetNodes.slice(0, 20)

      selectedNodes.forEach((node, idx) => {
        const country = COUNTRY_MAP.get(node.country?.toUpperCase())
        const lat = country?.lat ?? 35 + (idx % 10) * 2
        const lng = country?.lng ?? -20 + (idx % 15) * 5
        const countryName = country?.name ?? node.country ?? 'Bilinmeyen Ülke'

        cyberEvents.push({
          id: `feodo-${node.ip_address.replace(/\./g, '-')}`,
          title: `🚨 Aktif C2 Botnet: ${node.malware} (${node.ip_address})`,
          description: `${node.as_name || 'Bilinmeyen ASN'} (Port: ${node.port}). İlk tespit: ${node.first_seen}.`,
          category: 'cyber',
          severity: node.status === 'online' ? 3 : 2,
          lat,
          lng,
          country: countryName,
          source: 'CYBER',
          timestamp: node.last_online ? new Date(node.last_online).toISOString() : new Date().toISOString(),
          sourceUrl: `https://feodotracker.abuse.ch/browse/host/${node.ip_address}/`,
        })

        // Online C2 düğümleri için kürede canlı radar dalgası (Pulsing Ring) oluştur
        if (node.status === 'online') {
          cyberRings.push({
            id: `ring-cyber-${node.ip_address.replace(/\./g, '-')}`,
            lat,
            lng,
            maxR: 8,
            propagationSpeed: 1.6,
            repeatPeriod: 2000,
            color: node.malware === 'QakBot' ? 'rgba(239, 68, 68, 0.9)' : 'rgba(234, 179, 8, 0.85)',
          })
        }

        // Hedef merkeze doğru tehdit yayı çiz
        const targetHub = LIVE_CYBER_HUBS[idx % LIVE_CYBER_HUBS.length]
        cyberArcs.push({
          id: `cyber-arc-${idx}-${node.ip_address}`,
          startLat: lat,
          startLng: lng,
          endLat: targetHub.lat,
          endLng: targetHub.lng,
          color: node.malware === 'QakBot' ? ['#ef4444', '#f97316'] : ['#eab308', '#dc2626'],
          label: `🚨 C2 TRAFİĞİ: ${countryName} (${node.malware}) ➔ ${targetHub.name}`,
          category: 'cyber',
          stroke: node.status === 'online' ? 1.6 : 1.1,
          dashLength: 0.35,
          dashGap: 0.15,
          dashAnimateTime: 2000,
        })
      })

      return {
        activeBotnetCount: onlineNodes.length,
        totalTrackedNodes: raw.length,
        topMalwareFamilies,
        nodes: selectedNodes,
        arcs: cyberArcs.length > 0 ? cyberArcs : generateCyberThreatArcs(),
        rings: cyberRings,
        events: cyberEvents,
        updatedAt: new Date().toISOString(),
      }
    },
    FALLBACK_CYBER_REPORT
  )
}
