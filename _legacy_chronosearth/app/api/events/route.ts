import { NextResponse } from 'next/server'
import { fetchGdeltEvents } from '@/lib/api/gdelt'
import { getCachedOrFetch } from '@/lib/api/cache'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const data = await getCachedOrFetch(
      'gdelt-events',
      180, // 3 dakika TTL
      () => fetchGdeltEvents(),
      { events: [], arcs: [] }
    )

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=180, stale-while-revalidate=360',
      },
    })
  } catch (error) {
    console.error('API /api/events error:', error)
    return NextResponse.json(
      { error: 'GDELT olay akışı alınamadı', events: [], arcs: [] },
      { status: 500 }
    )
  }
}
