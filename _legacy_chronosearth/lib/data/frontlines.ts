export interface FrontlineZone {
  id: string
  name: string
  region: string
  conflictName: string
  status: 'AKTİF ÇATIŞMA' | 'GERİLİMLİ ATEŞKES' | 'TAMPON BÖLGE' | 'DENİZ GÜVENLİK KORİDORU'
  color: string
  strokeWidth: number
  description: string
  points: Array<[number, number]> // [lat, lng]
}

export const ACTIVE_FRONTLINES: FrontlineZone[] = [
  // 1. Ukrayna Doğu & Güney Cephe Temas Hattı
  {
    id: 'fl-ukraine-east',
    name: 'Ukrayna Doğu & Güney Cephe Temas Hattı',
    region: 'Doğu Avrupa / Donbas & Zaporijya',
    conflictName: 'Rusya - Ukrayna Savaşı',
    status: 'AKTİF ÇATIŞMA',
    color: 'rgba(239, 68, 68, 0.9)',
    strokeWidth: 2.5,
    description: 'Kupiansk - Kreminna - Bakhmut - Avdiivka - Robotyne - Dinyeper hattı boyunca yoğun kara ve topçu çatışmaları.',
    points: [
      [49.7, 37.6],
      [49.0, 38.2],
      [48.6, 38.0],
      [48.1, 37.7],
      [47.8, 37.3],
      [47.5, 36.0],
      [47.4, 35.3],
      [46.6, 32.6],
    ],
  },

  // 2. Lübnan - İsrail Sınırı (Mavi Hat / Litani Koridoru)
  {
    id: 'fl-lebanon-border',
    name: 'Güney Lübnan - İsrail Sınır Hattı (Mavi Hat)',
    region: 'Orta Doğu / Levant',
    conflictName: 'Hizbullah - İsrail Sınır Çatışmaları',
    status: 'AKTİF ÇATIŞMA',
    color: 'rgba(239, 68, 68, 0.85)',
    strokeWidth: 2.2,
    description: 'BM Mavi Hattı ve Litani Nehri güneyinde roket, topçu ve hava akınları koridoru.',
    points: [
      [33.09, 35.1],
      [33.12, 35.25],
      [33.15, 35.4],
      [33.25, 35.58],
      [33.28, 35.7],
    ],
  },

  // 3. Kızıldeniz & Aden Körfezi Deniz Seyir Koridoru
  {
    id: 'fl-redsea-corridor',
    name: 'Kızıldeniz Ticari Deniz Seyir Koridoru',
    region: 'Kızıldeniz / Babülmendep / Aden Körfezi',
    conflictName: 'Kızıldeniz Seyir Güvenliği Krizi',
    status: 'DENİZ GÜVENLİK KORİDORU',
    color: 'rgba(249, 115, 22, 0.85)',
    strokeWidth: 2.0,
    description: 'Uluslararası koalisyon donanma devriyeleri ve Husiler kaynaklı gemisavar füze/drone riski alanı.',
    points: [
      [27.5, 34.0],
      [20.0, 38.5],
      [15.0, 42.0],
      [12.58, 43.33],
      [12.0, 45.0],
      [12.5, 50.0],
    ],
  },

  // 4. Tayvan Boğazı Orta Çizgisi (Median Line)
  {
    id: 'fl-taiwan-median',
    name: 'Tayvan Boğazı Orta Ayrım Çizgisi',
    region: 'Doğu Asya / Batı Pasifik',
    conflictName: 'Tayvan Boğazı Askeri Gerilimi',
    status: 'GERİLİMLİ ATEŞKES',
    color: 'rgba(234, 179, 8, 0.85)',
    strokeWidth: 1.8,
    description: 'Hava sahası ve deniz kuvvetleri devriyelerinin sınır kabul ettiği fiili ateşkes hattı.',
    points: [
      [26.0, 120.5],
      [25.0, 120.0],
      [24.0, 119.5],
      [23.0, 118.8],
      [22.0, 118.0],
    ],
  },

  // 5. Kore Askerden Arındırılmış Bölgesi (DMZ - 38. Paralel)
  {
    id: 'fl-korea-dmz',
    name: 'Kore Yarımadası Askerden Arındırılmış Bölge (DMZ)',
    region: 'Kore Yarımadası',
    conflictName: 'Kore Çatışması & Füze Savunması',
    status: 'TAMPON BÖLGE',
    color: 'rgba(168, 85, 247, 0.85)',
    strokeWidth: 2.0,
    description: 'Kuzey ve Güney Kore\'yi ayıran dünyanın en yoğun tahkim edilmiş askeri sınır hattı.',
    points: [
      [37.75, 126.2],
      [37.95, 126.7],
      [38.25, 127.2],
      [38.35, 127.8],
      [38.6, 128.35],
    ],
  },

  // 6. Sudan Hartum - Darfur Çatışma Koridoru
  {
    id: 'fl-sudan-conflict',
    name: 'Sudan Hartum - Darfur Askeri Çatışma Ekseni',
    region: 'Doğu Afrika / Sahra Altı',
    conflictName: 'Sudan İç Savaşı (SAF - RSF)',
    status: 'AKTİF ÇATIŞMA',
    color: 'rgba(239, 68, 68, 0.8)',
    strokeWidth: 2.2,
    description: 'Sudan Silahlı Kuvvetleri ile Hızlı Destek Kuvvetleri arasındaki başkent ve batı çatışma koridoru.',
    points: [
      [15.6, 32.5], // Hartum
      [13.6, 30.2], // Kordofan
      [13.6, 25.3], // El Fasher (Darfur)
      [12.0, 22.5], // Çad Sınırı
    ],
  },
]
