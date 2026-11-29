import { NextResponse } from 'next/server'
import { fetchUsgsEarthquakes } from '@/lib/api/usgs'
import { getCachedOrFetch } from '@/lib/api/cache'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const data = await getCachedOrFetch(
      'usgs-earthquakes',
      120, // 2 dakika TTL
      () => fetchUsgsEarthquakes(),
      { events: [], rings: [] }
    )

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
      },
    })
  } catch (error) {
    console.error('API /api/earthquakes error:', error)
    return NextResponse.json(
      { error: 'USGS deprem verisi alınamadı', events: [], rings: [] },
      { status: 500 }
    )
  }
}
