import { getCountryChoroplethColor } from './globeCountryChoropleth';
import type { CountryFeature, GlobeViewMode, ProvinceFeature } from '../types/intel';

export interface PolygonStyleContext {
  selectedCountryIso3: string | null;
  hoveredCountryIso3: string | null;
  selectedProvinceId: string | null;
  hoveredProvinceId: string | null;
  viewMode: GlobeViewMode;
  showCountryChoropleth: boolean;
  countryActivityCounts: Map<string, number>;
  maxCountryActivity: number;
}

type PolygonDatum = {
  isProvinceFeature?: boolean;
  properties?: Record<string, unknown>;
  id?: string;
};

function getProvinceHcKey(feat: PolygonDatum): string | undefined {
  return (feat.properties as unknown as ProvinceFeature['properties'] | undefined)?.hcKey;
}

function getCountryIso3(feat: PolygonDatum): string | undefined {
  return (feat as unknown as CountryFeature).properties?.iso3;
}

export function getPolygonAltitude(d: object, ctx: PolygonStyleContext): number {
  const feat = d as PolygonDatum;
  if (feat.isProvinceFeature) {
    const hcKey = getProvinceHcKey(feat);
    if (ctx.selectedProvinceId === hcKey) return 0.028;
    if (ctx.hoveredProvinceId === feat.id) return 0.020;
    return 0.012;
  }
  const iso = getCountryIso3(feat);
  if (ctx.selectedCountryIso3 === iso) return 0.018;
  if (ctx.hoveredCountryIso3 === iso) return 0.010;
  return 0.004;
}

export function getPolygonCapColor(d: object, ctx: PolygonStyleContext): string {
  const feat = d as PolygonDatum;
  if (feat.isProvinceFeature) {
    const hcKey = getProvinceHcKey(feat);
    if (ctx.selectedProvinceId === hcKey) return 'rgba(10, 132, 255, 0.45)';
    if (ctx.hoveredProvinceId === feat.id) return 'rgba(100, 210, 255, 0.35)';
    return ctx.viewMode === 'tactical' ? 'rgba(100, 210, 255, 0.15)' : 'rgba(255, 255, 255, 0.08)';
  }
  const iso = getCountryIso3(feat);
  if (ctx.selectedCountryIso3 === iso) return 'rgba(10, 132, 255, 0.28)';
  if (ctx.hoveredCountryIso3 === iso) return 'rgba(255, 255, 255, 0.14)';
  if (ctx.showCountryChoropleth && iso) {
    const count = ctx.countryActivityCounts.get(iso.toUpperCase()) || 0;
    return getCountryChoroplethColor(count, ctx.maxCountryActivity, ctx.viewMode === 'tactical');
  }
  return ctx.viewMode === 'tactical' ? 'rgba(28, 28, 30, 0.72)' : 'rgba(255, 255, 255, 0.02)';
}

export function getPolygonSideColor(d: object): string {
  const feat = d as PolygonDatum;
  return feat.isProvinceFeature ? 'rgba(100, 210, 255, 0.25)' : 'rgba(255, 255, 255, 0.12)';
}

export function getPolygonStrokeColor(d: object, ctx: PolygonStyleContext): string {
  const feat = d as PolygonDatum;
  if (feat.isProvinceFeature) {
    const hcKey = getProvinceHcKey(feat);
    if (ctx.selectedProvinceId === hcKey) return '#93c5fd';
    if (ctx.hoveredProvinceId === feat.id) return '#64d2ff';
    return 'rgba(255, 255, 255, 0.75)';
  }
  const iso = getCountryIso3(feat);
  if (ctx.selectedCountryIso3 === iso) return '#38bdf8';
  if (ctx.hoveredCountryIso3 === iso) return 'rgba(255, 255, 255, 0.85)';
  return ctx.viewMode === 'tactical' ? 'rgba(125, 211, 252, 0.48)' : 'rgba(255, 255, 255, 0.34)';
}
