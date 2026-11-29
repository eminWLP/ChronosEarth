/**
 * ChronosEarth — Çok Dilli Metin Temizleme ve Çeviri Motoru
 * USGS, NASA EONET ve GDELT ham verilerini akıllıca Türkçeleştirir.
 */

const COUNTRY_TRANSLATIONS: Record<string, string> = {
  'United States': 'ABD',
  USA: 'ABD',
  Russia: 'Rusya',
  Ukraine: 'Ukrayna',
  China: 'Çin',
  Taiwan: 'Tayvan',
  Israel: 'İsrail',
  Palestine: 'Filistin',
  Iran: 'İran',
  Turkey: 'Türkiye',
  Syria: 'Suriye',
  Lebanon: 'Lübnan',
  Yemen: 'Yemen',
  'North Korea': 'Kuzey Kore',
  'South Korea': 'Güney Kore',
  Japan: 'Japonya',
  Germany: 'Almanya',
  'United Kingdom': 'İngiltere',
  UK: 'İngiltere',
  France: 'Fransa',
  Belgium: 'Belçika',
  Sudan: 'Sudan',
  Myanmar: 'Myanmar',
  Poland: 'Polonya',
  India: 'Hindistan',
  Pakistan: 'Pakistan',
  Greece: 'Yunanistan',
  Italy: 'İtalya',
  Spain: 'İspanya',
  Mexico: 'Meksika',
  Brazil: 'Brezilya',
  Indonesia: 'Endonezya',
  Philippines: 'Filipinler',
  Australia: 'Avustralya',
  Canada: 'Kanada',
}

const DISASTER_TERMS: Record<string, string> = {
  wildfire: 'Orman Yangını',
  wildfires: 'Orman Yangınları',
  volcano: 'Volkanik Patlama',
  volcanoes: 'Volkanik Aktivite',
  cyclone: 'Tropikal Siklon',
  storm: 'Şiddetli Fırtına',
  storms: 'Fırtınalar',
  flood: 'Sel Felaketi',
  floods: 'Taşkın ve Seller',
  earthquake: 'Deprem',
  ice: 'Deniz Buzu / Buzul Hareketi',
  drought: 'Kuraklık Krizi',
}

const DIRECTION_TERMS: Record<string, string> = {
  N: 'K',
  S: 'G',
  E: 'D',
  W: 'B',
  NE: 'KD',
  NW: 'KB',
  SE: 'GD',
  SW: 'GB',
  NNE: 'KKD',
  NNW: 'KKB',
  SSE: 'GGD',
  SSW: 'GGB',
  ENE: 'DKD',
  WNW: 'BKB',
  ESE: 'DGD',
  WSW: 'BGB',
}

/**
 * Ülke ismini Türkçeleştirir
 */
export function translateCountry(country: string): string {
  if (!country) return 'Küresel'
  const trimmed = country.trim()
  return COUNTRY_TRANSLATIONS[trimmed] || trimmed
}

/**
 * Afet ve kriz başlıklarını temizleyip Türkçeleştirir
 */
export function cleanAndTranslateTitle(title: string, category: string): string {
  if (!title) return 'Bilinmeyen Olay'

  let cleaned = title.trim()

  // Deprem başlığı formatlama (USGS: "M 4.2 - 15 km WSW of Volcano, Hawaii")
  if (category === 'disaster' && cleaned.startsWith('M ') && cleaned.includes(' - ')) {
    const parts = cleaned.split(' - ')
    const mag = parts[0] // "M 4.2"
    let location = parts.slice(1).join(' - ')

    // Yön kısaltmalarını Türkçeleştir (örn: "15 km WSW of Volcano" -> "Volcano (15 km BGB)")
    for (const [enDir, trDir] of Object.entries(DIRECTION_TERMS)) {
      const pattern = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*km\\s+${enDir}\\s+of\\s+`, 'i')
      if (pattern.test(location)) {
        location = location.replace(pattern, ` ($1 km ${trDir}) `).trim()
        break
      }
    }

    return `${mag} Deprem - ${location}`
  }

  // NASA EONET afet terimlerini çevir
  for (const [enTerm, trTerm] of Object.entries(DISASTER_TERMS)) {
    const regex = new RegExp(`\\b${enTerm}\\b`, 'gi')
    if (regex.test(cleaned)) {
      cleaned = cleaned.replace(regex, trTerm)
    }
  }

  return cleaned
}
