import { NextResponse } from 'next/server'
import { fetchISSPosition } from '@/lib/api/satellite'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const issData = await fetchISSPosition()
    return NextResponse.json(
      { success: true, data: issData },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=5, stale-while-revalidate=10',
        },
      }
    )
  } catch (error) {
    console.error('[/api/satellite] Hata:', error)
    return NextResponse.json(
      { success: false, error: 'Uydu verisi alınamadı' },
      { status: 500 }
    )
  }
}
