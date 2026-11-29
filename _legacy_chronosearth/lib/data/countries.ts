/**
 * ChronosEarth — Küresel Ülke Koordinatları ve Odak Veri Seti
 * %100 Açık ve ücretsiz veri. Kamera odaklanma ve olay filtreleme için kullanılır.
 */

export interface CountryFocus {
  code: string
  name: string
  nameEn: string
  flag: string
  lat: number
  lng: number
  altitude: number // 3D Küre için optimum kamera yaklaşma mesafesi
  aliases: string[]
}

export const PRESET_COUNTRIES: CountryFocus[] = [
  {
    code: 'TR',
    name: 'Türkiye',
    nameEn: 'Turkey',
    flag: '🇹🇷',
    lat: 39.0,
    lng: 35.2,
    altitude: 1.15,
    aliases: ['turkey', 'turkiye', 'turkei', 'ankara', 'istanbul'],
  },
  {
    code: 'UA',
    name: 'Ukrayna',
    nameEn: 'Ukraine',
    flag: '🇺🇦',
    lat: 49.0,
    lng: 31.4,
    altitude: 1.15,
    aliases: ['ukraine', 'ukrayina', 'kyiv', 'kiev', 'donbas', 'kırım', 'crimea'],
  },
  {
    code: 'IL',
    name: 'İsrail',
    nameEn: 'Israel',
    flag: '🇮🇱',
    lat: 31.5,
    lng: 34.8,
    altitude: 1.05,
    aliases: ['israel', 'tel aviv', 'kudüs', 'jerusalem'],
  },
  {
    code: 'PS',
    name: 'Filistin',
    nameEn: 'Palestine',
    flag: '🇵🇸',
    lat: 31.9,
    lng: 35.2,
    altitude: 1.05,
    aliases: ['palestine', 'gaza', 'gazze', 'batı şeria', 'west bank'],
  },
  {
    code: 'IR',
    name: 'İran',
    nameEn: 'Iran',
    flag: '🇮🇷',
    lat: 32.4,
    lng: 53.7,
    altitude: 1.35,
    aliases: ['iran', 'tahran', 'tehran', 'hürmüz', 'isfahan'],
  },
  {
    code: 'RU',
    name: 'Rusya',
    nameEn: 'Russia',
    flag: '🇷🇺',
    lat: 61.5,
    lng: 105.3,
    altitude: 1.95,
    aliases: ['russia', 'russian federation', 'moskova', 'moscow', 'rossiya'],
  },
  {
    code: 'US',
    name: 'Amerika Birleşik Devletleri',
    nameEn: 'United States',
    flag: '🇺🇸',
    lat: 39.8,
    lng: -98.6,
    altitude: 1.85,
    aliases: ['usa', 'us', 'abd', 'united states', 'america', 'amerika'],
  },
  {
    code: 'CN',
    name: 'Çin',
    nameEn: 'China',
    flag: '🇨🇳',
    lat: 35.8,
    lng: 104.1,
    altitude: 1.75,
    aliases: ['china', 'pekin', 'beijing', 'prc'],
  },
  {
    code: 'TW',
    name: 'Tayvan',
    nameEn: 'Taiwan',
    flag: '🇹🇼',
    lat: 23.7,
    lng: 121.0,
    altitude: 1.05,
    aliases: ['taiwan', 'taipei', 'tayvan boğazı'],
  },
  {
    code: 'SY',
    name: 'Suriye',
    nameEn: 'Syria',
    flag: '🇸🇾',
    lat: 34.8,
    lng: 39.0,
    altitude: 1.15,
    aliases: ['syria', 'şam', 'damascus', 'halep', 'aleppo'],
  },
  {
    code: 'LB',
    name: 'Lübnan',
    nameEn: 'Lebanon',
    flag: '🇱🇧',
    lat: 33.8,
    lng: 35.8,
    altitude: 1.05,
    aliases: ['lebanon', 'beyrut', 'beirut'],
  },
  {
    code: 'YE',
    name: 'Yemen',
    nameEn: 'Yemen',
    flag: '🇾🇪',
    lat: 15.5,
    lng: 48.5,
    altitude: 1.25,
    aliases: ['yemen', 'sana', 'husi', 'houthi', 'kızıldeniz'],
  },
  {
    code: 'SD',
    name: 'Sudan',
    nameEn: 'Sudan',
    flag: '🇸🇩',
    lat: 12.8,
    lng: 30.2,
    altitude: 1.35,
    aliases: ['sudan', 'hartum', 'khartoum', 'darfur'],
  },
  {
    code: 'KP',
    name: 'Kuzey Kore',
    nameEn: 'North Korea',
    flag: '🇰🇵',
    lat: 40.3,
    lng: 127.5,
    altitude: 1.15,
    aliases: ['dprk', 'north korea', 'pyongyang'],
  },
  {
    code: 'KR',
    name: 'Güney Kore',
    nameEn: 'South Korea',
    flag: '🇰🇷',
    lat: 35.9,
    lng: 127.7,
    altitude: 1.15,
    aliases: ['south korea', 'seul', 'seoul', 'rok'],
  },
  {
    code: 'IQ',
    name: 'Irak',
    nameEn: 'Iraq',
    flag: '🇮🇶',
    lat: 33.2,
    lng: 43.7,
    altitude: 1.25,
    aliases: ['iraq', 'bağdat', 'baghdad', 'erbil'],
  },
  {
    code: 'AZ',
    name: 'Azerbaycan',
    nameEn: 'Azerbaijan',
    flag: '🇦🇿',
    lat: 40.1,
    lng: 47.5,
    altitude: 1.15,
    aliases: ['azerbaijan', 'bakü', 'baku', 'karabağ'],
  },
  {
    code: 'GR',
    name: 'Yunanistan',
    nameEn: 'Greece',
    flag: '🇬🇷',
    lat: 39.0,
    lng: 22.0,
    altitude: 1.15,
    aliases: ['greece', 'atina', 'athens', 'ege'],
  },
  {
    code: 'DE',
    name: 'Almanya',
    nameEn: 'Germany',
    flag: '🇩🇪',
    lat: 51.1,
    lng: 10.4,
    altitude: 1.25,
    aliases: ['germany', 'deutschland', 'berlin'],
  },
  {
    code: 'FR',
    name: 'Fransa',
    nameEn: 'France',
    flag: '🇫🇷',
    lat: 46.6,
    lng: 2.2,
    altitude: 1.25,
    aliases: ['france', 'paris'],
  },
  {
    code: 'GB',
    name: 'Birleşik Krallık',
    nameEn: 'United Kingdom',
    flag: '🇬🇧',
    lat: 55.3,
    lng: -3.4,
    altitude: 1.25,
    aliases: ['uk', 'united kingdom', 'britanya', 'ingiltere', 'london', 'londra'],
  },
]

/**
 * Sorgu kelimesine göre ülke arar.
 */
export function findCountry(query: string): CountryFocus | null {
  const q = query.trim().toLowerCase()
  if (!q) return null

  // 1. Kod, tam isim veya tam alias eşleşmesi
  const exact = PRESET_COUNTRIES.find(
    (c) =>
      c.code.toLowerCase() === q ||
      c.name.toLowerCase() === q ||
      c.nameEn.toLowerCase() === q ||
      c.aliases.some((a) => a.toLowerCase() === q)
  )
  if (exact) return exact

  // 2. Kısmi eşleşme (isim veya alias başlangıcı)
  return (
    PRESET_COUNTRIES.find(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.aliases.some((a) => a.toLowerCase().startsWith(q) || (q.length >= 4 && a.toLowerCase().includes(q)))
    ) ?? null
  )
}

/**
 * Bir olayın belirli bir ülkeye ait olup olmadığını esnek şekilde kontrol eder.
 */
export function eventMatchesCountry(eventCountry: string, country: CountryFocus): boolean {
  const ec = eventCountry.trim().toLowerCase()
  const targetName = country.name.toLowerCase()
  const targetEn = country.nameEn.toLowerCase()
  const targetCode = country.code.toLowerCase()

  if (ec === targetName || ec === targetEn || ec === targetCode) {
    return true
  }

  // Türkiye özel kontrolü (farklı yazımlar)
  if (country.code === 'TR') {
    return ['türkiye', 'turkey', 'turkiye', 'ankara', 'istanbul'].some((k) => ec.includes(k))
  }
  // ABD özel kontrolü
  if (country.code === 'US') {
    return ['amerika', 'abd', 'usa', 'united states'].some((k) => ec.includes(k))
  }
  // Rusya özel kontrolü
  if (country.code === 'RU') {
    return ['rusya', 'russia'].some((k) => ec.includes(k))
  }
  // Ukrayna özel kontrolü
  if (country.code === 'UA') {
    return ['ukrayna', 'ukraine', 'kiev', 'kyiv'].some((k) => ec.includes(k))
  }

  return (
    ec.includes(targetName) ||
    targetName.includes(ec) ||
    ec.includes(targetEn) ||
    country.aliases.some((alias) => ec.includes(alias.toLowerCase()))
  )
}
