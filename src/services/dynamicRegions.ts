import type { ProvinceFeature, ProvinceInfo, RegionInfo } from '../types/intel';

export function provinceFeaturesToInfo(features: ProvinceFeature[]): ProvinceInfo[] {
  return features.map((feat) => ({
    id: feat.id,
    plateCode: feat.properties.plateCode,
    name: feat.properties.name,
    countryIso3: feat.properties.countryIso3,
    lat: feat.properties.lat,
    lng: feat.properties.lng,
    population: feat.properties.population,
    region: feat.properties.region,
  }));
}

function classifyQuadrant(
  lat: number,
  lng: number,
  centerLat: number,
  centerLng: number,
  latSpan: number,
  lngSpan: number
): string {
  const dLat = lat - centerLat;
  const dLng = (((lng - centerLng + 540) % 360) - 180);
  const centralLatThreshold = Math.max(0.25, latSpan * 0.18);
  const centralLngThreshold = Math.max(0.25, lngSpan * 0.18);

  if (Math.abs(dLat) <= centralLatThreshold && Math.abs(dLng) <= centralLngThreshold) {
    return 'Merkez Bölge';
  }
  if (Math.abs(dLat) >= Math.abs(dLng)) {
    return dLat >= 0 ? 'Kuzey Bölgesi' : 'Güney Bölgesi';
  }
  return dLng >= 0 ? 'Doğu Bölgesi' : 'Batı Bölgesi';
}

/**
 * Yüklenen canlı idari sınır (ADM1) özelliklerinden ülke için dinamik coğrafi bölgeler türetir.
 * Sabit listelere bağlı kalmadan değişen sınır ve idari birimlere uyum sağlar.
 */
export function deriveRegionsFromProvinces(
  countryIso3: string,
  provinces: ProvinceInfo[]
): RegionInfo[] {
  if (!provinces || provinces.length === 0) return [];

  const iso = countryIso3.toUpperCase();
  const hasExplicitRegions = provinces.some((p) => Boolean(p.region && p.region.trim()));

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const p of provinces) {
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lng)) continue;
    minLat = Math.min(minLat, p.lat);
    maxLat = Math.max(maxLat, p.lat);
    minLng = Math.min(minLng, p.lng);
    maxLng = Math.max(maxLng, p.lng);
  }
  const centerLat = Number.isFinite(minLat) ? (minLat + maxLat) / 2 : 0;
  const centerLng = Number.isFinite(minLng) ? (minLng + maxLng) / 2 : 0;
  const latSpan = Number.isFinite(minLat) ? maxLat - minLat : 0;
  const lngSpan = Number.isFinite(minLng) ? maxLng - minLng : 0;

  const groups = new Map<string, ProvinceInfo[]>();
  for (const prov of provinces) {
    const label = hasExplicitRegions
      ? (prov.region?.trim() || 'Diğer Bölgeler')
      : provinces.length <= 3
        ? 'Ulusal İdari Alan'
        : classifyQuadrant(prov.lat, prov.lng, centerLat, centerLng, latSpan, lngSpan);
    const list = groups.get(label) || [];
    list.push(prov);
    groups.set(label, list);
  }

  const regions: RegionInfo[] = [];
  for (const [label, items] of groups.entries()) {
    let sumLat = 0;
    let sumLng = 0;
    let validCount = 0;
    for (const item of items) {
      if (Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
        sumLat += item.lat;
        sumLng += item.lng;
        validCount++;
      }
    }
    const rLat = validCount > 0 ? Number((sumLat / validCount).toFixed(4)) : 0;
    const rLng = validCount > 0 ? Number((sumLng / validCount).toFixed(4)) : 0;
    const representative = [...items].sort((a, b) => (b.population || 0) - (a.population || 0))[0];
    const slug = label
      .toLocaleLowerCase('tr-TR')
      .replace(/[^a-z0-9ğüşıöç]+/gi, '-')
      .replace(/^-|-$/g, '');

    regions.push({
      id: `${iso.toLowerCase()}-${slug || 'bolge'}`,
      name: label,
      shortName: label.replace(/\s+Bölgesi$/i, ''),
      countryIso3: iso,
      centerCity: representative?.name || label,
      provincesList: items.map((i) => i.name),
      lat: rLat,
      lng: rLng,
      activeEventsCount: 0,
    });
  }

  return regions.sort((a, b) => (b.provincesList?.length || 0) - (a.provincesList?.length || 0));
}
