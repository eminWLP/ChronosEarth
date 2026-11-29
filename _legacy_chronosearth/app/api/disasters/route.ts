import { NextResponse } from 'next/server'
import { fetchNasaDisasters } from '@/lib/api/eonet'
import { getCachedOrFetch } from '@/lib/api/cache'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const data = await getCachedOrFetch(
      'nasa-disasters',
      300, // 5 dakika TTL
      () => fetchNasaDisasters(),
      { events: [], rings: [] }
    )

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    })
  } catch (error) {
    console.error('API /api/disasters error:', error)
    return NextResponse.json(
      { error: 'NASA afet verisi alınamadı', events: [], rings: [] },
      { status: 500 }
    )
  }
}
