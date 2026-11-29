import { NextResponse } from 'next/server'
import { fetchFirmsThermalReport } from '@/lib/api/firms'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const report = await fetchFirmsThermalReport()
    return NextResponse.json(
      { success: true, data: report },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
        },
      }
    )
  } catch (error) {
    console.error('[/api/thermal-firms] Hata:', error)
    return NextResponse.json(
      { success: false, error: 'NASA FIRMS verisi alınamadı' },
      { status: 500 }
    )
  }
}
