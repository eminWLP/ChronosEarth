import { CATEGORY_META, formatNumberTr, formatRelativeTimeTr, getCategorySvg } from './dataService';
import { type GlobeEventGroup } from './globeClusters';
import { getClusterFocusAltitude } from './globeControls';
import { getGlobeMarkerZIndex } from './globeMarkerPriority';
import type {
  CountryFeature,
  DisputedAreaFeature,
  DistrictFeature,
  EventCategory,
  IntelEvent,
  ProvinceFeature,
  RegionInfo,
  StrategicChokepoint,
} from '../types/intel';

export type GlobeOverlayItem =
  | GlobeEventGroup
  | { type: 'chokepoint'; id: string; data: StrategicChokepoint; lat: number; lng: number; isSelected: boolean }
  | { type: 'region'; id: string; data: RegionInfo; lat: number; lng: number; isSelected?: boolean };

const CHOKEPOINT_SHORT_NAMES: Record<string, string> = {
  'choke-istanbul': 'İstanbul',
  'choke-hormuz': 'Hürmüz',
  'choke-bab': 'Bab el-Mendeb',
  'choke-suez': 'Süveyş',
  'choke-malacca': 'Malakka',
  'choke-taiwan': 'Tayvan',
  'choke-panama': 'Panama',
  'choke-gibraltar': 'Cebelitarık',
};

export function escapeHtml(text: string | number | undefined | null): string {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function positionEventTooltip(marker: HTMLElement): void {
  const bounds = marker.getBoundingClientRect();
  marker.dataset.tooltipHorizontal =
    bounds.left < 160 ? 'left' : bounds.right > window.innerWidth - 160 ? 'right' : 'center';
  marker.dataset.tooltipVertical = bounds.top < 130 ? 'below' : 'above';
}

export function buildPolygonTooltipHtml(d: object, selectedCountryName?: string): string {
  const anyFeat = d as {
    isProvinceFeature?: boolean;
    isDistrictFeature?: boolean;
    isDisputedAreaFeature?: boolean;
    properties?: Record<string, unknown>;
  };
  if (anyFeat.isDisputedAreaFeature) {
    const disp = anyFeat.properties as unknown as DisputedAreaFeature['properties'];
    return `
      <div style="background:rgba(28,28,30,0.9);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(245,158,11,0.45);padding:10px 14px;border-radius:16px;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif;color:#f5f5f7;min-width:210px;max-width:280px;box-shadow:0 16px 36px rgba(0,0,0,0.65);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-weight:700;font-size:13px;letter-spacing:-0.02em;color:#ffffff;">${escapeHtml(disp.nameTr)}</span>
          <span style="font-size:10px;background:rgba(245,158,11,0.22);color:#fbbf24;border:1px solid rgba(245,158,11,0.45);padding:1px 7px;border-radius:9999px;font-weight:600;">Tartışmalı / Kontrol</span>
        </div>
        <div style="font-size:11px;color:#e5e7eb;margin-top:5px;">Fiili Yönetim: <b style="color:#fbbf24;">${escapeHtml(disp.administeringCountry)}</b></div>
        <div style="font-size:11px;color:#cbd5e1;margin-top:3px;line-height:1.35;">${escapeHtml(disp.note)}</div>
        <div style="font-size:10px;color:#94a3b8;margin-top:6px;border-top:1px solid rgba(255,255,255,0.12);padding-top:4px;">Natural Earth 10m · Ayrıntılar için tıklayın</div>
      </div>
    `;
  }
  if (anyFeat.isDistrictFeature) {
    const dist = anyFeat.properties as unknown as DistrictFeature['properties'];
    const countryTitle = selectedCountryName || dist.countryIso3;
    return `
      <div style="background:rgba(28,28,30,0.85);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(56,189,248,0.35);padding:8px 12px;border-radius:14px;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif;color:#f5f5f7;min-width:160px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-weight:700;font-size:12px;color:#ffffff;">${escapeHtml(dist.name)}</span>
          <span style="font-size:10px;background:rgba(56,189,248,0.2);color:#7dd3fc;border:1px solid rgba(56,189,248,0.35);padding:1px 6px;border-radius:9999px;font-weight:600;">${escapeHtml(dist.type || 'İlçe')}</span>
        </div>
        <div style="font-size:11px;color:#9ca3af;margin-top:3px;">${escapeHtml(countryTitle)} · ADM2</div>
      </div>
    `;
  }
  if (anyFeat.isProvinceFeature) {
    const prov = anyFeat.properties as unknown as ProvinceFeature['properties'];
    const countryTitle = selectedCountryName || prov.countryIso3;
    return `
      <div style="background:rgba(28,28,30,0.85);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.25);padding:10px 14px;border-radius:16px;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif;color:#f5f5f7;min-width:180px;box-shadow:inset 0 1px 0 rgba(255,255,255,0.3), 0 16px 36px rgba(0,0,0,0.6);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-weight:700;font-size:13px;letter-spacing:-0.02em;color:#ffffff;">${prov.plateCode ? `${escapeHtml(prov.plateCode)} · ` : ''}${escapeHtml(prov.name)}</span>
          <span style="font-size:10px;background:rgba(100,210,255,0.25);color:#64d2ff;border:1px solid rgba(100,210,255,0.4);padding:1px 7px;border-radius:9999px;font-weight:600;">${escapeHtml(prov.type || 'İl / Bölge')}</span>
        </div>
        ${prov.population ? `<div style="font-size:11px;color:#d1d5db;margin-top:4px;">Nüfus: <b style="color:#ffffff;font-family:'SF Mono',monospace;">${escapeHtml(formatNumberTr(prov.population))}</b></div>` : ''}
        <div style="font-size:11px;color:#9ca3af;margin-top:3px;">${escapeHtml(countryTitle)}${prov.region ? ` · ${escapeHtml(prov.region)}` : ''}</div>
        <div style="font-size:10px;color:#64d2ff;margin-top:6px;border-top:1px solid rgba(255,255,255,0.12);padding-top:4px;">İl dosyasını açmak ve odaklanmak için tıklayın</div>
      </div>
    `;
  }

  const feat = d as CountryFeature;
  const p = feat.properties;
  return `
    <div style="background:rgba(28,28,30,0.85);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,0.25);padding:10px 14px;border-radius:16px;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif;color:#f5f5f7;min-width:190px;box-shadow:inset 0 1px 0 rgba(255,255,255,0.3), 0 16px 36px rgba(0,0,0,0.6);">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <span style="font-weight:700;font-size:13px;letter-spacing:-0.02em;color:#ffffff;">${escapeHtml(p.nameTr)}</span>
        <span style="font-size:10px;background:rgba(100,210,255,0.15);color:#64d2ff;border:1px solid rgba(100,210,255,0.3);padding:1px 7px;border-radius:9999px;font-weight:600;">${escapeHtml(p.iso3)}</span>
      </div>
      <div style="font-size:11px;color:#9ca3af;margin-top:4px;">Başkent: <b style="color:#ffffff;">${escapeHtml(p.capitalTr)}</b></div>
      <div style="font-size:11px;color:#d1d5db;margin-top:2px;">Bölge: ${escapeHtml(p.regionTr)}</div>
      <div style="font-size:10px;color:#64d2ff;margin-top:6px;border-top:1px solid rgba(255,255,255,0.12);padding-top:4px;">Ülke sınırını vurgulamak ve profilini açmak için tıklayın</div>
    </div>
  `;
}

export interface MarkerCallbacks {
  isRegionSelected: (regionId: string) => boolean;
  isEventSelected: (eventId: string) => boolean;
  onSelectRegion: (region: RegionInfo) => void;
  onSelectChokepoint: (chokepoint: StrategicChokepoint) => void;
  onSelectEvent: (event: IntelEvent) => void;
  onZoomCluster: (lat: number, lng: number, altitude: number) => void;
}

export function createGlobeMarkerElement(item: GlobeOverlayItem, callbacks: MarkerCallbacks): HTMLElement {
  if (item.type === 'region') {
    const reg = item.data;
    const isSelected = item.isSelected ?? callbacks.isRegionSelected(reg.id);
    const accentColor = '#64d2ff';
    const glowColor = 'rgba(10, 132, 255, 0.4)';

    const el = document.createElement('div');
    el.className = 'tactical-region-badge';
    el.style.zIndex = String(getGlobeMarkerZIndex('region', undefined, isSelected));
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.gap = '6px';
    el.style.padding = '4px 10px';
    el.style.borderRadius = '9999px';
    el.style.backgroundColor = isSelected ? 'rgba(10, 132, 255, 0.92)' : 'rgba(24, 24, 27, 0.88)';
    el.style.backdropFilter = 'blur(16px)';
    el.style.setProperty('-webkit-backdrop-filter', 'blur(16px)');
    el.style.border = `1.5px solid ${isSelected ? '#ffffff' : accentColor}`;
    el.style.boxShadow = `0 0 14px ${glowColor}, inset 0 1px 0 rgba(255, 255, 255, 0.3)`;
    el.style.color = '#ffffff';
    el.style.fontSize = '11px';
    el.style.fontWeight = '700';
    el.style.fontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
    el.style.letterSpacing = '-0.015em';
    el.style.cursor = 'pointer';
    el.style.whiteSpace = 'nowrap';
    el.style.userSelect = 'none';
    el.style.pointerEvents = 'auto';
    el.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease';

    const statusDot = `<span style="width:7px;height:7px;border-radius:50%;background:${accentColor};display:inline-block;box-shadow:0 0 8px ${accentColor};"></span>`;
    el.setAttribute('aria-label', `${reg.name}, coğrafi bölge. Bölge ayrıntılarını aç.`);
    el.innerHTML = `
      ${statusDot}
      <span>${escapeHtml(reg.shortName || reg.name)}</span>
      <span style="font-size:9px;font-family:'SF Mono',monospace;background:rgba(255,255,255,0.14);padding:1px 6px;border-radius:9999px;font-weight:600;color:${accentColor};">COĞRAFİ BÖLGE</span>
    `;
    el.title = `${reg.name} · Coğrafi bölge · Detaylar için tıklayın`;
    el.onmouseenter = () => {
      el.style.transform = 'scale(1.18) translateY(-2px)';
      el.style.boxShadow = `0 0 22px ${accentColor}, 0 8px 24px rgba(0,0,0,0.85)`;
      el.style.zIndex = '9999';
    };
    el.onmouseleave = () => {
      el.style.transform = 'scale(1.0) translateY(0)';
      el.style.boxShadow = `0 0 14px ${glowColor}, inset 0 1px 0 rgba(255, 255, 255, 0.3)`;
      el.style.zIndex = String(getGlobeMarkerZIndex('region', undefined, isSelected));
    };
    el.onclick = (e) => {
      e.stopPropagation();
      callbacks.onSelectRegion(reg);
    };
    el.onkeydown = (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      e.stopPropagation();
      callbacks.onSelectRegion(reg);
    };
    return el;
  }

  if (item.type === 'chokepoint') {
    const chokepoint = item.data;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `liveuamap-chokepoint-badge${item.isSelected ? ' is-selected' : ''}`;
    el.style.zIndex = String(getGlobeMarkerZIndex('chokepoint', undefined, item.isSelected));
    el.setAttribute('aria-label', `${chokepoint.name}, stratejik geçit. Yerel referans kaydı; canlı trafik veya tehdit bildirimi değildir.`);
    el.title = `${chokepoint.name} · ${chokepoint.region} · Statik coğrafi referans; canlı trafik veya tehdit bilgisi değildir.`;

    const icon = document.createElement('span');
    icon.className = 'liveuamap-chokepoint-badge__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>';
    const label = document.createElement('span');
    label.textContent = CHOKEPOINT_SHORT_NAMES[item.id] || chokepoint.name;
    el.append(icon, label);
    el.onclick = (event) => {
      event.stopPropagation();
      callbacks.onSelectChokepoint(chokepoint);
    };
    return el;
  }

  if (item.type === 'cluster') {
    const meta = CATEGORY_META[item.category];
    const clusterCategories = Object.entries(item.categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([category]) => CATEGORY_META[category as EventCategory].shortLabel);
    const categorySummary =
      clusterCategories.length > 1
        ? `${clusterCategories.slice(0, 2).join(' · ')}${clusterCategories.length > 2 ? ` +${clusterCategories.length - 2}` : ''}`
        : meta.shortLabel;
    const categoryDescription = clusterCategories.join(', ');
    const drillDownLabel = item.detailLevel === 2 ? 'bölgesel kümeleri aç' : 'tekil kayıtları göster';

    const el = document.createElement('div');
    el.className = `liveuamap-cluster liveuamap-cluster--${item.severity}`;
    el.style.zIndex = String(getGlobeMarkerZIndex('cluster', item.severity));
    el.style.setProperty('--event-color', meta.color);
    const size = Math.min(54, Math.round(38 + Math.log2(item.count) * 4));
    const labelWidth = categorySummary.length * 4.5 + 16;
    el.style.width = `${Math.max(size, String(item.count).length * 9 + 12, labelWidth)}px`;
    el.style.height = `${size}px`;

    const countLabel = document.createElement('span');
    countLabel.textContent = String(item.count);
    const categoryMarkers = document.createElement('span');
    categoryMarkers.className = 'liveuamap-cluster__categories';
    categoryMarkers.setAttribute('aria-hidden', 'true');
    Object.entries(item.categoryCounts).forEach(([category, count]) => {
      if (!count) return;
      const marker = document.createElement('i');
      marker.style.flexGrow = String(count);
      marker.style.backgroundColor = CATEGORY_META[category as EventCategory].color;
      categoryMarkers.append(marker);
    });
    const categoryLabel = document.createElement('small');
    categoryLabel.textContent = categorySummary;
    el.append(countLabel, categoryMarkers, categoryLabel);
    if (item.sourceCount > 1) {
      const sourcesLabel = document.createElement('small');
      sourcesLabel.className = 'liveuamap-cluster__sources';
      sourcesLabel.textContent = `${item.sourceCount} KAYNAK`;
      el.append(sourcesLabel);
    }
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute(
      'aria-label',
      `${item.count} kayıt${categoryDescription ? `, türler: ${categoryDescription}` : ''}${item.sourceCount > 1 ? `, ${item.sourceCount} kaynak` : ''}; ${drillDownLabel} için yakınlaştır.`
    );
    el.title = `${item.count} kayıt · ${categoryDescription || meta.label} · ${drillDownLabel}`;
    const zoomIntoCluster = () =>
      callbacks.onZoomCluster(item.lat, item.lng, getClusterFocusAltitude(item.detailLevel));
    el.onclick = (event) => {
      event.stopPropagation();
      zoomIntoCluster();
    };
    el.onkeydown = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.stopPropagation();
      zoomIntoCluster();
    };
    return el;
  }

  const ev = item.data;
  const meta = CATEGORY_META[ev.category];
  const el = document.createElement('div');
  const isSelected = callbacks.isEventSelected(ev.id);
  const isUrgent = ev.severity === 'kritik' || ev.severity === 'yuksek';
  const markerSize = isSelected ? 34 : isUrgent ? 28 : 24;
  el.className = `liveuamap-badge liveuamap-badge--${ev.severity}${isSelected ? ' is-selected' : ''}`;
  el.style.zIndex = String(getGlobeMarkerZIndex('event', ev.severity, isSelected));
  el.style.setProperty('--event-color', meta.color);
  el.style.setProperty('--event-glow', meta.glowColor);
  el.style.width = `${markerSize}px`;
  el.style.height = `${markerSize}px`;
  el.innerHTML = getCategorySvg(meta.iconName, meta.color, isSelected ? 15 : 12);
  if (isUrgent) {
    const severityMarker = document.createElement('span');
    severityMarker.className = `liveuamap-badge__severity liveuamap-badge__severity--${ev.severity}`;
    severityMarker.setAttribute('aria-hidden', 'true');
    severityMarker.textContent = ev.severity === 'kritik' ? '!' : '▲';
    el.append(severityMarker);
  }
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.setAttribute('aria-pressed', String(isSelected));
  el.setAttribute('data-event-id', ev.id);
  el.setAttribute('data-event-selected', String(isSelected));
  el.setAttribute('aria-label', `${meta.label}, ${ev.severity} öncelik: ${ev.titleTr}. ${ev.locationNameTr}. Kaynak: ${ev.sourceName || ev.sourceDomain}`);
  el.setAttribute(
    'data-tooltip',
    [
      `${isSelected ? 'SEÇİLİ · ' : ''}${meta.label} · ${ev.severity.toLocaleUpperCase('tr-TR')}`,
      ev.titleTr,
      `${ev.locationNameTr}${ev.countryNameTr ? ` · ${ev.countryNameTr}` : ''}`,
      `Kaynak: ${ev.sourceName || ev.sourceDomain} · ${formatRelativeTimeTr(ev.publishedAt)}`,
    ].join('\n')
  );
  el.onmouseenter = () => {
    positionEventTooltip(el);
    el.style.zIndex = '9999';
  };
  el.onfocus = () => positionEventTooltip(el);
  el.onmouseleave = () => {
    el.style.zIndex = String(getGlobeMarkerZIndex('event', ev.severity, isSelected));
  };
  el.onclick = (e) => {
    e.stopPropagation();
    callbacks.onSelectEvent(ev);
  };
  el.onkeydown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    e.stopPropagation();
    callbacks.onSelectEvent(ev);
  };
  return el;
}
