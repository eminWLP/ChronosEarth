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
