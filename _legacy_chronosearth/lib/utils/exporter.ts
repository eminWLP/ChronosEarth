import type { WorldEvent } from '@/types/event'

export interface AppSettings {
  version: number
  exportedAt: string
  ecoMode: boolean
  isMuted: boolean
  voiceEnabled: boolean
  showFrontlines: boolean
  showInfrastructure: boolean
  showTerminator: boolean
  showNightLights: boolean
  showSatellite: boolean
  showHeatmap: boolean
  defconMode: boolean
  minSeverity: number
  countryFocusCode?: string | null
  watchlist: Array<{ id: string; name: string; type: string; countryCode?: string }>
}

/**
 * Olay listesini RFC 7946 uyumlu GeoJSON FeatureCollection formatına dönüştürür.
 * QGIS, ArcGIS ve Kepler.gl uyumludur.
 */
export function exportEventsToGeoJSON(events: WorldEvent[]): string {
  const featureCollection = {
    type: 'FeatureCollection',
    metadata: {
      generated: new Date().toISOString(),
      generator: 'ChronosEarth OSINT Command Center',
      count: events.length,
    },
    features: events.map((e) => ({
      type: 'Feature',
      id: e.id,
      geometry: {
        type: 'Point',
        coordinates: [e.lng, e.lat], // GeoJSON standardı: [longitude, latitude]
      },
      properties: {
        id: e.id,
        title: e.title,
        description: e.description,
        category: e.category,
        severity: e.severity,
        country: e.country,
        source: e.source,
        timestamp: e.timestamp,
        sourceUrl: e.sourceUrl || null,
        magnitude: e.magnitude || null,
        depthKm: e.depthKm || null,
      },
    })),
  }

  return JSON.stringify(featureCollection, null, 2)
}

/**
 * OWASP Formula Injection (CSV Injection) Koruması:
 * Hücre başında =, +, -, @, \t, \r karakterleri varsa zararlı formül çalıştırmayı
 * önlemek için önüne tek tırnak (') ekler ve çift tırnakları kaçışlar.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '""'
  let str = String(value)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  return `"${str.replace(/"/g, '""')}"`
}

/**
 * Olay listesini CSV formatına dönüştürür (Excel / LibreOffice uyumlu).
 */
export function exportEventsToCSV(events: WorldEvent[]): string {
  const headers = [
    'id',
    'title',
    'category',
    'severity',
    'country',
    'lat',
    'lng',
    'timestamp',
    'source',
    'magnitude',
    'depthKm',
  ]

  const rows = events.map((e) => {
    return [
      sanitizeCsvCell(e.id),
      sanitizeCsvCell(e.title),
      sanitizeCsvCell(e.category),
      e.severity,
      sanitizeCsvCell(e.country),
      e.lat.toFixed(4),
      e.lng.toFixed(4),
      sanitizeCsvCell(e.timestamp),
      sanitizeCsvCell(e.source),
      e.magnitude !== undefined ? e.magnitude.toFixed(1) : '',
      e.depthKm !== undefined ? e.depthKm.toFixed(1) : '',
    ].join(',')
  })

  return [headers.join(','), ...rows].join('\n')
}

/**
 * Durum Raporunu (SITREP) kopyalanabilir ve okunabilir Markdown (.md) formatına dönüştürür.
 */
export function exportSITREPReport(
  events: WorldEvent[],
  context?: {
    focusTitle?: string
    threatScore?: number
    spaceWeatherKp?: number
    geomagneticStormLevel?: string
    activeCyberBotnetCount?: number
  }
): string {
  const now = new Date().toUTCString()
  const critical = events.filter((e) => e.severity === 3)
  const important = events.filter((e) => e.severity === 2)
  const routine = events.filter((e) => e.severity === 1)

  const lines: string[] = [
    `# CHRONOSEARTH OSINT İSTİHBARAT DURUM RAPORU (SITREP)`,
    `**Oluşturulma Zamanı (UTC):** ${now}`,
    `**Kapsam / Odak:** ${context?.focusTitle || 'Küresel Görünüm (Tüm Dünya)'}`,
    `**Küresel Tehdit Endeksi:** ${context?.threatScore ?? 'N/A'}/100`,
    `**Toplam Haritalanan Olay:** ${events.length}`,
    ``,
    `---`,
    `## 1. ÖNCELİKLİ KRİZ DAĞILIMI`,
    `- 🔴 **Kritik Tehditler (Seviye 3):** ${critical.length}`,
    `- 🟡 **Önemli Güvenlik Olayları (Seviye 2):** ${important.length}`,
    `- ⚪ **Rutin / İzleme Olayları (Seviye 1):** ${routine.length}`,
    ``,
    `---`,
    `## 2. KRİTİK VE ÖNCELİKLİ OLAYLAR LİSTESİ`,
  ]

  if (critical.length === 0 && important.length === 0) {
    lines.push(`*Bu kapsamda aktif kritik olay tespit edilmedi.*`)
  } else {
    const priorityList = [...critical, ...important].slice(0, 25)
    priorityList.forEach((e, idx) => {
      const sevLabel = e.severity === 3 ? '🔴 KRİTİK' : '🟡 ÖNEMLİ'
      lines.push(`### ${idx + 1}. [${sevLabel}] ${e.title}`)
      lines.push(`- **Bölge / Ülke:** ${e.country} (${e.lat.toFixed(4)}, ${e.lng.toFixed(4)})`)
      lines.push(`- **Kategori:** ${e.category.toUpperCase()} | **Kaynak:** ${e.source}`)
      lines.push(`- **Zaman:** ${e.timestamp}`)
      if (e.description) lines.push(`- **Özet:** ${e.description}`)
      if (e.sourceUrl) lines.push(`- **Kaynak Bağlantısı:** ${e.sourceUrl}`)
      lines.push(``)
    })
  }

  if (context?.spaceWeatherKp !== undefined || context?.activeCyberBotnetCount !== undefined) {
    lines.push(`---`)
    lines.push(`## 3. SİBER VE UZAY GÜVENLİK TELEMETRİSİ`)
    if (context.spaceWeatherKp !== undefined) {
      lines.push(`- ☀️ **Gezegensel Kp İndeksi:** ${context.spaceWeatherKp.toFixed(1)}/9 (${context.geomagneticStormLevel || 'G0 (Normal)'})`)
    }
    if (context.activeCyberBotnetCount !== undefined) {
      lines.push(`- 🛡️ **Aktif C2 Botnet Düğümleri (Feodo Tracker):** ${context.activeCyberBotnetCount} aktif komuta sunucusu tespit edildi`)
    }
    lines.push(``)
  }

  lines.push(`---`)
  lines.push(`*ChronosEarth — 3B Açık Kaynak İstihbarat & Durumsal Farkındalık Platformu*`)
  return lines.join('\n')
}

/**
 * Kullanıcı ayarlarını ve izleme listesini JSON formatında dışa aktarır.
 */
export function exportUserSettings(settings: AppSettings): string {
  return JSON.stringify(settings, null, 2)
}

/**
 * JSON ayar dosyasını doğrular ve yükler.
 */
export function validateAndImportUserSettings(jsonStr: string): AppSettings | null {
  try {
    const parsed = JSON.parse(jsonStr)
    if (typeof parsed !== 'object' || parsed === null) return null
    if (typeof parsed.version !== 'number') return null

    return {
      version: parsed.version,
      exportedAt: parsed.exportedAt || new Date().toISOString(),
      ecoMode: Boolean(parsed.ecoMode),
      isMuted: Boolean(parsed.isMuted),
      voiceEnabled: Boolean(parsed.voiceEnabled),
      showFrontlines: Boolean(parsed.showFrontlines),
      showInfrastructure: Boolean(parsed.showInfrastructure),
      showTerminator: Boolean(parsed.showTerminator),
      showNightLights: Boolean(parsed.showNightLights),
      showSatellite: Boolean(parsed.showSatellite),
      showHeatmap: Boolean(parsed.showHeatmap),
      defconMode: Boolean(parsed.defconMode),
      minSeverity: typeof parsed.minSeverity === 'number' ? parsed.minSeverity : 1,
      countryFocusCode: parsed.countryFocusCode || null,
      watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
    }
  } catch {
    return null
  }
}

/**
 * Tarayıcıda dosya indirme tetikler.
 */
export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  if (typeof window === 'undefined') return
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
