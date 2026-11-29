import { NextResponse } from 'next/server'
import { fetchGdeltEvents } from '@/lib/api/gdelt'
import { fetchUsgsEarthquakes } from '@/lib/api/usgs'
import { fetchNasaDisasters } from '@/lib/api/eonet'
import { fetchCyberThreatReport, generateCyberThreatArcs } from '@/lib/api/cyber'
import { getCachedOrFetch } from '@/lib/api/cache'
import type { UnifiedFeedResponse, WorldEvent, GlobeArc, GlobeRing } from '@/types/event'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const data = await getCachedOrFetch<UnifiedFeedResponse>(
      'unified-feed-v1',
      60, // 1 dakika TTL
      async () => {
        const [gdeltRes, usgsRes, nasaRes, cyberRes] = await Promise.allSettled([
          fetchGdeltEvents(),
          fetchUsgsEarthquakes(),
          fetchNasaDisasters(),
          fetchCyberThreatReport(),
        ])

        const events: WorldEvent[] = []
        const arcs: GlobeArc[] = []
        const rings: GlobeRing[] = []

        let gdeltSuccess = false
        let usgsSuccess = false
        let eonetSuccess = false
        let cyberSuccess = false

        if (gdeltRes.status === 'fulfilled') {
          events.push(...gdeltRes.value.events)
          arcs.push(...gdeltRes.value.arcs)
          gdeltSuccess = true
        }

        // Canlı Abuse.ch Feodo Tracker C2 botnet olayları ve tehdit yayları (%100 Gerçek Veri)
        if (cyberRes.status === 'fulfilled' && cyberRes.value.events.length > 0) {
          events.push(...cyberRes.value.events)
          arcs.push(...cyberRes.value.arcs)
          if (cyberRes.value.rings && cyberRes.value.rings.length > 0) {
            rings.push(...cyberRes.value.rings)
          }
          cyberSuccess = true
        } else {
          // Siber servis geçici olarak kapalıysa temel güvenlik yaylarını sun
          arcs.push(...generateCyberThreatArcs())
        }

        if (usgsRes.status === 'fulfilled') {
          events.push(...usgsRes.value.events)
          rings.push(...usgsRes.value.rings)
          usgsSuccess = true
        }

        if (nasaRes.status === 'fulfilled') {
          events.push(...nasaRes.value.events)
          rings.push(...nasaRes.value.rings)
          eonetSuccess = true
        }

        // Kronolojik sıralama (en yeni en üstte)
        events.sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        )

        const counts = {
          total: events.length,
          conflict: events.filter((e) => e.category === 'conflict').length,
          diplomacy: events.filter((e) => e.category === 'diplomacy').length,
          cyber: events.filter((e) => e.category === 'cyber').length,
          disaster: events.filter((e) => e.category === 'disaster').length,
        }

        return {
          events,
          arcs,
          rings,
          counts,
          sources: {
            gdelt: gdeltSuccess,
            usgs: usgsSuccess,
            eonet: eonetSuccess,
            cyber: cyberSuccess,
          },
          generatedAt: new Date().toISOString(),
        }
      }
    )

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=180',
      },
    })
  } catch (error) {
    console.error('API /api/feed fatal error:', error)
    return NextResponse.json(
      {
        events: [],
        arcs: [],
        rings: [],
        counts: { total: 0, conflict: 0, diplomacy: 0, cyber: 0, disaster: 0 },
        sources: { gdelt: false, usgs: false, eonet: false },
        generatedAt: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}
