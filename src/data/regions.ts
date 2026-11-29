import type { RegionInfo } from '../types/intel';

export const GLOBAL_REGIONS: Record<string, RegionInfo[]> = {
  "TUR": [
    {
      "id": "tur-marmara",
      "name": "Marmara Bölgesi",
      "shortName": "Marmara",
      "countryIso3": "TUR",
      "centerCity": "İstanbul",
      "provincesList": [
        "İstanbul",
        "Bursa",
        "Kocaeli",
        "Balıkesir",
        "Tekirdağ",
        "Çanakkale",
        "Sakarya",
        "Edirne",
        "Kırklareli",
        "Bilecik",
        "Yalova"
      ],
      "lat": 40.75,
      "lng": 29.05
    },
    {
      "id": "tur-icanadolu",
      "name": "İç Anadolu Bölgesi",
      "shortName": "İç Anadolu",
      "countryIso3": "TUR",
      "centerCity": "Ankara",
      "provincesList": [
        "Ankara",
        "Konya",
        "Kayseri",
        "Eskişehir",
        "Sivas",
        "Kırıkkale",
        "Aksaray",
        "Karaman",
        "Kırşehir",
        "Niğde",
        "Nevşehir",
        "Yozgat",
        "Çankırı"
      ],
      "lat": 39.5,
      "lng": 33.2
    },
    {
      "id": "tur-ege",
      "name": "Ege Bölgesi",
      "shortName": "Ege",
      "countryIso3": "TUR",
      "centerCity": "İzmir",
      "provincesList": [
        "İzmir",
        "Manisa",
        "Aydın",
        "Denizli",
        "Muğla",
        "Afyonkarahisar",
        "Kütahya",
        "Uşak"
      ],
      "lat": 38.3,
      "lng": 28.1
    },
    {
      "id": "tur-akdeniz",
      "name": "Akdeniz Bölgesi",
      "shortName": "Akdeniz",
      "countryIso3": "TUR",
      "centerCity": "Adana / Antalya",
      "provincesList": [
        "Adana",
        "Antalya",
        "Mersin",
        "Hatay",
        "Kahramanmaraş",
        "Isparta",
        "Osmaniye",
        "Burdur"
      ],
      "lat": 36.9,
      "lng": 34.5
    },
    {
      "id": "tur-karadeniz",
      "name": "Karadeniz Bölgesi",
      "shortName": "Karadeniz",
      "countryIso3": "TUR",
      "centerCity": "Samsun / Trabzon",
      "provincesList": [
        "Samsun",
        "Trabzon",
        "Ordu",
        "Tokat",
        "Zonguldak",
        "Çorum",
        "Giresun",
        "Düzce",
        "Kastamonu",
        "Rize",
        "Amasya",
        "Bolu",
        "Karabük",
        "Sinop",
        "Bartın",
        "Artvin",
        "Gümüşhane",
        "Bayburt"
      ],
      "lat": 41.2,
      "lng": 36.5
    },
    {
      "id": "tur-guneydogu",
      "name": "Güneydoğu Anadolu Bölgesi",
      "shortName": "Güneydoğu",
      "countryIso3": "TUR",
      "centerCity": "Gaziantep / Diyarbakır",
      "provincesList": [
        "Gaziantep",
        "Şanlıurfa",
        "Diyarbakır",
        "Mardin",
        "Batman",
        "Adıyaman",
        "Siirt",
        "Şırnak",
        "Kilis"
      ],
      "lat": 37.5,
      "lng": 39.5
    },
    {
      "id": "tur-doguanadolu",
      "name": "Doğu Anadolu Bölgesi",
      "shortName": "Doğu Anadolu",
      "countryIso3": "TUR",
      "centerCity": "Erzurum / Van",
      "provincesList": [
        "Van",
        "Malatya",
        "Erzurum",
        "Elazığ",
        "Ağrı",
        "Muş",
        "Bingöl",
        "Bitlis",
        "Hakkari",
        "Kars",
        "Erzincan",
        "Iğdır",
        "Ardahan",
        "Tunceli"
      ],
      "lat": 39.3,
      "lng": 42
    }
  ],
  "UKR": [
    {
      "id": "ukr-donbas",
      "name": "Doğu Ukrayna · Donbas Havzası",
      "shortName": "Doğu Ukrayna",
      "countryIso3": "UKR",
      "centerCity": "Donetsk / Pokrovsk / Kramatorsk",
      "provincesList": [
        "Donetsk",
        "Luhansk"
      ],
      "lat": 48.2,
      "lng": 37.8
    },
    {
      "id": "ukr-south",
      "name": "Güney Ukrayna · Dnipro Havzası",
      "shortName": "Güney Ukrayna",
      "countryIso3": "UKR",
      "centerCity": "Zaporijya / Herson / Odesa",
      "provincesList": [
        "Zaporijya",
        "Herson",
        "Mıkolayiv",
        "Odesa"
      ],
      "lat": 46.8,
      "lng": 33.2
    },
    {
      "id": "ukr-north",
      "name": "Kuzey Ukrayna · Kyiv ve Harkiv çevresi",
      "shortName": "Kuzey Ukrayna",
      "countryIso3": "UKR",
      "centerCity": "Kiev / Harkiv",
      "provincesList": [
        "Kiev",
        "Harkiv",
        "Çernihiv",
        "Sumi",
        "Jıtomır"
      ],
      "lat": 50.45,
      "lng": 30.52
    },
    {
      "id": "ukr-west",
      "name": "Batı Ukrayna · Lviv çevresi",
      "shortName": "Batı Ukrayna",
      "countryIso3": "UKR",
      "centerCity": "Lviv",
      "provincesList": [
        "Lviv",
        "İvano-Frankivsk",
        "Ternopil",
        "Zakarpatya",
        "Rivne",
        "Volın"
      ],
      "lat": 49.8,
      "lng": 24
    }
  ],
  "RUS": [
    {
      "id": "rus-south-front",
      "name": "Güney Rusya · Kursk, Belgorod ve Rostov çevresi",
      "shortName": "Güney Rusya",
      "countryIso3": "RUS",
      "centerCity": "Rostov-na-Donu / Kursk / Belgorod",
      "provincesList": [
        "Kursk",
        "Belgorod",
        "Rostov",
        "Voronej",
        "Krasnodar",
        "Kırım"
      ],
      "lat": 51.7,
      "lng": 36.2
    },
    {
      "id": "rus-central",
      "name": "Merkez Federal Bölgesi (Moskova)",
      "shortName": "Moskova Havzası",
      "countryIso3": "RUS",
      "centerCity": "Moskova",
      "provincesList": [
        "Moskova",
        "Moskova Oblastı",
        "Yaroslavl",
        "Tula",
        "Ryazan"
      ],
      "lat": 55.75,
      "lng": 37.62
    },
    {
      "id": "rus-northwest",
      "name": "Kuzeybatı & Arktik Filosu (Murmansk & Baltık)",
      "shortName": "Arktik & Baltık",
      "countryIso3": "RUS",
      "centerCity": "Sankt-Peterburg / Murmansk",
      "provincesList": [
        "Sankt-Peterburg",
        "Murmansk",
        "Leningrad",
        "Arhangelsk",
        "Kaliningrad"
      ],
      "lat": 68.95,
      "lng": 33.08
    },
    {
      "id": "rus-ural-volga",
      "name": "Volga ve Ural bölgesi",
      "shortName": "Volga / Ural",
      "countryIso3": "RUS",
      "centerCity": "Yekaterinburg / Çelyabinsk / Nijniy Novgorod",
      "provincesList": [
        "Sverdlovsk",
        "Tataristan",
        "Başkurdistan",
        "Nijniy Novgorod",
        "Çelyabinsk"
      ],
      "lat": 56.8,
      "lng": 60.6
    },
    {
      "id": "rus-siberia",
      "name": "Sibirya & Pasifik Donanması (Vladivostok)",
      "shortName": "Sibirya & Pasifik",
      "countryIso3": "RUS",
      "centerCity": "Novosibirsk / Vladivostok",
      "provincesList": [
        "Novosibirsk",
        "Vladivostok",
        "Habarovsk",
        "Krasnoyarsk",
        "Saha"
      ],
      "lat": 43.1,
      "lng": 131.9
    }
  ],
  "ISR": [
    {
      "id": "isr-gaza-front",
      "name": "Güney İsrail ve Gazze çevresi",
      "shortName": "Güney İsrail",
      "countryIso3": "ISR",
      "centerCity": "Gazze / Han Yunus / Refah",
      "provincesList": [
        "Kuzey Gazze",
        "Han Yunus",
        "Refah",
        "Deyr el-Balah"
      ],
      "lat": 31.45,
      "lng": 34.38
    },
    {
      "id": "isr-north-front",
      "name": "Kuzey İsrail ve Lübnan sınırı çevresi",
      "shortName": "Kuzey İsrail",
      "countryIso3": "ISR",
      "centerCity": "Hayfa / Kiryat Şmona / Güney Lübnan",
      "provincesList": [
        "Kuzey Bölgesi",
        "Hayfa",
        "Güney Lübnan Sınırı"
      ],
      "lat": 33.05,
      "lng": 35.3
    },
    {
      "id": "isr-center",
      "name": "Merkez & Kudüs / Tel Aviv Koridoru",
      "shortName": "Tel Aviv & Kudüs",
      "countryIso3": "ISR",
      "centerCity": "Tel Aviv / Kudüs",
      "provincesList": [
        "Tel Aviv",
        "Kudüs",
        "Merkez Bölge"
      ],
      "lat": 32.08,
      "lng": 34.8
    }
  ],
  "TWN": [
    {
      "id": "twn-strait",
      "name": "Tayvan Adası ve batı kıyısı",
      "shortName": "Tayvan",
      "countryIso3": "TWN",
      "centerCity": "Taipei / Taichung / Kaohsiung",
      "provincesList": [
        "Taipei",
        "Kaohsiung",
        "Taichung",
        "Tainan",
        "Hsinchu"
      ],
      "lat": 24.1,
      "lng": 120.6
    }
  ],
  "USA": [
    {
      "id": "usa-west",
      "name": "Batı & Pasifik Havzası",
      "shortName": "Batı / Pasifik",
      "countryIso3": "USA",
      "centerCity": "Los Angeles / San Francisco / Seattle",
      "provincesList": [
        "Kaliforniya",
        "Washington",
        "Oregon",
        "Nevada",
        "Arizona",
        "Colorado",
        "Utah",
        "Idaho",
        "Hawaii",
        "Alaska"
      ],
      "lat": 37.5,
      "lng": -119.5
    },
    {
      "id": "usa-south",
      "name": "Güney & Enerji Kuşağı (Teksas / Körfez)",
      "shortName": "Güney / Teksas",
      "countryIso3": "USA",
      "centerCity": "Houston / Dallas / Miami",
      "provincesList": [
        "Teksas",
        "Florida",
        "Georgia",
        "Kuzey Karolina",
        "Virjinya",
        "Tennessee",
        "Louisiana",
        "Alabama"
      ],
      "lat": 31,
      "lng": -94
    },
    {
      "id": "usa-midwest",
      "name": "Ortabatı & Sanayi Kuşağı (Midwest)",
      "shortName": "Ortabatı",
      "countryIso3": "USA",
      "centerCity": "Chicago / Detroit",
      "provincesList": [
        "Illinois",
        "Michigan",
        "Ohio",
        "Minnesota",
        "Indiana",
        "Wisconsin",
        "Missouri",
        "Iowa",
        "Kansas",
        "Nebraska"
      ],
      "lat": 41.5,
      "lng": -88.5
    },
    {
      "id": "usa-northeast",
      "name": "Kuzeydoğu & Karar Merkezi (New York / DC)",
      "shortName": "Kuzeydoğu / DC",
      "countryIso3": "USA",
      "centerCity": "Washington D.C. / New York",
      "provincesList": [
        "New York",
        "Pensilvanya",
        "Massachusetts",
        "New Jersey",
        "Maryland",
        "Connecticut"
      ],
      "lat": 40.5,
      "lng": -74.5
    }
  ],
  "DEU": [
    {
      "id": "deu-south",
      "name": "Güney Almanya (Bavyera & Baden-Württemberg)",
      "shortName": "Güney / Bavyera",
      "countryIso3": "DEU",
      "centerCity": "Münih / Stuttgart",
      "provincesList": [
        "Bavyera",
        "Baden-Württemberg"
      ],
      "lat": 48.5,
      "lng": 11
    },
    {
      "id": "deu-west",
      "name": "Batı & Ren Havzası (Kuzey Ren-Vestfalya)",
      "shortName": "Batı / Ren",
      "countryIso3": "DEU",
      "centerCity": "Frankfurt / Köln",
      "provincesList": [
        "Kuzey Ren-Vestfalya",
        "Hessen",
        "Rheinland-Pfalz",
        "Saarland"
      ],
      "lat": 50.5,
      "lng": 7.8
    },
    {
      "id": "deu-north",
      "name": "Kuzey & Baltık/Kuzey Denizi (Hamburg)",
      "shortName": "Kuzey / Baltık",
      "countryIso3": "DEU",
      "centerCity": "Hamburg / Rostock",
      "provincesList": [
        "Aşağı Saksonya",
        "Schleswig-Holstein",
        "Hamburg",
        "Bremen"
      ],
      "lat": 53.8,
      "lng": 10
    },
    {
      "id": "deu-east",
      "name": "Doğu & Başkent Havzası (Berlin)",
      "shortName": "Doğu / Berlin",
      "countryIso3": "DEU",
      "centerCity": "Berlin",
      "provincesList": [
        "Berlin",
        "Saksonya",
        "Thüringen",
        "Brandenburg"
      ],
      "lat": 52.5,
      "lng": 13.4
    }
  ],
  "CHN": [
    {
      "id": "chn-north",
      "name": "Kuzey Çin · Pekin ve Bohai Körfezi",
      "shortName": "Kuzey Çin",
      "countryIso3": "CHN",
      "centerCity": "Pekin / Dalian",
      "provincesList": [
        "Pekin",
        "Tianjin",
        "Hebei",
        "Shanxi",
        "Liaoning"
      ],
      "lat": 39.9,
      "lng": 116.4
    },
    {
      "id": "chn-east",
      "name": "Doğu Çin kıyısı · Şanghay ve Fuzhou çevresi",
      "shortName": "Doğu Çin",
      "countryIso3": "CHN",
      "centerCity": "Şanghay / Fuzhou / Ningbo",
      "provincesList": [
        "Şanghay",
        "Fujian",
        "Zhejiang",
        "Jiangsu"
      ],
      "lat": 28.5,
      "lng": 120
    },
    {
      "id": "chn-south",
      "name": "Güney Çin kıyısı · Güney Çin Denizi çevresi",
      "shortName": "Güney Çin",
      "countryIso3": "CHN",
      "centerCity": "Guangzhou / Shenzhen / Sanya",
      "provincesList": [
        "Guangdong",
        "Hainan",
        "Guangxi",
        "Hong Kong"
      ],
      "lat": 20,
      "lng": 111
    }
  ]
};

export function getRegionsByCountry(iso3: string): RegionInfo[] {
  const code = (iso3 || '').toUpperCase().trim();
  return GLOBAL_REGIONS[code] || [];
}
