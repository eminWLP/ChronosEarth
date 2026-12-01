import type { DataSourceHealth, EventCategory, IntelEvent } from '../../types/intel';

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
