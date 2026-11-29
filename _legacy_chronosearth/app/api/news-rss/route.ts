import { NextResponse } from 'next/server'
import { fetchNewsRssReport } from '@/lib/api/newsRss'

export const runtime = 'nodejs'
export const revalidate = 600 // 10 dakika

export async function GET() {
  try {
    const report = await fetchNewsRssReport()
    return NextResponse.json(report)
  } catch (error) {
    console.error('[API /news-rss] Error:', error)
    return NextResponse.json({ events: [], sourceCount: 0, fetchedAt: new Date().toISOString() }, { status: 200 })
  }
}
