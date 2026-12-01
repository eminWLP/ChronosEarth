import { normalizeSourceTimestamp } from '../sourceCachePolicy';
import { getPublisherSourceScore } from '../sourceScore';
import { sanitizeHttpUrl } from '../urlSanitizer';
import type { EventCategory, IntelEvent } from '../../types/intel';
import { classifyLiveHeadline, getGdeltLocationEvidence, hashStableId } from './shared';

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

export function mapGdeltArticleToIntelEvent<T extends { nameEn: string; nameTr: string }>(
  art: NonNullable<GdeltDocResponse['articles']>[number],
  countries: T[]
): IntelEvent | null {
  const safeUrl = sanitizeHttpUrl(art?.url);
  if (!safeUrl || !art?.title) return null;
  const publishedAt = parseClientGdeltDate(art.seendate);
  if (!publishedAt) return null;
  const title = art.title.trim();
  const locationEvidence = getGdeltLocationEvidence(title, countries);
  const category = classifyLiveHeadline(title, art.themes || '');

  return {
    id: `gdelt-live-${hashStableId(safeUrl)}`,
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
    url: safeUrl,
    imageUrl: sanitizeHttpUrl(art.socialimage) || null,
    provider: 'GDELT',
    locationPrecision: locationEvidence.locationPrecision,
  };
}

export interface WikimediaNewsLink {
  titles?: { normalized?: string };
  timestamp?: string;
  extract?: string;
  thumbnail?: { source?: string };
  content_urls?: { desktop?: { page?: string } };
}

export interface WikimediaNewsItem {
  story?: string;
  links?: WikimediaNewsLink[];
}

export interface WikimediaFeaturedResponse {
  news?: WikimediaNewsItem[];
}

export function stripHtmlToText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mapWikimediaNewsItemToIntelEvent(
  item: WikimediaNewsItem,
  fallbackIsoDate: string
): IntelEvent | null {
  const storyText = stripHtmlToText(item?.story || '');
  if (!storyText) return null;

  const firstLink = Array.isArray(item.links) ? item.links[0] : undefined;
  const pageUrl = sanitizeHttpUrl(
    firstLink?.content_urls?.desktop?.page,
    'https://en.wikipedia.org/wiki/Portal:Current_events'
  );
  const publishedAt =
    normalizeSourceTimestamp(firstLink?.timestamp) || normalizeSourceTimestamp(fallbackIsoDate);
  if (!publishedAt) return null;

  const category = classifyLiveHeadline(storyText, firstLink?.extract || '');
  const severity = category === 'catisma' || category === 'afet' ? 'yuksek' : 'orta';
  const extract = firstLink?.extract?.trim();

  return {
    id: `wikimedia-${hashStableId(storyText)}`,
    titleTr: `${CATEGORY_SHORT_LABELS[category]} — ${storyText}`.slice(0, 220),
    originalTitle: storyText.slice(0, 220),
    summaryTr: [
      'Wikimedia Güncel Olaylar (CC BY-SA 4.0) editöryal özeti; haber metni küre koordinatı taşımaz.',
      extract ? extract.slice(0, 420) : '',
    ]
      .filter(Boolean)
      .join(' ')
      .slice(0, 1200),
    category,
    severity,
    lat: null,
    lng: null,
    countryIso3: null,
    countryNameTr: 'Küresel / Konumsuz',
    locationNameTr: 'Wikimedia güncel olay · koordinatsız',
    publishedAt,
    sourceDomain: 'en.wikipedia.org',
    sourceCountry: 'Küresel',
    sourceName: 'Wikimedia REST Featured (CC BY-SA 4.0)',
    sourceCount: 1,
    sourceScore: 88,
    url: pageUrl,
    imageUrl: sanitizeHttpUrl(firstLink?.thumbnail?.source) || null,
    provider: 'WIKIMEDIA',
    locationPrecision: 'unknown',
  };
}
