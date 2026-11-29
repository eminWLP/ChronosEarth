export type InfrastructureType = 'nuclear' | 'submarine_cable' | 'naval_base' | 'air_base'

export interface StrategicAsset {
  id: string
  name: string
  type: InfrastructureType
  lat: number
  lng: number
  country: string
  details: string
  status: 'AKTİF' | 'RİSK ALTINDA' | 'YÜKSEK GÜVENLİK'
}

export const STRATEGIC_INFRASTRUCTURE: StrategicAsset[] = [
  // 1. Stratejik Nükleer Tesisler (Nuclear Plants & Facilities)
  {
    id: 'npp-zaporizhzhia',
    name: 'Zaporijya Nükleer Santrali (ZNPP)',
    type: 'nuclear',
    lat: 47.51,
    lng: 34.58,
    country: 'Ukrayna',
    details: 'Avrupa\'nın en büyük nükleer tesisi; 6x VVER-1000 reaktörü. Aktif savaş hattı üzerinde.',
    status: 'RİSK ALTINDA',
  },
  {
    id: 'npp-natanz',
    name: 'Natanz Uranyum Zenginleştirme Kompleksi',
    type: 'nuclear',
    lat: 33.72,
    lng: 51.73,
    country: 'İran',
    details: 'Yeraltı santrifüj ve nükleer teknoloji geliştirme merkezi.',
    status: 'YÜKSEK GÜVENLİK',
  },
  {
    id: 'npp-dimona',
    name: 'Şimon Peres Necef Nükleer Araştırma Merkezi',
    type: 'nuclear',
    lat: 31.0,
    lng: 35.15,
    country: 'İsrail',
    details: 'Ağır su reaktörü ve plütonyum üretim kompleksi.',
    status: 'YÜKSEK GÜVENLİK',
  },
  {
    id: 'npp-akkuyu',
    name: 'Akkuyu Nükleer Güç Santrali',
    type: 'nuclear',
    lat: 36.14,
    lng: 33.54,
    country: 'Türkiye',
    details: '4x VVER-1200 reaktör ünitesi; Doğu Akdeniz enerji altyapısı.',
    status: 'AKTİF',
  },
  {
    id: 'npp-bushehr',
    name: 'Buşehr Nükleer Güç Santrali',
    type: 'nuclear',
    lat: 28.83,
    lng: 50.89,
    country: 'İran',
    details: 'Basra Körfezi kıyısında 1000 MWe basınçlı su reaktörü.',
    status: 'AKTİF',
  },

  // 2. Denizaltı Fiber İnternet Kablo İniş İstasyonları (Subsea Cable Landings)
  {
    id: 'cable-redsea',
    name: 'Kızıldeniz Denizaltı Kablo Boğazı (AAE-1 / SMW5)',
    type: 'submarine_cable',
    lat: 13.0,
    lng: 43.1,
    country: 'Yemen / Cibuti',
    details: 'Avrupa ve Asya arası internet trafiğinin %17\'sini taşıyan kritik denizaltı omurgası.',
    status: 'RİSK ALTINDA',
  },
  {
    id: 'cable-marea',
    name: 'MAREA Transatlantik Veri Omurgası',
    type: 'submarine_cable',
    lat: 43.37,
    lng: -8.41,
    country: 'İspanya / ABD',
    details: '200 Tbps kapasiteli transatlantik ultra yüksek hızlı veri kablosu.',
    status: 'AKTİF',
  },
  {
    id: 'cable-luzon',
    name: 'Luzon Boğazı Denizaltı Kablo Kavşağı',
    type: 'submarine_cable',
    lat: 20.5,
    lng: 121.5,
    country: 'Tayvan / Filipinler',
    details: 'Güneydoğu Asya ile Kuzey Amerika\'yı bağlayan birincil telekomünikasyon arteri.',
    status: 'YÜKSEK GÜVENLİK',
  },

  // 3. Stratejik Donanma ve Hava Üsleri (Naval & Air Bases)
  {
    id: 'base-incirlik',
    name: 'İncirlik 10. Ana Jet Üs Komutanlığı',
    type: 'air_base',
    lat: 37.0,
    lng: 35.43,
    country: 'Türkiye',
    details: 'NATO güney kanadı hava operasyonları ve taktik lojistik merkezi.',
    status: 'AKTİF',
  },
  {
    id: 'base-diegogarcia',
    name: 'Diego Garcia Müşterek Donanma & Hava Üssü',
    type: 'naval_base',
    lat: -7.31,
    lng: 72.41,
    country: 'Hint Okyanusu (BIOT)',
    details: 'Hint Okyanusu derin deniz nükleer denizaltı ve B-2 bombardıman ileri üssü.',
    status: 'YÜKSEK GÜVENLİK',
  },
  {
    id: 'base-tartus',
    name: 'Tartus Donanma İkmal & Onarım Noktası',
    type: 'naval_base',
    lat: 34.91,
    lng: 35.87,
    country: 'Suriye',
    details: 'Rus Donanması\'nın Akdeniz\'deki tek operasyonel deniz üssü.',
    status: 'YÜKSEK GÜVENLİK',
  },
  {
    id: 'base-ramstein',
    name: 'Ramstein Hava Üssü',
    type: 'air_base',
    lat: 49.44,
    lng: 7.6,
    country: 'Almanya',
    details: 'ABD Hava Kuvvetleri Avrupa ve NATO Müttefik Hava Komutanlığı karargahı.',
    status: 'AKTİF',
  },
  {
    id: 'base-yokosuka',
    name: 'Yokosuka Donanma Üssü',
    type: 'naval_base',
    lat: 35.29,
    lng: 139.67,
    country: 'Japonya',
    details: 'ABD 7. Filosu uçak gemisi görev grubu ana üssü.',
    status: 'AKTİF',
  },
]

export const INFRASTRUCTURE_CONFIG: Record<
  InfrastructureType,
  { label: string; icon: string; color: string }
> = {
  nuclear: { label: 'Nükleer Tesis', icon: '⚛️', color: '#a855f7' },
  submarine_cable: { label: 'Denizaltı Veri Kablosu', icon: '🌐', color: '#06b6d4' },
  naval_base: { label: 'Donanma Üssü', icon: '⚓', color: '#3b82f6' },
  air_base: { label: 'Stratejik Hava Üssü', icon: '✈️', color: '#f59e0b' },
}
