import { NextResponse } from 'next/server'
import { fetchFlightRadarReport, type StrategicTheater } from '@/lib/api/opensky'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const rawTheater = searchParams.get('theater') ?? 'middle_east'
  const theater: StrategicTheater = ['middle_east', 'eastern_europe', 'taiwan_strait'].includes(rawTheater)
    ? (rawTheater as StrategicTheater)
    : 'middle_east'

  try {
    const report = await fetchFlightRadarReport(theater)
    return NextResponse.json(
      { success: true, data: report },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        },
      }
    )
  } catch (error) {
    console.error('[/api/flight-radar] Hata:', error)
    return NextResponse.json(
      { success: false, error: 'Uçuş telemetrisi alınamadı' },
      { status: 500 }
    )
  }
}
