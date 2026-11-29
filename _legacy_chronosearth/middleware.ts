import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// ── In-Memory Rate Limiter (Edge Runtime uyumlu) ─────────────────────────────
// IP başına /api/ rotalarına maksimum istek sayısı
const RATE_LIMIT_WINDOW_MS = 60_000 // 1 dakika
const RATE_LIMIT_MAX_REQUESTS = 60   // dakikada 60 istek (1/sn)

const rateLimitStore = new Map<string, { count: number; resetAt: number }>()

function getRateLimitKey(req: NextRequest): string {
  // Gerçek IP'yi al (proxy arkasında X-Forwarded-For)
  const forwarded = req.headers.get('x-forwarded-for')
  const ip = forwarded ? forwarded.split(',')[0].trim() : '127.0.0.1'
  return `rl:${ip}`
}

function checkRateLimit(req: NextRequest): { allowed: boolean; remaining: number } {
  const key = getRateLimitKey(req)
  const now = Date.now()
  const entry = rateLimitStore.get(key)

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return { allowed: true, remaining: RATE_LIMIT_MAX_REQUESTS - 1 }
  }

  entry.count++
  const remaining = Math.max(0, RATE_LIMIT_MAX_REQUESTS - entry.count)
  return { allowed: entry.count <= RATE_LIMIT_MAX_REQUESTS, remaining }
}

// ── CSP Politikası ────────────────────────────────────────────────────────────
// Yalnızca bilinen kaynaklara izin ver; inline script yok; eval yok
const CSP_POLICY = [
  "default-src 'self'",
  // Three.js, Globe.gl ve Next.js RSC hydration için unsafe-inline, unsafe-eval ve blob: gerekli
  "script-src 'self' 'unsafe-eval' 'unsafe-inline' blob:",
  // Three.js canvas ve WebGL shadern için style-src unsafe-inline gerekli
  "style-src 'self' 'unsafe-inline'",
  // Globe texture ve NASA/GDELT görselleri
  "img-src 'self' data: blob: https://unpkg.com https://*.nasa.gov https://*.tile.openstreetmap.org",
  // API istekleri: yalnızca ücretsiz kamu kaynakları
  [
    "connect-src 'self'",
    'https://api.gdeltproject.org',
    'https://earthquake.usgs.gov',
    'https://eonet.gsfc.nasa.gov',
    'https://feodotracker.abuse.ch',
    'https://services.swpc.noaa.gov',
    'https://api.wheretheiss.at',
    'https://feeds.bbci.co.uk',
    'https://www.aljazeera.com',
    'https://feeds.apnews.com',
    'https://firms.modaps.eosdis.nasa.gov',
    'https://cve.circl.lu',
    'https://opensky-network.org',
    'https://unpkg.com',
  ].join(' '),
  "font-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // Three.js için worker gerekli
  "worker-src 'self' blob:",
].join('; ')

// ── Middleware ────────────────────────────────────────────────────────────────

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const isApiRoute = pathname.startsWith('/api/')

  // Rate limiting sadece API rotalarına uygula
  if (isApiRoute) {
    const { allowed, remaining } = checkRateLimit(req)

    if (!allowed) {
      return new NextResponse(
        JSON.stringify({ error: 'Too Many Requests', message: 'Rate limit exceeded. Try again in 60 seconds.' }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '60',
            'X-RateLimit-Limit': String(RATE_LIMIT_MAX_REQUESTS),
            'X-RateLimit-Remaining': '0',
          },
        }
      )
    }

    const response = NextResponse.next()
    response.headers.set('X-RateLimit-Limit', String(RATE_LIMIT_MAX_REQUESTS))
    response.headers.set('X-RateLimit-Remaining', String(remaining))
    return response
  }

  // Tüm sayfa rotalarına güvenlik header'ları ekle
  const response = NextResponse.next()
  response.headers.set('Content-Security-Policy', CSP_POLICY)

  return response
}

export const config = {
  matcher: [
    // API rotaları ve sayfalar (Next.js dahili rotaları hariç)
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
