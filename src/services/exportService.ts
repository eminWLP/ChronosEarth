import type { IntelEvent } from '../types/intel';

const CSV_FORMULA_PREFIX = /^[=+\-@\t\r]/;

function escapeCsvCell(raw: string | number | null | undefined): string {
  if (raw === null || raw === undefined) return '';
  let text = String(raw);
  if (CSV_FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function eventsToJsonExport(events: IntelEvent[]): string {
  const sanitized = events.map((ev) => ({
    id: ev.id,
    provider: ev.provider,
    category: ev.category,
    severity: ev.severity,
    titleTr: ev.titleTr,
    publishedAt: ev.publishedAt,
    locationPrecision: ev.locationPrecision ?? 'unknown',
    countryIso3: ev.countryIso3,
    countryNameTr: ev.countryNameTr,
    lat: ev.lat,
    lng: ev.lng,
    sourceScore: ev.sourceScore,
    sourceDomain: ev.sourceDomain,
    url: ev.url,
  }));
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      count: sanitized.length,
      events: sanitized,
    },
    null,
    2
  );
}

export function eventsToCsvExport(events: IntelEvent[]): string {
  const headers = [
    'id',
    'provider',
    'category',
    'severity',
    'titleTr',
    'publishedAt',
    'locationPrecision',
    'countryIso3',
    'countryNameTr',
    'lat',
    'lng',
    'sourceScore',
    'sourceDomain',
    'url',
  ];
  const rows = events.map((ev) =>
    [
      ev.id,
      ev.provider,
      ev.category,
      ev.severity,
      ev.titleTr,
      ev.publishedAt,
      ev.locationPrecision ?? 'unknown',
      ev.countryIso3,
      ev.countryNameTr,
      ev.lat,
      ev.lng,
      ev.sourceScore,
      ev.sourceDomain,
      ev.url,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return `\uFEFF${[headers.join(','), ...rows].join('\r\n')}`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
