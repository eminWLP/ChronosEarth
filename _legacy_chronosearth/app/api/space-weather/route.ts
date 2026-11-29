import { NextResponse } from 'next/server'
import { fetchSpaceWeather } from '@/lib/api/spaceWeather'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const report = await fetchSpaceWeather()
    return NextResponse.json(
      { success: true, data: report },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
        },
      }
    )
  } catch (error) {
    console.error('[/api/space-weather] Hata:', error)
    return NextResponse.json(
      { success: false, error: 'Uzay havası verisi alınamadı' },
      { status: 500 }
    )
  }
}
