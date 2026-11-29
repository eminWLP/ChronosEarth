import { NextResponse } from 'next/server'
import { fetchCyberThreatReport } from '@/lib/api/cyber'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const report = await fetchCyberThreatReport()
    return NextResponse.json(
      { success: true, data: report },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    )
  } catch (error) {
    console.error('[/api/cyber-threats] Hata:', error)
    return NextResponse.json(
      { success: false, error: 'Siber tehdit verisi alınamadı' },
      { status: 500 }
    )
  }
}
