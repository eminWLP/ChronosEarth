import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { feature } from 'topojson-client';
import {
  loadTranslationCache,
  saveTranslationCache,
  sleep,
  translateHeadlineToTurkish,
  translateUsgsPlace,
} from './translate.mjs';

const PUBLIC_DATA_DIR = path.resolve(process.cwd(), 'public/data');
const WORLD_INTEL_PATH = path.join(PUBLIC_DATA_DIR, 'world-intel.json');
const COUNTRIES_PATH = path.join(PUBLIC_DATA_DIR, 'countries.json');
const FALLBACK_PATH = path.join(PUBLIC_DATA_DIR, 'fallback-intel.json');

const USER_AGENT = 'ChronosEarth/1.0 (https://github.com/chronosearth; open-data-pipeline)';

const REGION_TR_MAP = {
  Europe: 'Avrupa',
  Asia: 'Asya',
  Americas: 'Amerika',
  Africa: 'Afrika',
  Oceania: 'Okyanusya',
  Antarctic: 'Antarktika',
};

const SUBREGION_TR_MAP = {
  'Western Asia': 'Batı Asya',
  'Southern Europe': 'Güney Avrupa',
  'Eastern Europe': 'Doğu Avrupa',
  'Northern Europe': 'Kuzey Avrupa',
  'Western Europe': 'Batı Avrupa',
  'Central Europe': 'Orta Avrupa',
  'Eastern Asia': 'Doğu Asya',
  'South-Eastern Asia': 'Güneydoğu Asya',
  'Southern Asia': 'Güney Asya',
  'Central Asia': 'Orta Asya',
  'North America': 'Kuzey Amerika',
  'South America': 'Güney Amerika',
  'Central America': 'Orta Amerika',
  Caribbean: 'Karayipler',
  'Northern Africa': 'Kuzey Afrika',
  'Western Africa': 'Batı Afrika',
  'Eastern Africa': 'Doğu Afrika',
  'Middle Africa': 'Orta Afrika',
  'Southern Africa': 'Güney Afrika',
  'Australia and New Zealand': 'Avustralya ve Yeni Zelanda',
};

const GOV_FORM_TR_MAP = {
  republic: 'Cumhuriyet',
  'presidential republic': 'Başkanlık Cumhuriyeti',
  'parliamentary republic': 'Parlamenter Cumhuriyet',
  'semi-presidential republic': 'Yarı Başkanlık Cumhuriyeti',
  'federal republic': 'Federal Cumhuriyet',
  'constitutional monarchy': 'Anayasal Monarşi',
  'parliamentary monarchy': 'Parlamenter Monarşi',
  'absolute monarchy': 'Mutlak Monarşi',
  'unitary state': 'Üniter Devlet',
  federation: 'Federasyon',
  'federal state': 'Federal Devlet',
  monarchy: 'Monarşi',
  theocracy: 'Teokrasi',
  'islamic republic': 'İslam Cumhuriyeti',
  "people's republic": 'Halk Cumhuriyeti',
};

const HIGH_REPUTATION_DOMAINS = [
  'reuters.com',
  'apnews.com',
  'bbc.com',
  'bbc.co.uk',
  'aa.com.tr',
  'trthaber.com',
  'aljazeera.com',
  'bloomberg.com',
  'ft.com',
  'theguardian.com',
  'dw.com',
  'france24.com',
];

const GDELT_CATEGORY_QUERIES = [
  {
    category: 'catisma',
    label: 'Çatışma ve Güvenlik',
    query: '(military OR airstrike OR ceasefire OR border clash OR missile OR defense) sourcelang:eng',
  },
  {
    category: 'diplomasi',
    label: 'Diplomasi ve Siyaset',
    query: '(summit OR diplomatic OR treaty OR election OR parliament OR foreign minister) sourcelang:eng',
  },
  {
    category: 'ekonomi',
    label: 'Ekonomi ve Enerji',
    query: '(central bank OR sanctions OR oil pipeline OR energy trade OR inflation OR tariff) sourcelang:eng',
  },
  {
    category: 'afet',
    label: 'Doğal Afet ve İklim',
    query: '(earthquake OR wildfire OR flood OR hurricane OR tsunami OR climate emergency) sourcelang:eng',
  },
  {
    category: 'teknoloji',
    label: 'Bilim ve Teknoloji',
    query: '(cyberattack OR artificial intelligence OR satellite launch OR semiconductor OR quantum) sourcelang:eng',
  },
  {
    category: 'gundem',
    label: 'Dünya Gündemi',
    query: '(united nations OR humanitarian OR public health OR global migration OR infrastructure) sourcelang:eng',
  },
];

async function fetchJsonSafe(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(options.timeout || 18000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} — ${url}`);
  }
  return res.json();
}

function parseGdeltDate(seendate) {
  if (!seendate || typeof seendate !== 'string') return null;
  const m = seendate.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (m) {
    seendate = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`;
  }
  const timestamp = Date.parse(seendate);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

function normalizeNameKey(name) {
  return (name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

const NATURAL_EARTH_ALIASES = {
  unitedstatesofamerica: 'USA',
  demrepcongo: 'COD',
  congo: 'COG',
  dominicanrep: 'DOM',
  centralafricanrep: 'CAF',
  eqguinea: 'GNQ',
  eswatini: 'SWZ',
  bosniaandherz: 'BIH',
  macedonia: 'MKD',
  northmacedonia: 'MKD',
  somaliland: 'SOM',
  westsahara: 'ESH',
  ssudan: 'SSD',
  southsudan: 'SSD',
  czechia: 'CZE',
  czechrepublic: 'CZE',
  ivorycoast: 'CIV',
  cotedivoire: 'CIV',
  francesoil: 'FRA',
  france: 'FRA',
  norway: 'NOR',
  kosovo: 'XKX',
  turkey: 'TUR',
  turkiye: 'TUR',
  taiwan: 'TWN',
  falklandis: 'FLK',
  solomonis: 'SLB',
  timorleste: 'TLS',
  brunei: 'BRN',
  laos: 'LAO',
  russia: 'RUS',
  syria: 'SYR',
  iran: 'IRN',
  southkorea: 'KOR',
  northkorea: 'PRK',
  vietnam: 'VNM',
  venezuela: 'VEN',
  bolivia: 'BOL',
  tanzania: 'TZA',
  moldova: 'MDA',
};

async function fetchRestCountries() {
  console.log('[1/5] REST Countries v3.1 / mledoze verileri çekiliyor...');
  try {
    const urlPrimary =
      'https://restcountries.com/v3.1/all?fields=name,cca2,cca3,ccn3,capital,population,area,region,flags,translations';
    const urlSecondary = 'https://restcountries.com/v3.1/all?fields=cca3,latlng,subregion';

    const [primaryList, secondaryList] = await Promise.all([
      fetchJsonSafe(urlPrimary, { timeout: 10000 }),
      fetchJsonSafe(urlSecondary, { timeout: 10000 }),
    ]);

    if (Array.isArray(primaryList) && Array.isArray(secondaryList)) {
      const secondaryByIso3 = new Map();
      for (const item of secondaryList) {
        if (item?.cca3) {
          secondaryByIso3.set(item.cca3, item);
        }
      }
      return primaryList.map((c) => {
        const extra = secondaryByIso3.get(c.cca3) || {};
        return {
          iso2: c.cca2 || '',
          iso3: c.cca3 || '',
          numericCode: String(c.ccn3 || '').padStart(3, '0'),
          nameEn: c.name?.common || '',
          nameTr: c.translations?.tur?.common || c.name?.common || '',
          officialNameTr: c.translations?.tur?.official || c.name?.official || '',
          capitalEn: Array.isArray(c.capital) && c.capital[0] ? c.capital[0] : 'Belirtilmemiş',
          population: Number(c.population) || 0,
          areaKm2: Number(c.area) || 0,
          regionTr: REGION_TR_MAP[c.region] || c.region || 'Diğer',
          subregionTr: SUBREGION_TR_MAP[extra.subregion] || extra.subregion || '',
          flagUrl: c.flags?.svg || c.flags?.png || '',
          lat: Array.isArray(extra.latlng) && extra.latlng.length === 2 ? extra.latlng[0] : 0,
          lng: Array.isArray(extra.latlng) && extra.latlng.length === 2 ? extra.latlng[1] : 0,
        };
      });
    }
  } catch (err) {
    console.warn('[REST Countries API] Uç nokta erişilemedi, mledoze/countries açık veri tabanı kullanılıyor:', err.message);
  }

  // Güvenilir açık kaynak veri tabanı (mledoze/countries + dr5hn nüfus entegrasyonu)
  const [list, dr5hnList] = await Promise.all([
    fetchJsonSafe('https://raw.githubusercontent.com/mledoze/countries/master/countries.json', { timeout: 25000 }),
    fetchJsonSafe('https://raw.githubusercontent.com/dr5hn/countries-states-cities-database/master/json/countries.json', { timeout: 25000 }).catch(() => []),
  ]);

  const popByIso3 = new Map();
  if (Array.isArray(dr5hnList)) {
    for (const d of dr5hnList) {
      if (d.iso3 && d.population) {
        popByIso3.set(d.iso3, Number(d.population));
      }
    }
  }

  return list.map((c) => ({
    iso2: c.cca2 || '',
    iso3: c.cca3 || '',
    numericCode: String(c.ccn3 || '').padStart(3, '0'),
    nameEn: c.name?.common || '',
    nameTr: c.translations?.tur?.common || c.name?.common || '',
    officialNameTr: c.translations?.tur?.official || c.name?.official || '',
    capitalEn: Array.isArray(c.capital) && c.capital[0] ? c.capital[0] : 'Belirtilmemiş',
    population: popByIso3.get(c.cca3) || Number(c.population) || 0,
    areaKm2: Number(c.area) || 0,
    regionTr: REGION_TR_MAP[c.region] || c.region || 'Diğer',
    subregionTr: SUBREGION_TR_MAP[c.subregion] || c.subregion || '',
    flagUrl: `https://flagcdn.com/${(c.cca2 || '').toLowerCase()}.svg`,
    lat: Array.isArray(c.latlng) && c.latlng.length === 2 ? c.latlng[0] : 0,
    lng: Array.isArray(c.latlng) && c.latlng.length === 2 ? c.latlng[1] : 0,
  }));
}

async function fetchWikidataLeaders() {
  console.log('[2/5] Wikidata SPARQL üzerinden Türkçe ülke, başkent ve liderler çekiliyor...');
  const sparql = `
    SELECT DISTINCT ?country ?countryLabel ?iso2 ?iso3 ?capitalLabel ?govFormLabel
      ?hos ?hosLabel ?hosStart ?hog ?hogLabel ?hogStart
    WHERE {
      ?country wdt:P31 wd:Q3624078 .
      OPTIONAL { ?country wdt:P297 ?iso2 . }
      OPTIONAL { ?country wdt:P298 ?iso3 . }
      OPTIONAL { ?country wdt:P36 ?capital . }
      OPTIONAL { ?country wdt:P122 ?govForm . }
      OPTIONAL {
        ?country p:P35 ?hosStmt .
        ?hosStmt ps:P35 ?hos .
        FILTER NOT EXISTS { ?hosStmt pq:P582 ?hosEnd . }
        OPTIONAL { ?hosStmt pq:P580 ?hosStart . }
      }
      OPTIONAL {
        ?country p:P6 ?hogStmt .
        ?hogStmt ps:P6 ?hog .
        FILTER NOT EXISTS { ?hogStmt pq:P582 ?hogEnd . }
        OPTIONAL { ?hogStmt pq:P580 ?hogStart . }
      }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en,mul". }
    }
  `.trim();

  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  const data = await fetchJsonSafe(url, {
    timeout: 30000,
    headers: {
      Accept: 'application/sparql-results+json',
      'User-Agent': USER_AGENT,
    },
  });

  const byIso = new Map();
  const rows = data?.results?.bindings || [];

  for (const row of rows) {
    const iso3 = row.iso3?.value;
    const iso2 = row.iso2?.value;
    const key = iso3 || iso2;
    if (!key) continue;

    const existing = byIso.get(key) || {
      wikidataId: row.country?.value?.split('/').pop() || null,
      countryLabelTr: row.countryLabel?.value || null,
      capitalTr: row.capitalLabel?.value || null,
      govFormRaw: row.govFormLabel?.value || null,
      headOfState: null,
      headOfGovernment: null,
    };

    const hosName = row.hosLabel?.value;
    if (hosName && !/^Q\d+$/.test(hosName)) {
      const since = row.hosStart?.value ? row.hosStart.value.slice(0, 10) : null;
      if (
        !existing.headOfState ||
        (since && (!existing.headOfState.since || since > existing.headOfState.since))
      ) {
        existing.headOfState = {
          name: hosName,
          title: 'Devlet Başkanı / Cumhurbaşkanı',
          since,
          roleType: 'head_of_state',
        };
      }
    }

    const hogName = row.hogLabel?.value;
    if (hogName && !/^Q\d+$/.test(hogName)) {
      const since = row.hogStart?.value ? row.hogStart.value.slice(0, 10) : null;
      if (
        !existing.headOfGovernment ||
        (since && (!existing.headOfGovernment.since || since > existing.headOfGovernment.since))
      ) {
        existing.headOfGovernment = {
          name: hogName,
          title: 'Hükümet Başkanı / Başbakan',
          since,
          roleType: 'head_of_government',
        };
      }
    }

    byIso.set(key, existing);
    if (iso2 && iso3) byIso.set(iso2, existing);
  }

  return byIso;
}

function translateGovForm(raw) {
  if (!raw) return 'Belirtilmemiş';
  if (/[ğüşöçıİĞÜŞÖÇ]/.test(raw)) {
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }
  const lower = raw.toLowerCase();
  for (const [k, v] of Object.entries(GOV_FORM_TR_MAP)) {
    if (lower.includes(k)) return v;
  }
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

async function buildCountriesGeoJson(restCountries, wikidataMap) {
  console.log('[3/5] World Atlas 110m sınır geometrileri birleştiriliyor...');
  const topoUrl = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';
  const topoData = await fetchJsonSafe(topoUrl, { timeout: 20000 });
  const geo = feature(topoData, topoData.objects.countries);

  const byNumeric = new Map();
  const byIso3 = new Map();
  const byName = new Map();

  for (const rc of restCountries) {
    if (rc.numericCode) byNumeric.set(rc.numericCode, rc);
    if (rc.iso3) byIso3.set(rc.iso3, rc);
    if (rc.nameEn) byName.set(normalizeNameKey(rc.nameEn), rc);
  }

  const enrichedFeatures = [];

  for (const feat of geo.features) {
    const numId = feat.id != null ? String(feat.id).padStart(3, '0') : '';
    const neName = feat.properties?.name || '';
    const neKey = normalizeNameKey(neName);

    if (numId === '010' || neKey === 'antarctica') continue;

    let rc = byNumeric.get(numId);
    if (!rc && NATURAL_EARTH_ALIASES[neKey]) {
      rc = byIso3.get(NATURAL_EARTH_ALIASES[neKey]);
    }
    if (!rc) {
      rc = byName.get(neKey);
    }

    if (!rc) continue;

    const wd = wikidataMap.get(rc.iso3) || wikidataMap.get(rc.iso2) || null;
    const props = {
      iso2: rc.iso2,
      iso3: rc.iso3,
      numericCode: rc.numericCode,
      nameTr: wd?.countryLabelTr && !/^Q\d+$/.test(wd.countryLabelTr) ? wd.countryLabelTr : rc.nameTr,
      officialNameTr: rc.officialNameTr,
      nameEn: rc.nameEn,
      capitalTr: wd?.capitalTr && !/^Q\d+$/.test(wd.capitalTr) ? wd.capitalTr : rc.capitalEn,
      regionTr: rc.regionTr,
      subregionTr: rc.subregionTr,
      population: rc.population,
      areaKm2: rc.areaKm2,
      governmentFormTr: translateGovForm(wd?.govFormRaw),
      flagUrl: rc.flagUrl,
      lat: rc.lat,
      lng: rc.lng,
      headOfState: wd?.headOfState || null,
      headOfGovernment: wd?.headOfGovernment || null,
      wikidataId: wd?.wikidataId || null,
    };

    enrichedFeatures.push({
      type: 'Feature',
      id: rc.iso3,
      properties: props,
      geometry: feat.geometry,
    });
  }

  return {
    type: 'FeatureCollection',
    generatedAt: new Date().toISOString(),
    features: enrichedFeatures,
  };
}

function findMentionedCountry(title, countriesByIso3) {
  const titleLower = title.toLowerCase();
  const candidates = [...countriesByIso3.values()]
    .filter((c) => c.nameEn.length >= 4)
    .sort((a, b) => b.nameEn.length - a.nameEn.length);
  for (const c of candidates) {
    const escapedName = c.nameEn.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(?:^|[^a-z])${escapedName}(?:$|[^a-z])`, 'i').test(titleLower)) {
      return c;
    }
  }

  return null;
}

function classifySeverity(title, category) {
  const t = title.toLowerCase();
  if (
    /\b(war|missile|airstrike|killed|invasion|nuclear|emergency|collapse|magnitude 6|magnitude 7|tsunami)\b/.test(
      t
    )
  ) {
    return 'kritik';
  }
  if (
    category === 'catisma' ||
    /\b(sanction|strike|attack|crisis|clash|cyberattack|explosion|protest|evacuation)\b/.test(t)
  ) {
    return 'yuksek';
  }
  if (category === 'diplomasi' || category === 'ekonomi') {
    return 'orta';
  }
  return 'dusuk';
}

function calculateSourceScore(domain) {
  const clean = (domain || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').split(/[/:?#]/, 1)[0].replace(/\.$/, '');
  if (HIGH_REPUTATION_DOMAINS.some((d) => clean === d || clean.endsWith(`.${d}`))) {
    return 94;
  }
  if (/\.(gov|edu|org|int)$/.test(clean)) return 90;
  return 72;
}

async function fetchGdeltEvents(countriesByIso3, translationCache) {
  console.log('[4/5] GDELT DOC 2.0 küresel haber akışı çekiliyor (5.6sn hız sınırı korumalı)...');
  const collected = [];
  const seenUrls = new Set();

  for (let i = 0; i < GDELT_CATEGORY_QUERIES.length; i++) {
    const spec = GDELT_CATEGORY_QUERIES[i];
    if (i > 0) {
      await sleep(5600);
    }

    const url =
      `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(spec.query)}` +
      `&mode=ArtList&maxrecords=30&timespan=30d&sort=DateDesc&format=json`;

    try {
      const data = await fetchJsonSafe(url, { timeout: 18000 });
      const articles = Array.isArray(data?.articles) ? data.articles : [];
      let perCategoryCount = 0;

      for (const art of articles) {
        if (!art?.url || !art?.title || seenUrls.has(art.url)) continue;
        const publishedAt = parseGdeltDate(art.seendate);
        if (!publishedAt) continue;
        const mentionedCountry = findMentionedCountry(art.title, countriesByIso3);

        seenUrls.add(art.url);
        const titleTr = await translateHeadlineToTurkish(art.title, translationCache, {
          categoryLabel: spec.label,
        });
        await sleep(160);

        const severity = classifySeverity(art.title, spec.category);
        const sourceScore = calculateSourceScore(art.domain);
        collected.push({
          id: `gdelt-${crypto.createHash('sha256').update(art.url).digest('hex').slice(0, 16)}`,
          titleTr,
          originalTitle: art.title,
          summaryTr: `${mentionedCountry ? `Başlıkta ${mentionedCountry.nameTr} anılıyor; olayın yeri doğrulanmış değildir.` : 'Başlıktan olay konumu çıkarılamadı.'} Haber, ${art.domain || 'uluslararası basın'} tarafından ${spec.label.toLowerCase()} başlığı altında raporlandı.`,
          category: spec.category,
          severity,
          lat: null,
          lng: null,
          countryIso3: null,
          countryNameTr: 'Konum belirlenmedi',
          locationNameTr: 'Konum belirlenmedi',
          publishedAt,
          sourceDomain: art.domain || 'gdeltproject.org',
          sourceCountry: art.sourcecountry || 'Bilinmiyor',
          sourceCount: 1,
          sourceScore,
          url: art.url,
          imageUrl: art.socialimage || null,
          provider: 'GDELT',
          locationPrecision: mentionedCountry ? 'title-mention' : 'unknown',
        });

        perCategoryCount++;
        if (perCategoryCount >= 14) break;
      }
      console.log(`   -> ${spec.label}: ${perCategoryCount} haber kaydı işlendi.`);
    } catch (err) {
      console.warn(`   -> [Uyarı] GDELT (${spec.category}) atlandı:`, err.message);
    }
  }

  return collected;
}

function findNearestCountry(lat, lng, countriesList) {
  let best = null;
  let minDist = Infinity;
  const cosLat = Math.cos((lat * Math.PI) / 180);
  for (const c of countriesList) {
    if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng) || (c.lat === 0 && c.lng === 0)) continue;
    const dLat = c.lat - lat;
    const dLng = (((c.lng - lng + 540) % 360) - 180) * cosLat;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < minDist) {
      minDist = dist;
      best = c;
    }
  }
  return minDist < 180 ? best : null;
}

async function fetchUsgsEarthquakes(countriesList) {
  console.log('[5/5] USGS 2.5+ haftalık canlı deprem akışı çekiliyor...');
  const url = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson';
  const data = await fetchJsonSafe(url, { timeout: 18000 });
  const features = Array.isArray(data?.features) ? data.features : [];

  const quakes = [];
  const sorted = [...features]
    .filter((f) => {
      const coords = f?.geometry?.coordinates;
      return (
        f?.id &&
        f?.properties?.mag != null &&
        Number.isFinite(Number(f.properties.mag)) &&
        Number.isFinite(f?.properties?.time) &&
        Number.isFinite(new Date(f.properties.time).getTime()) &&
        Array.isArray(coords) &&
        Number.isFinite(Number(coords[0])) &&
        Number.isFinite(Number(coords[1])) &&
        Math.abs(Number(coords[1])) <= 90 &&
        Math.abs(Number(coords[0])) <= 180
      );
    })
    .sort((a, b) => (b.properties.time || 0) - (a.properties.time || 0))
    .slice(0, 80);

  for (const f of sorted) {
    const [rawLng, rawLat, rawDepth] = f.geometry.coordinates;
    const lng = Number(rawLng);
    const lat = Number(rawLat);
    const depthKm = Number.isFinite(Number(rawDepth)) ? Number(Number(rawDepth).toFixed(1)) : 0;
    const p = f.properties;
    const mag = Number(p.mag);
    const placeTr = translateUsgsPlace(p.place);
    const nearest = findNearestCountry(lat, lng, countriesList);

    let severity = 'dusuk';
    if (mag >= 6.0) severity = 'kritik';
    else if (mag >= 4.8) severity = 'yuksek';
    else if (mag >= 3.8) severity = 'orta';

    const statusTr = p.status === 'reviewed' ? 'Uzman onaylı' : 'Otomatik sismik çözüm';

    quakes.push({
      id: `usgs-${f.id}`,
      titleTr: `${mag.toFixed(1)} Büyüklüğünde Deprem — ${placeTr}`,
      originalTitle: `M ${mag.toFixed(1)} - ${p.place}`,
      summaryTr: `USGS sismik ağı tarafından ${depthKm.toFixed(1)} km derinlikte kaydedildi (${statusTr}${p.tsunami ? ', Tsunami uyarısı değerlendiriliyor' : ''}).`,
      category: 'afet',
      severity,
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
      countryIso3: nearest?.iso3 || null,
      countryNameTr: nearest?.nameTr || 'Açık Deniz / Bölgesel',
      locationNameTr: placeTr,
      publishedAt: new Date(p.time).toISOString(),
      sourceDomain: 'earthquake.usgs.gov',
      sourceCountry: nearest?.nameTr || 'Küresel',
      sourceCount: 1,
      sourceScore: p.status === 'reviewed' ? 99 : 93,
      url: p.url || 'https://earthquake.usgs.gov/earthquakes/map/',
      imageUrl: null,
      provider: 'USGS',
      magnitude: mag,
      depthKm,
      reviewStatus: p.status === 'reviewed' ? 'reviewed' : 'automatic',
    });
  }

  console.log(`   -> USGS: ${quakes.length} deprem kaydı işlendi.`);
  return quakes;
}

async function main() {
  fs.mkdirSync(PUBLIC_DATA_DIR, { recursive: true });
  const translationCache = loadTranslationCache();

  let restCountries = [];
  let wikidataMap = new Map();

  try {
    restCountries = await fetchRestCountries();
  } catch (err) {
    console.error('[Hata] REST Countries alınamadı:', err.message);
  }

  try {
    wikidataMap = await fetchWikidataLeaders();
  } catch (err) {
    console.warn('[Uyarı] Wikidata SPARQL zaman aşımı veya hata:', err.message);
  }

  let countriesGeo = null;
  if (restCountries.length > 0) {
    try {
      countriesGeo = await buildCountriesGeoJson(restCountries, wikidataMap);
      fs.writeFileSync(COUNTRIES_PATH, JSON.stringify(countriesGeo), 'utf-8');
      console.log(`[Başarılı] ${countriesGeo.features.length} ülke sınır ve istihbarat verisi yazıldı.`);
    } catch (err) {
      console.error('[Hata] GeoJSON oluşturulamadı:', err.message);
    }
  }

  const countriesList = countriesGeo
    ? countriesGeo.features.map((f) => f.properties)
    : restCountries;
  const countriesByIso3 = new Map(countriesList.map((c) => [c.iso3, c]));

  const [gdeltResult, usgsResult] = await Promise.allSettled([
    fetchGdeltEvents(countriesByIso3, translationCache),
    fetchUsgsEarthquakes(countriesList),
  ]);

  const gdeltEvents = gdeltResult.status === 'fulfilled' ? gdeltResult.value : [];
  const usgsEvents = usgsResult.status === 'fulfilled' ? usgsResult.value : [];

  let combinedEvents = [...gdeltEvents, ...usgsEvents].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  if (combinedEvents.length === 0) {
    if (fs.existsSync(WORLD_INTEL_PATH)) {
      console.warn('[Uyarı] Canlı akış boş döndü; mevcut world-intel.json korunuyor.');
      saveTranslationCache(translationCache);
      return;
    }
    if (fs.existsSync(FALLBACK_PATH)) {
      const fallback = JSON.parse(fs.readFileSync(FALLBACK_PATH, 'utf-8'));
      combinedEvents = fallback.events || [];
      console.warn('[Uyarı] Canlı akış boş döndü, yerleşik fallback veri kullanıldı.');
    }
  }

  const coveredCountries = new Set(combinedEvents.map((e) => e.countryIso3).filter(Boolean));

  const payload = {
    generatedAt: new Date().toISOString(),
    stats: {
      totalEvents: combinedEvents.length,
      gdeltCount: gdeltEvents.length,
      usgsCount: usgsEvents.length,
      countriesCovered: coveredCountries.size,
    },
    events: combinedEvents,
  };

  fs.writeFileSync(WORLD_INTEL_PATH, JSON.stringify(payload, null, 2), 'utf-8');
  saveTranslationCache(translationCache);
  console.log(`[Tamamlandı] ${payload.events.length} olay -> ${path.relative(process.cwd(), WORLD_INTEL_PATH)}`);
}

main().catch((err) => {
  console.error('[Kritik Hata]', err);
  process.exit(1);
});
