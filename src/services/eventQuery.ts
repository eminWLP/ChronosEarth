import { STRATEGIC_CHOKEPOINTS } from '../data/chokepoints';
import { ALL_PROVINCES } from '../data/provinces';
import { GLOBAL_REGIONS } from '../data/regions';
import { formatNumberTr } from './formattersTr';
import type {
  CategoryMeta,
  CountryIntel,
  EventCategory,
  FilterState,
  IntelEvent,
  RegionInfo,
  SearchResultItem,
} from '../types/intel';

export const CATEGORY_META: Record<EventCategory, CategoryMeta> = {
  catisma: {
    id: 'catisma',
    label: 'Çatışma ve Güvenlik',
    shortLabel: 'Çatışma',
    color: '#ff453a',
    glowColor: 'rgba(255, 69, 58, 0.45)',
    iconName: 'crosshair',
    description: 'Askeri hareketlilik, sınır gerilimleri ve güvenlik operasyonları',
  },
  diplomasi: {
    id: 'diplomasi',
    label: 'Diplomasi ve Siyaset',
    shortLabel: 'Diplomasi',
    color: '#0a84ff',
    glowColor: 'rgba(10, 132, 255, 0.45)',
    iconName: 'diplomacy',
    description: 'Zirveler, seçimler, anlaşmalar ve lider açıklamaları',
  },
  ekonomi: {
    id: 'ekonomi',
    label: 'Ekonomi ve Enerji',
    shortLabel: 'Ekonomi',
    color: '#ff9f0a',
    glowColor: 'rgba(255, 159, 10, 0.45)',
    iconName: 'trending',
    description: 'Piyasalar, enerji hatları, yaptırımlar ve ticaret koridorları',
  },
  afet: {
    id: 'afet',
    label: 'Doğal Afet ve Deprem',
    shortLabel: 'Afet',
    color: '#ff375f',
    glowColor: 'rgba(255, 55, 95, 0.45)',
    iconName: 'alert',
    description: 'USGS canlı depremleri, volkanik hareketlilik ve sismik dalgalar',
  },
  teknoloji: {
    id: 'teknoloji',
    label: 'Siber ve Teknoloji',
    shortLabel: 'Teknoloji',
    color: '#bf5af2',
    glowColor: 'rgba(191, 90, 242, 0.45)',
    iconName: 'cpu',
    description: 'Siber tehditler, uydu telemetrisi, yapay zeka ve altyapı',
  },
  gundem: {
    id: 'gundem',
    label: 'Dünya Gündemi',
    shortLabel: 'Gündem',
    color: '#30d158',
    glowColor: 'rgba(48, 209, 88, 0.45)',
    iconName: 'landmark',
    description: 'Küresel toplum, resmi duyurular, diplomasi ve sivil gelişmeler',
  },
};

export function getCategorySvg(iconName: string, color: string = 'currentColor', size: number = 14): string {
  switch (iconName) {
    case 'crosshair':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg>`;
    case 'diplomacy':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;
    case 'trending':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`;
    case 'alert':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
    case 'cpu':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>`;
    case 'landmark':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>`;
    default:
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/></svg>`;
  }
}

export function calcDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function updateRegionsWithLiveEvents(regions: RegionInfo[], events: IntelEvent[]): RegionInfo[] {
  if (!regions || regions.length === 0) return [];
  const safeEvents = events || [];

  return regions.map((reg) => {
    const matchingEvents = safeEvents.filter((ev) => {
      if (ev.lat === null || ev.lng === null) return false;
      const dist = calcDistanceKm(ev.lat, ev.lng, reg.lat, reg.lng);
      return dist <= 280;
    });

    if (matchingEvents.length === 0) {
      return {
        ...reg,
        activeEventsCount: 0,
        eventCategoriesPresent: [],
        latestEventTitle: undefined,
      };
    }

    const presentCategories = Array.from(new Set(matchingEvents.map((e) => e.category)));

    return {
      ...reg,
      activeEventsCount: matchingEvents.length,
      eventCategoriesPresent: presentCategories,
      latestEventTitle: matchingEvents[0]?.titleTr,
    };
  });
}

export function filterEvents(events: IntelEvent[], filters: FilterState): IntelEvent[] {
  const nowMs = Date.now();
  const minEpoch = nowMs - filters.timelineHours * 3600 * 1000;
  const query = filters.searchQuery.trim().toLocaleLowerCase('tr-TR');

  return events.filter((ev) => {
    if (!filters.categories[ev.category]) return false;
    if (ev.provider !== 'SİSTEM' && filters.sources && !filters.sources[ev.provider]) return false;

    if (filters.minSeverity === 'kritik' && ev.severity !== 'kritik') return false;
    if (
      filters.minSeverity === 'yuksek' &&
      ev.severity !== 'kritik' &&
      ev.severity !== 'yuksek'
    ) {
      return false;
    }

    if (filters.sourceScoreFilter === '93plus' && ev.sourceScore < 93) return false;
    if (filters.sourceScoreFilter === '85plus' && ev.sourceScore < 85) return false;

    const evTime = new Date(ev.publishedAt).getTime();
    if (Number.isNaN(evTime) || evTime < minEpoch) return false;

    if (query) {
      const hay = `${ev.titleTr} ${ev.countryNameTr} ${ev.locationNameTr} ${ev.sourceDomain}`.toLocaleLowerCase(
        'tr-TR'
      );
      if (!hay.includes(query)) return false;
    }

    return true;
  });
}

export function searchAll(
  query: string,
  countries: CountryIntel[],
  events: IntelEvent[]
): SearchResultItem[] {
  const q = query.trim().toLocaleLowerCase('tr-TR');
  if (q.length < 2) return [];

  const results: SearchResultItem[] = [];

  for (const c of countries) {
    const nameMatch = c.nameTr.toLocaleLowerCase('tr-TR').includes(q);
    const capitalMatch = c.capitalTr.toLocaleLowerCase('tr-TR').includes(q);
    const isoMatch = c.iso3.toLowerCase() === q || c.iso2.toLowerCase() === q;

    if (nameMatch || capitalMatch || isoMatch) {
      results.push({
        type: 'country',
        id: `country-${c.iso3}`,
        title: c.nameTr,
        subtitle: `Ülke · Başkent: ${c.capitalTr} (${c.regionTr})`,
        lat: c.lat,
        lng: c.lng,
        countryIso3: c.iso3,
        country: c,
      });
    }

    const hosName = c.headOfState?.name || '';
    const hogName = c.headOfGovernment?.name || '';
    if (hosName && hosName.toLocaleLowerCase('tr-TR').includes(q)) {
      results.push({
        type: 'leader',
        id: `leader-hos-${c.iso3}`,
        title: hosName,
        subtitle: `${c.nameTr} · ${c.headOfState?.title}`,
        lat: c.lat,
        lng: c.lng,
        countryIso3: c.iso3,
        country: c,
      });
    } else if (hogName && hogName.toLocaleLowerCase('tr-TR').includes(q)) {
      results.push({
        type: 'leader',
        id: `leader-hog-${c.iso3}`,
        title: hogName,
        subtitle: `${c.nameTr} · ${c.headOfGovernment?.title}`,
        lat: c.lat,
        lng: c.lng,
        countryIso3: c.iso3,
        country: c,
      });
    }
  }

  for (const p of ALL_PROVINCES) {
    if (
      p.name.toLocaleLowerCase('tr-TR').includes(q) ||
      (p.plateCode && p.plateCode === q) ||
      (p.region && p.region.toLocaleLowerCase('tr-TR').includes(q))
    ) {
      const country = countries.find((c) => c.iso3 === p.countryIso3);
      results.push({
        type: 'province',
        id: `province-${p.id}`,
        title: p.plateCode ? `${p.plateCode} - ${p.name}` : p.name,
        subtitle: `İl / Şehir · ${country?.nameTr || p.countryIso3}${p.population ? ` (Nüfus: ${formatNumberTr(p.population)})` : ''}`,
        lat: p.lat,
        lng: p.lng,
        altitude: p.altitude || 0.85,
        countryIso3: p.countryIso3,
        country,
        province: p,
      });
    }
  }

  for (const [cIso, regList] of Object.entries(GLOBAL_REGIONS)) {
    const country = countries.find((c) => c.iso3 === cIso);
    for (const reg of regList) {
      if (
        reg.name.toLocaleLowerCase('tr-TR').includes(q) ||
        reg.centerCity.toLocaleLowerCase('tr-TR').includes(q)
      ) {
        results.push({
          type: 'region',
          id: `region-${reg.id}`,
          title: reg.name,
          subtitle: `Sabit harita referansı · ${country?.nameTr || cIso} (Merkez: ${reg.centerCity})`,
          lat: reg.lat,
          lng: reg.lng,
          altitude: 0.95,
          countryIso3: cIso,
          country,
          region: reg,
        });
      }
    }
  }

  for (const ch of STRATEGIC_CHOKEPOINTS) {
    if (
      ch.name.toLocaleLowerCase('tr-TR').includes(q) ||
      ch.region.toLocaleLowerCase('tr-TR').includes(q)
    ) {
      results.push({
        type: 'chokepoint',
        id: `choke-${ch.id}`,
        title: ch.name,
        subtitle: `Stratejik Deniz Geçidi · ${ch.region}`,
        lat: ch.lat,
        lng: ch.lng,
        altitude: 0.95,
        chokepoint: ch,
      });
    }
  }

  for (const ev of events) {
    if (
      ev.titleTr.toLocaleLowerCase('tr-TR').includes(q) ||
      ev.locationNameTr.toLocaleLowerCase('tr-TR').includes(q)
    ) {
      const catMeta = CATEGORY_META[ev.category] || CATEGORY_META.gundem;
      results.push({
        type: 'event',
        id: ev.id,
        title: ev.titleTr,
        subtitle: `${catMeta.shortLabel} · ${ev.countryNameTr}`,
        lat: ev.lat,
        lng: ev.lng,
        event: ev,
      });
    }
  }

  return results.slice(0, 14);
}

/**
 * Seçili ülkenin adı yalnızca haber başlığında geçen (konumu doğrulanmamış) GDELT kayıtlarını bulur.
 * P-03 gereği bu kayıtlar asla konumlu olay sayacına veya harita pimine eklenmez.
 */
export function findCountryMentionedNews(
  events: IntelEvent[],
  country: Pick<CountryIntel, 'nameEn' | 'nameTr'>
): IntelEvent[] {
  const names = [country.nameEn, country.nameTr]
    .map((n) => n.trim())
    .filter((n) => n.length >= 4);
  if (names.length === 0) return [];

  const matchers = names.map((name) => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^\\p{L}])${escaped}(?:$|[^\\p{L}])`, 'iu');
  });

  return events.filter((ev) => {
    if (ev.provider !== 'GDELT' || ev.countryIso3 !== null) return false;
    const hay = `${ev.originalTitle || ''} ${ev.titleTr || ''}`;
    return matchers.some((rx) => rx.test(hay));
  });
}
