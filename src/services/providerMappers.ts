import { normalizeSourceTimestamp } from './sourceCachePolicy';
import type { DataSourceHealth, EventCategory, IntelEvent } from '../types/intel';

export interface UsgsGeoJson {
  features: Array<{
    id: string;
    geometry: { coordinates: [number, number, number] };
    properties: {
      mag: number;
      place: string;
      time: number;
      status: string;
      tsunami: number;
      url: string;
    };
  }>;
}

export interface GdeltDocResponse {
  articles?: Array<{
    url?: string;
    title?: string;
    seendate?: string;
    socialimage?: string;
    domain?: string;
    sourcecountry?: string;
    tone?: number;
    themes?: string;
  }>;
}

export interface EonetResponse {
  events?: Array<{
    id?: string;
    title?: string;
    link?: string;
    categories?: Array<{ title?: string }>;
    geometry?: Array<{ date?: string; type?: string; coordinates?: number[] }>;
  }>;
}

export interface NwsAlertFeature {
  id?: string;
  properties?: {
    '@id'?: string;
    id?: string;
    event?: string;
    headline?: string | null;
    description?: string | null;
    instruction?: string | null;
    areaDesc?: string;
    severity?: string;
    certainty?: string;
    urgency?: string;
    status?: string;
    messageType?: string;
    sent?: string;
    effective?: string | null;
    onset?: string | null;
    expires?: string | null;
    ends?: string | null;
  };
  geometry?: {
    type?: string;
    coordinates?: unknown;
  } | null;
}

export interface NwsAlertsResponse {
  features?: NwsAlertFeature[];
}

export interface GdacsFeature {
  geometry?: { type?: string; coordinates?: unknown } | null;
  properties?: {
    eventtype?: string;
    eventid?: number | string;
    episodeid?: number | string;
    name?: string;
    description?: string;
    alertlevel?: string;
    alertscore?: number;
    iscurrent?: string | boolean;
    country?: string;
    fromdate?: string;
    todate?: string;
    datemodified?: string;
    url?: { report?: string; details?: string };
    severitydata?: { severitytext?: string; severityunit?: string; severity?: number };
  };
}

export interface EmscFeature {
  id?: string;
  geometry?: { type?: string; coordinates?: [number, number, number?] };
  properties?: {
    source_id?: string;
    source_catalog?: string;
    time?: string;
    lastupdate?: string;
    flynn_region?: string;
    lat?: number;
    lon?: number;
    depth?: number;
    mag?: number;
    magtype?: string;
    auth?: string;
    unid?: string;
  };
}

export interface EmscGeoJson {
  type?: string;
  features?: EmscFeature[];
}

export interface GdacsResponse {
  type?: string;
  features?: GdacsFeature[];
}

const HIGH_REPUTATION_DOMAINS = [
  'reuters.com',
  'apnews.com',
  'bbc.com',
  'bbc.co.uk',
  'aljazeera.com',
  'dw.com',
  'france24.com',
  'theguardian.com',
  'bloomberg.com',
  'ft.com',
];

export function getPublisherSourceScore(domain: string): number {
  const host = domain
    .trim()
    .toLocaleLowerCase('en-US')
    .replace(/^[a-z]+:\/\//, '')
    .split(/[/:?#]/, 1)[0]
    .replace(/\.$/, '');
  if (HIGH_REPUTATION_DOMAINS.some((trustedDomain) => host === trustedDomain || host.endsWith(`.${trustedDomain}`))) {
    return 94;
  }
  if (/\.(gov|edu|org|int)$/.test(host)) return 90;
  return 75;
}

export function classifyLiveHeadline(title: string, themes = ''): EventCategory {
  const text = `${title} ${themes}`.toLocaleLowerCase('en-US');
  if (/\b(earthquake|wildfire|flood|hurricane|cyclone|volcano|tsunami|eruption)\b/.test(text)) return 'afet';
  if (/\b(cyberattack|ransomware|malware|hackers?|data breach|vulnerability)\b/.test(text)) return 'teknoloji';
  if (/\b(strike|airstrike|missile|troops|military|war|clash|attack|killed|ceasefire|invasion)\b/.test(text)) {
    return 'catisma';
  }
  if (/\b(sanction|oil|bank|trade|market|inflation|tariff|energy)\b/.test(text)) return 'ekonomi';
  if (/\b(summit|diplomatic|treaty|election|parliament|foreign minister|negotiation)\b/.test(text)) return 'diplomasi';
  return 'gundem';
}

export function findMentionedCountry<T extends { nameEn: string }>(title: string, countries: T[]): T | null {
  const text = title.toLocaleLowerCase('en-US');
  return (
    countries
      .filter((country) => country.nameEn.length >= 4)
      .sort((a, b) => b.nameEn.length - a.nameEn.length)
      .find((country) => {
        const escapedName = country.nameEn.toLocaleLowerCase('en-US').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(?:^|[^a-z])${escapedName}(?:$|[^a-z])`, 'i').test(text);
      }) || null
  );
}

export function getGdeltLocationEvidence<T extends { nameEn: string; nameTr: string }>(
  title: string,
  countries: T[]
) {
  const mentionedCountry = findMentionedCountry(title, countries);
  return {
    countryIso3: null,
    countryNameTr: 'Konum belirlenmedi',
    locationNameTr: 'Konum belirlenmedi',
    locationPrecision: mentionedCountry ? ('title-mention' as const) : ('unknown' as const),
    mentionNote: mentionedCountry
      ? `Başlıkta ${mentionedCountry.nameTr} anılıyor; olayın konumu doğrulanmış değildir.`
      : 'Başlıktan olay konumu çıkarılamadı.',
  };
}

export function clientTranslateUsgsPlace(place: string): string {
  const dirMap: Record<string, string> = {
    N: 'kuzeyinde',
    NNE: 'kuzey-kuzeydoğusunda',
    NE: 'kuzeydoğusunda',
    ENE: 'doğu-kuzeydoğusunda',
    E: 'doğusunda',
    ESE: 'doğu-güneydoğusunda',
    SE: 'güneydoğusunda',
    SSE: 'güney-güneydoğusunda',
    S: 'güneyinde',
    SSW: 'güney-güneybatısında',
    SW: 'güneybatısında',
    WSW: 'batı-güneybatısında',
    W: 'batısında',
    WNW: 'batı-kuzeybatısında',
    NW: 'kuzeybatısında',
    NNW: 'kuzey-kuzeybatısında',
  };
  const m = (place || '').match(/^(\d+(?:\.\d+)?)\s*km\s+([NSEW]{1,3})\s+of\s+(.+)$/i);
  if (!m) return place || 'Küresel Sismik Bölge';
  const [, km, dir, target] = m;
  return `${target} — ${km} km ${dirMap[dir.toUpperCase()] || 'yakınında'}`;
}

export function getFiniteCoordinatePairs(value: unknown): Array<[number, number]> {
  if (!Array.isArray(value)) return [];
  if (value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
    const [lng, lat] = value;
    return Number.isFinite(lng) && Number.isFinite(lat) && Math.abs(lng) <= 180 && Math.abs(lat) <= 90
      ? [[lng, lat]]
      : [];
  }
  return value.flatMap(getFiniteCoordinatePairs);
}

export function mapEonetEventToIntelEvent(
  event: NonNullable<EonetResponse['events']>[number]
): IntelEvent | null {
  if (!event?.id || !event.title || !Array.isArray(event.geometry)) return null;
  const point = [...event.geometry]
    .reverse()
    .find(
      (entry) =>
        (entry?.type === 'Point' || !entry?.type) &&
        Array.isArray(entry.coordinates) &&
        entry.coordinates.length >= 2 &&
        Number.isFinite(entry.coordinates[0]) &&
        Number.isFinite(entry.coordinates[1]) &&
        Math.abs(entry.coordinates[0]!) <= 180 &&
        Math.abs(entry.coordinates[1]!) <= 90
    );
  if (!point?.coordinates) return null;
  const lng = point.coordinates[0]!;
  const lat = point.coordinates[1]!;
  const publishedAt = normalizeSourceTimestamp(point.date);
  if (!publishedAt) return null;

  const categoryName = event.categories?.[0]?.title || 'Doğal Olay';
  const eventName = `${categoryName} ${event.title}`.toLocaleLowerCase('en-US');
  const severity = /volcano|eruption|wildfire|cyclone|hurricane|typhoon|tsunami/.test(eventName)
    ? 'yuksek'
    : /earthquake|flood|storm|drought|dust/.test(eventName)
      ? 'orta'
      : 'dusuk';

  return {
    id: `eonet-${event.id}`,
    titleTr: `NASA EONET: ${event.title}`,
    originalTitle: event.title,
    summaryTr: `NASA EONET açık afet kataloğunda ${categoryName} olarak listeleniyor. Kaynak olayı bağımsız olarak doğrulanmış sayılmaz.`,
    category: 'afet',
    severity,
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
    countryIso3: null,
    countryNameTr: 'Küresel / bölgesel',
    locationNameTr: `${lat.toFixed(2)}, ${lng.toFixed(2)}`,
    publishedAt,
    sourceDomain: 'eonet.gsfc.nasa.gov',
    sourceCountry: 'Küresel',
    sourceCount: 1,
    sourceScore: 90,
    url: event.link || `https://eonet.gsfc.nasa.gov/api/v3/events/${encodeURIComponent(event.id)}`,
    provider: 'EONET',
    locationPrecision: 'exact',
    eventType: categoryName,
  };
}

export function mapNwsAlertToIntelEvent(feature: NwsAlertFeature): IntelEvent | null {
  const properties = feature.properties;
  const eventName = properties?.event?.trim();
  const id = properties?.id || feature.id || properties?.['@id'];
  if (!properties || !id || !eventName) return null;

  const coordinatePairs = getFiniteCoordinatePairs(feature.geometry?.coordinates);
  const hasCoordinates = coordinatePairs.length > 0;
  const lat = hasCoordinates
    ? (Math.min(...coordinatePairs.map((point) => point[1])) + Math.max(...coordinatePairs.map((point) => point[1]))) / 2
    : null;
  const lng = hasCoordinates
    ? (Math.min(...coordinatePairs.map((point) => point[0])) + Math.max(...coordinatePairs.map((point) => point[0]))) / 2
    : null;
  const severity =
    properties.severity === 'Extreme'
      ? 'kritik'
      : properties.severity === 'Severe'
        ? 'yuksek'
        : properties.severity === 'Moderate'
          ? 'orta'
          : 'dusuk';
  const area = properties.areaDesc?.trim();
  const headline = properties.headline?.trim();
  const title = headline || (area ? `${eventName} — ${area}` : eventName);
  const stamp = [properties.effective, properties.sent, properties.onset].find(
    (value) => value && !Number.isNaN(Date.parse(value))
  );
  const timestamp = normalizeSourceTimestamp(stamp);
  if (!timestamp) return null;
  const idParts = id.split('/').filter(Boolean);
  const canonicalId = id.startsWith('http') ? idParts[idParts.length - 1] || id : id;
  const url = feature.id?.startsWith('http')
    ? feature.id
    : properties['@id']?.startsWith('http')
      ? properties['@id']
      : `https://api.weather.gov/alerts/${encodeURIComponent(canonicalId)}`;
  const statusText = [properties.urgency, properties.certainty].filter(Boolean).join(' · ');
  const timingText =
    properties.ends || properties.expires ? ` Geçerlilik sonu: ${properties.ends || properties.expires}.` : '';
  const body = properties.description?.trim();
  const instruction = properties.instruction?.trim();

  return {
    id: `nws-${canonicalId}`,
    titleTr: `NWS Uyarısı — ${title}`.slice(0, 220),
    originalTitle: `${eventName}: ${title}`.slice(0, 220),
    summaryTr: [
      `ABD Ulusal Hava Servisi aktif kamu uyarısı${area ? ` · Etkilenen alan: ${area}` : ''}${statusText ? ` · ${statusText}` : ''}.`,
      hasCoordinates
        ? 'Harita noktası uyarı geometrisinin yaklaşık merkezidir; doğrulanmış olay yeri değildir.'
        : 'Kaynak koordinat sağlamadı; harita noktası gösterilmez.',
      body,
      instruction ? `Talimat: ${instruction}` : '',
      timingText,
    ]
      .filter(Boolean)
      .join(' ')
      .slice(0, 1200),
    category: 'afet',
    severity,
    lat: lat === null ? null : Number(lat.toFixed(4)),
    lng: lng === null ? null : Number(lng.toFixed(4)),
    countryIso3: null,
    countryNameTr: 'ABD NWS uyarı alanı',
    locationNameTr: hasCoordinates
      ? `${lat!.toFixed(2)}, ${lng!.toFixed(2)} · uyarı alanı merkezi (yaklaşık)`
      : area || 'Konum belirtilmedi · koordinatsız uyarı',
    publishedAt: timestamp,
    sourceDomain: 'api.weather.gov',
    sourceCountry: 'ABD',
    sourceCount: 1,
    sourceScore: 95,
    url,
    provider: 'NWS',
    locationPrecision: hasCoordinates ? 'approximate' : 'unknown',
    sourceName: 'ABD Ulusal Hava Servisi (NWS)',
    eventType: eventName,
  };
}

export function mergeEventsForRefreshedProviders(
  currentEvents: IntelEvent[],
  refreshedEvents: IntelEvent[],
  refreshedProviders: Set<DataSourceHealth['id']>
): IntelEvent[] {
  const eventsById = new Map<string, IntelEvent>();
  for (const event of currentEvents) {
    if (event.provider === 'SİSTEM' || !refreshedProviders.has(event.provider)) {
      eventsById.set(event.id, event);
    }
  }
  for (const event of refreshedEvents) eventsById.set(event.id, event);
  return Array.from(eventsById.values())
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 1000);
}

export function mapGdacsFeatureToIntelEvent(feature: GdacsFeature): IntelEvent | null {
  const properties = feature.properties;
  if (!properties?.eventid || !properties.eventtype || !properties.name || feature.geometry?.type !== 'Point') {
    return null;
  }
  const coordinates = getFiniteCoordinatePairs(feature.geometry.coordinates);
  if (coordinates.length !== 1) return null;
  const [lng, lat] = coordinates[0];
  const alertLevel = properties.alertlevel?.toLocaleLowerCase('en-US');
  const severity = alertLevel === 'red' ? 'kritik' : alertLevel === 'orange' ? 'yuksek' : 'dusuk';
  const eventTypeNames: Record<string, string> = {
    EQ: 'Deprem',
    TC: 'Tropikal siklon',
    FL: 'Sel',
    WF: 'Orman yangını',
    VO: 'Volkanik olay',
    DR: 'Kuraklık',
  };
  const typeName = eventTypeNames[properties.eventtype] || properties.eventtype;
  const dateInput = properties.todate || properties.datemodified || properties.fromdate;
  const dateWithTimezone = dateInput && !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(dateInput) ? `${dateInput}Z` : dateInput;
  const parsedDate = dateWithTimezone ? Date.parse(dateWithTimezone) : Number.NaN;
  const publishedAt = Number.isFinite(parsedDate) ? new Date(parsedDate).toISOString() : null;
  if (!publishedAt) return null;
  const levelLabel = properties.alertlevel || 'Unknown';
  const severityText = properties.severitydata?.severitytext;
  const countryArea = properties.country?.trim();
  const current = properties.iscurrent === true || properties.iscurrent === 'true';
  const reportUrl = properties.url?.report || properties.url?.details;

  return {
    id: `gdacs-${properties.eventtype}-${properties.eventid}-${properties.episodeid || '0'}`,
    titleTr: `GDACS ${typeName} Uyarısı — ${properties.name}`.slice(0, 220),
    originalTitle: properties.name,
    summaryTr: [
      `GDACS küresel afet erken uyarı akışında ${levelLabel} düzeyinde ${current ? 'aktif' : 'izlenen'} kayıt. Kaynağın alarmı tek başına afetin bağımsız doğrulaması değildir.`,
      severityText ? `Etki özeti: ${severityText}.` : '',
      'Harita koordinatı kaynak merkez/temsil noktasıdır; kesin olay sınırı veya doğrulanmış olay noktası olarak yorumlanmamalıdır.',
    ]
      .filter(Boolean)
      .join(' ')
      .slice(0, 1200),
    category: 'afet',
    severity,
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
    countryIso3: null,
    countryNameTr: countryArea || 'Küresel / bölgesel',
    locationNameTr: `${countryArea ? `${countryArea} · ` : ''}${lat.toFixed(2)}, ${lng.toFixed(2)} · yaklaşık kaynak noktası`,
    publishedAt,
    sourceDomain: 'gdacs.org',
    sourceCountry: 'Küresel',
    sourceCount: 1,
    sourceScore: 90,
    url: reportUrl || 'https://www.gdacs.org/',
    provider: 'GDACS',
    locationPrecision: 'approximate',
    sourceName: 'Global Disaster Awareness and Coordination System (GDACS)',
    eventType: typeName,
  };
}

export function parseClientGdeltDate(seendate?: string): string | null {
  if (!seendate) return null;
  const m = seendate.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (m) return normalizeSourceTimestamp(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`);
  return normalizeSourceTimestamp(seendate);
}

const CATEGORY_SHORT_LABELS: Record<EventCategory, string> = {
  catisma: 'Çatışma',
  diplomasi: 'Diplomasi',
  ekonomi: 'Ekonomi',
  afet: 'Afet',
  teknoloji: 'Teknoloji',
  gundem: 'Gündem',
};

/**
 * URL veya metin girdisinden deterministik 64-bit benzeri FNV-1a kimlik üretir.
 * Deprecated `unescape` / `btoa` kısaltma çakışmalarını önler.
 */
export function hashStableId(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export interface NearestCountryMatch {
  iso3: string;
  nameTr: string;
}

export function mapUsgsFeatureToIntelEvent(
  feature: NonNullable<UsgsGeoJson['features']>[number],
  findNearestCountry: (lat: number, lng: number) => NearestCountryMatch | null
): IntelEvent | null {
  if (feature?.properties?.mag == null || !Array.isArray(feature?.geometry?.coordinates)) return null;
  const [lng, lat, depthKm] = feature.geometry.coordinates;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const mag = Number(feature.properties.mag);
  if (!Number.isFinite(mag)) return null;
  const eventDate = new Date(feature.properties.time);
  const publishedAt = Number.isFinite(feature.properties.time) && Number.isFinite(eventDate.getTime())
    ? eventDate.toISOString()
    : null;
  if (!publishedAt) return null;

  const nearest = findNearestCountry(lat, lng);
  const placeTr = clientTranslateUsgsPlace(feature.properties.place);
  const severity =
    mag >= 6.0 ? 'kritik' : mag >= 4.8 ? 'yuksek' : mag >= 3.8 ? 'orta' : 'dusuk';
  const reviewStatus = feature.properties.status === 'reviewed' ? 'reviewed' : 'automatic';
  const depth = Number.isFinite(Number(depthKm)) ? Number(Number(depthKm).toFixed(1)) : 0;

  return {
    id: `usgs-${feature.id}`,
    titleTr: `${mag.toFixed(1)} Büyüklüğünde Deprem — ${placeTr}`,
    originalTitle: `M ${mag.toFixed(1)} - ${feature.properties.place}`,
    summaryTr: `USGS canlı sismik akışı tarafından ${depth.toFixed(1)} km derinlikte tespit edildi (${reviewStatus === 'reviewed' ? 'Uzman onaylı' : 'Otomatik çözüm'}).`,
    category: 'afet',
    severity,
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
    countryIso3: nearest?.iso3 || null,
    countryNameTr: nearest?.nameTr || 'Açık Deniz / Bölgesel',
    locationNameTr: placeTr,
    publishedAt,
    sourceDomain: 'earthquake.usgs.gov',
    sourceCountry: 'Küresel',
    sourceCount: 1,
    sourceScore: reviewStatus === 'reviewed' ? 99 : 93,
    url: feature.properties.url || 'https://earthquake.usgs.gov/earthquakes/map/',
    provider: 'USGS',
    magnitude: mag,
    depthKm: depth,
    reviewStatus,
    locationPrecision: 'exact',
  };
}

export function mapEmscFeatureToIntelEvent(
  feature: EmscFeature,
  findNearestCountry: (lat: number, lng: number) => NearestCountryMatch | null
): IntelEvent | null {
  const properties = feature?.properties;
  const coords = feature?.geometry?.coordinates;
  const mag = Number(properties?.mag);
  const lng = Array.isArray(coords) ? Number(coords[0]) : Number(properties?.lon);
  const lat = Array.isArray(coords) ? Number(coords[1]) : Number(properties?.lat);
  const rawDepth = Array.isArray(coords) && coords[2] !== undefined
    ? Math.abs(Number(coords[2]))
    : Number(properties?.depth ?? 0);

  if (
    !properties ||
    !Number.isFinite(mag) ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return null;
  }

  const publishedAt = normalizeSourceTimestamp(properties.time || properties.lastupdate);
  if (!publishedAt) return null;

  const regionLabel = properties.flynn_region?.trim() || `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
  const nearest = findNearestCountry(lat, lng);
  const severity =
    mag >= 6.0 ? 'kritik' : mag >= 4.8 ? 'yuksek' : mag >= 3.8 ? 'orta' : 'dusuk';
  const depth = Number.isFinite(rawDepth) ? Number(rawDepth.toFixed(1)) : 0;
  const unid = properties.unid || feature.id || properties.source_id || hashStableId(`${publishedAt}-${lat}-${lng}-${mag}`);
  const authority = properties.auth?.trim() || properties.source_catalog || 'EMSC-RTS';

  return {
    id: `emsc-${unid}`,
    titleTr: `${mag.toFixed(1)} Büyüklüğünde Deprem — ${regionLabel}`,
    originalTitle: `M ${mag.toFixed(1)} - ${regionLabel}`,
    summaryTr: `EMSC SeismicPortal (${authority}) tarafından ${depth.toFixed(1)} km derinlikte bildirildi. Kaynak: EMSC-CSEM SeismicPortal (CC BY 4.0).`,
    category: 'afet',
    severity,
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
    countryIso3: nearest?.iso3 || null,
    countryNameTr: nearest?.nameTr || 'Açık Deniz / Bölgesel',
    locationNameTr: regionLabel,
    publishedAt,
    sourceDomain: 'seismicportal.eu',
    sourceCountry: 'Avrupa-Akdeniz',
    sourceName: 'EMSC-CSEM SeismicPortal (CC BY 4.0)',
    sourceCount: 1,
    sourceScore: 95,
    url: `https://www.seismicportal.eu/eventdetails.html?unid=${encodeURIComponent(unid)}`,
    provider: 'EMSC',
    magnitude: mag,
    depthKm: depth,
    reviewStatus: 'automatic',
    locationPrecision: 'exact',
  };
}

function approxKmBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (((lng2 - lng1 + 540) % 360) - 180) * toRad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * USGS ve EMSC aynı sismik olayı bildirdiğinde (<=180 sn, <=50 km, <=0.5 mag)
 * haritada çift pim oluşmasını önlemek için USGS birincil kaydını koruyup eşleşen EMSC kaydını eler.
 */
export function deduplicateSeismicEvents(
  usgsEvents: IntelEvent[],
  emscEvents: IntelEvent[]
): IntelEvent[] {
  if (usgsEvents.length === 0) return emscEvents;
  return emscEvents.filter((emsc) => {
    if (emsc.lat === null || emsc.lng === null) return true;
    const emscTime = Date.parse(emsc.publishedAt);
    const emscMag = emsc.magnitude ?? 0;

    return !usgsEvents.some((usgs) => {
      if (usgs.lat === null || usgs.lng === null) return false;
      const usgsTime = Date.parse(usgs.publishedAt);
      if (!Number.isFinite(usgsTime) || !Number.isFinite(emscTime)) return false;
      if (Math.abs(emscTime - usgsTime) > 180_000) return false;
      if (Math.abs(emscMag - (usgs.magnitude ?? 0)) > 0.5) return false;
      return approxKmBetween(emsc.lat!, emsc.lng!, usgs.lat, usgs.lng) <= 50;
    });
  });
}

export function mapGdeltArticleToIntelEvent<T extends { nameEn: string; nameTr: string }>(
  art: NonNullable<GdeltDocResponse['articles']>[number],
  countries: T[]
): IntelEvent | null {
  if (!art?.url || !art?.title) return null;
  const publishedAt = parseClientGdeltDate(art.seendate);
  if (!publishedAt) return null;
  const title = art.title.trim();
  const locationEvidence = getGdeltLocationEvidence(title, countries);
  const category = classifyLiveHeadline(title, art.themes || '');

  return {
    id: `gdelt-live-${hashStableId(art.url)}`,
    titleTr: `${CATEGORY_SHORT_LABELS[category]} — ${title}`,
    originalTitle: title,
    summaryTr: `GDELT haber dizininde listeleniyor (${art.domain || 'uluslararası medya'}). ${locationEvidence.mentionNote} Yayıncı ülkesi olay konumu sayılmaz.`,
    category,
    severity: category === 'catisma' ? 'yuksek' : 'orta',
    lat: null,
    lng: null,
    countryIso3: locationEvidence.countryIso3,
    countryNameTr: locationEvidence.countryNameTr,
    locationNameTr: locationEvidence.locationNameTr,
    publishedAt,
    sourceDomain: art.domain || 'gdeltproject.org',
    sourceCountry: art.sourcecountry || 'Bilinmiyor',
    sourceName: art.domain || 'GDELT',
    sourceCount: 1,
    sourceScore: getPublisherSourceScore(art.domain || ''),
    url: art.url,
    imageUrl: art.socialimage || null,
    provider: 'GDELT',
    locationPrecision: locationEvidence.locationPrecision,
  };
}
