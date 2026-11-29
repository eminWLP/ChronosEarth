import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'ChronosEarth — Gerçek Zamanlı 3D Dünya Olayları Platformu',
  description:
    'Çatışmalar, diplomasi, siber saldırılar ve doğal afetleri anlık olarak 3D küre üzerinde görselleştiren OSINT platformu.',
  keywords: ['dünya olayları', 'harita', '3D küre', 'çatışma', 'deprem', 'canlı', 'OSINT', 'jeopolitik'],
  robots: 'index, follow',
  openGraph: {
    title: 'ChronosEarth — 3D Küresel Durum Odası',
    description: 'Gerçek zamanlı jeopolitik ve afet takip platformu.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#030712',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="tr" className="dark">
      <body>{children}</body>
    </html>
  )
}
