import { normalizeSourceTimestamp } from '../sourceCachePolicy';
import { sanitizeHttpUrl } from '../urlSanitizer';
import type { IntelEvent } from '../../types/intel';
import { getFiniteCoordinatePairs, hashStableId } from './shared';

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
  geometry?: { type?: string; coordinates?: unknown } | null;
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

export interface GdacsResponse {
  type?: string;
  features?: GdacsFeature[];
}

export interface SwpcAlertItem {
  product_id?: string;
  issue_datetime?: string;
  message?: string;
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
    url: sanitizeHttpUrl(event.link, `https://eonet.gsfc.nasa.gov/api/v3/events/${encodeURIComponent(event.id)}`),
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
  let lng: number | null = null;
  if (hasCoordinates) {
    const firstLng = coordinatePairs[0][0];
    const unwrappedLngs = coordinatePairs.map((point) => firstLng + (((point[0] - firstLng + 540) % 360) - 180));
    const rawMidLng = (Math.min(...unwrappedLngs) + Math.max(...unwrappedLngs)) / 2;
    lng = (((rawMidLng + 540) % 360) - 180);
  }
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
  const canonicalId = sanitizeHttpUrl(id) ? idParts[idParts.length - 1] || id : id;
  const fallbackNwsUrl = `https://api.weather.gov/alerts/${encodeURIComponent(canonicalId)}`;
  const url = sanitizeHttpUrl(feature.id, '') || sanitizeHttpUrl(properties['@id'], fallbackNwsUrl);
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
    EQ: 'Deprem', TC: 'Tropikal siklon', FL: 'Sel', WF: 'Orman yangını', VO: 'Volkanik olay', DR: 'Kuraklık',
  };
  const typeName = eventTypeNames[properties.eventtype] || properties.eventtype;
  const dateInput = properties.todate || properties.datemodified || properties.fromdate;
  const normalizedDateInput = dateInput?.trim().replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})/, '$1T$2');
  const dateWithTimezone =
    normalizedDateInput && !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalizedDateInput)
      ? `${normalizedDateInput}Z`
      : normalizedDateInput;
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
    url: sanitizeHttpUrl(reportUrl, 'https://www.gdacs.org/'),
    provider: 'GDACS',
    locationPrecision: 'approximate',
    sourceName: 'Global Disaster Awareness and Coordination System (GDACS)',
    eventType: typeName,
  };
}

/**
 * NOAA SWPC Uzay Hava Tahmin Merkezi uyarılarını pimsiz sivil olay kaydına dönüştürür.
 * Uzay hava durumu yeryüzünde tekil koordinat taşımadığı için P-03 gereği konum boş tutulur.
 */
export function mapSwpcAlertToIntelEvent(item: SwpcAlertItem): IntelEvent | null {
  const rawDate = item?.issue_datetime?.trim();
  const rawMessage = item?.message?.trim();
  if (!rawDate || !rawMessage) return null;

  const isoCandidate = rawDate.replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}(?:\.\d+)?)$/, '$1T$2Z');
  const publishedAt = normalizeSourceTimestamp(isoCandidate);
  if (!publishedAt) return null;

  const lines = rawMessage.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const headlineLine =
    lines.find((line) => /^(?:WARNING|ALERT|WATCH|SUMMARY|EXTENDED WARNING|CONTINUED ALERT):/i.test(line)) ||
    lines.find((line) => !/^(?:Space Weather Message Code|Serial Number|Issue Time):/i.test(line)) ||
    rawMessage.slice(0, 160);

  const lower = rawMessage.toLocaleLowerCase('en-US');
  const severity =
    /\b(?:g4|g5|s4|s5|r4|r5|extreme|severe)\b/.test(lower)
      ? 'kritik'
      : /\b(?:g2|g3|s2|s3|r2|r3|alert|warning)\b/.test(lower)
        ? 'yuksek'
        : /\bwatch\b/.test(lower)
          ? 'orta'
          : 'dusuk';

  const productId = item.product_id?.trim() || 'SWPC';
  const serialMatch = rawMessage.match(/Serial Number:\s*(\d+)/i);
  const serial = serialMatch?.[1] || hashStableId(`${productId}-${publishedAt}-${headlineLine}`);

  return {
    id: `swpc-${productId}-${serial}`,
    titleTr: `NOAA Uzay Havası (${productId}) — ${headlineLine}`.slice(0, 220),
    originalTitle: headlineLine.slice(0, 220),
    summaryTr: `NOAA Uzay Hava Tahmin Merkezi (SWPC) resmi uyarısı. Küresel uzay hava durumu yeryüzünde nokta koordinatı taşımadığı için haritada pimlenmez. ${lines.slice(0, 6).join(' · ')}`.slice(0, 1200),
    category: 'afet',
    severity,
    lat: null,
    lng: null,
    countryIso3: null,
    countryNameTr: 'Küresel / Uzay Havası',
    locationNameTr: 'Küresel uzay havası · koordinatsız uyarı',
    publishedAt,
    sourceDomain: 'swpc.noaa.gov',
    sourceCountry: 'ABD',
    sourceCount: 1,
    sourceScore: 90,
    url: 'https://www.swpc.noaa.gov/products/alerts-watches-and-warnings',
    provider: 'SWPC',
    locationPrecision: 'unknown',
    sourceName: 'NOAA Space Weather Prediction Center (SWPC)',
    eventType: 'Uzay Hava Durumu',
  };
}
