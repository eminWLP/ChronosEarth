import { NextResponse } from 'next/server'
import { STRATEGIC_CHOKEPOINTS } from '@/lib/data/chokepoints'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    return NextResponse.json(
      {
        success: true,
        data: {
          chokepoints: STRATEGIC_CHOKEPOINTS,
          total: STRATEGIC_CHOKEPOINTS.length,
          generatedAt: new Date().toISOString(),
        },
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    )
  } catch (error) {
    console.error('[/api/chokepoints] Hata:', error)
    return NextResponse.json(
      { success: false, error: 'Boğaz verileri alınamadı' },
      { status: 500 }
    )
  }
}
