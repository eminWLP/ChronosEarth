import { memoryCache } from '@/lib/api/cache'
import type { WorldEvent } from '@/types/event'

export interface CveAdvisory {
  id: string
  cveId: string
  details: string
  published: string
  cvssScore?: string
  severityLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  affectedPackage?: string
  referenceUrl?: string
}

export interface CveFeedReport {
  advisories: CveAdvisory[]
  events: WorldEvent[]
  updatedAt: string
}

const CACHE_KEY = 'circl-cve-last-feed'
const CACHE_TTL_SECONDS = 900 // 15 dakika

export const FALLBACK_CVE_REPORT: CveFeedReport = {
  advisories: [
    {
      id: 'CVE-2025-1889',
      cveId: 'CVE-2025-1889',
      details: 'Picklescan güvenlik tarayıcısında model dosya uzantısı atlama zafiyeti.',
      published: new Date().toISOString(),
      cvssScore: '9.8',
      severityLevel: 'CRITICAL',
      affectedPackage: 'picklescan',
      referenceUrl: 'https://cve.circl.lu/cve/CVE-2025-1889',
    },
    {
      id: 'CVE-2024-8309',
      cveId: 'CVE-2024-8309',
      details: 'LangChain GraphCypherQAChain prompt injection ile SQL enjeksiyonu riski.',
      published: new Date().toISOString(),
      cvssScore: '8.5',
      severityLevel: 'HIGH',
      affectedPackage: 'langchain-community',
      referenceUrl: 'https://cve.circl.lu/cve/CVE-2024-8309',
    },
  ],
  events: [],
  updatedAt: new Date().toISOString(),
}

interface RawCirclCve {
  id: string
  aliases?: string[]
  details?: string
  published?: string
  affected?: Array<{
    package?: {
      name?: string
      ecosystem?: string
    }
  }>
  severity?: Array<{
    type?: string
    score?: string
  }>
  references?: Array<{
    url?: string
  }>
}

function parseCvssSeverity(rawScore?: string): 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' {
  if (!rawScore) return 'HIGH'
  if (rawScore.includes('C:H') && rawScore.includes('I:H') && rawScore.includes('A:H')) return 'CRITICAL'
  if (rawScore.includes('C:H') || rawScore.includes('I:H')) return 'HIGH'
  if (rawScore.includes('C:L') || rawScore.includes('I:L')) return 'MEDIUM'
  return 'LOW'
}

/**
 * CIRCL (Computer Incident Response Center Luxembourg) açık API'sinden
 * son yayımlanan kritik güvenlik zafiyetlerini (CVE) çeker.
 * %100 Açık, anahtarsız ve resmi CSIRT/CERT kamu istihbaratıdır.
 */
export async function fetchCirclCveFeed(): Promise<CveFeedReport> {
  return memoryCache.getOrFetch(
    CACHE_KEY,
    CACHE_TTL_SECONDS,
    async () => {
      const res = await fetch('https://cve.circl.lu/api/last', {
        headers: { 'User-Agent': 'ChronosEarth-OSINT-Monitor' },
      })

      if (!res.ok) {
        throw new Error(`CIRCL CVE HTTP error: ${res.status}`)
      }

      const raw = (await res.json()) as RawCirclCve[]
      if (!Array.isArray(raw) || raw.length === 0) {
        return FALLBACK_CVE_REPORT
      }

      const advisories: CveAdvisory[] = []
      const events: WorldEvent[] = []

      for (const item of raw.slice(0, 20)) {
        const cveAlias = item.aliases?.find((a) => a.startsWith('CVE-')) || item.id
        const scoreStr = item.severity?.[0]?.score || ''
        const sevLevel = parseCvssSeverity(scoreStr)
        const pkgName = item.affected?.[0]?.package?.name
        const refUrl = item.references?.[0]?.url || `https://cve.circl.lu/cve/${cveAlias}`

        const advisory: CveAdvisory = {
          id: item.id,
          cveId: cveAlias,
          details: item.details || 'Ayrıntılı açıklama bulunmuyor.',
          published: item.published || new Date().toISOString(),
          cvssScore: scoreStr ? scoreStr.split('/')[1] || scoreStr : undefined,
          severityLevel: sevLevel,
          affectedPackage: pkgName,
          referenceUrl: refUrl,
        }
        advisories.push(advisory)

        // Küresel siber olay olarak haritalandır (Lüksemburg CIRCL merkez üssü referanslı)
        events.push({
          id: `circl-cve-${cveAlias}`,
          title: `Güvenlik Zafiyeti: ${cveAlias} ${pkgName ? `(${pkgName})` : ''}`,
          description: advisory.details.slice(0, 240) + (advisory.details.length > 240 ? '…' : ''),
          category: 'cyber',
          severity: sevLevel === 'CRITICAL' ? 3 : sevLevel === 'HIGH' ? 2 : 1,
          lat: 49.8153, // Lüksemburg CIRCL koordinatı
          lng: 6.1296,
          country: 'CIRCL (AB Siber Güvenlik)',
          source: 'CYBER',
          timestamp: advisory.published,
          sourceUrl: refUrl,
        })
      }

      return {
        advisories,
        events,
        updatedAt: new Date().toISOString(),
      }
    },
    FALLBACK_CVE_REPORT
  )
}
