import fs from 'node:fs';
import { performance } from 'node:perf_hooks';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../src/services/globeClusters.ts', import.meta.url), 'utf8');
const compiled = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 });
const clusterModule = { exports: {} };
new Function('exports', compiled)(clusterModule.exports);
const groupCurrent = clusterModule.exports.groupEventsForGlobe;

const severityRank = { dusuk: 0, orta: 1, yuksek: 2, kritik: 3 };

function distanceDegrees(a, b) {
  const averageLatitude = (a.lat + b.lat) / 2 * Math.PI / 180;
  const longitudeDelta = ((a.lng - b.lng + 540) % 360) - 180;
  return Math.hypot(a.lat - b.lat, longitudeDelta * Math.cos(averageLatitude));
}

function groupWithPreviousLinearScan(events) {
  const groups = new Map();
  const result = [];

  for (const event of events) {
    const point = { lat: event.lat, lng: event.lng };
    const categoryBuckets = groups.get(event.category) || [];
    const bucket = categoryBuckets.find((candidate) => distanceDegrees(point, candidate) <= 6);

    if (bucket) {
      bucket.events.push(event);
      bucket.lat += (event.lat - bucket.lat) / bucket.events.length;
      bucket.lng += (event.lng - bucket.lng) / bucket.events.length;
      bucket.providers = new Set(bucket.events.map((entry) => entry.provider));
    } else {
      categoryBuckets.push({ events: [event], lat: event.lat, lng: event.lng, providers: new Set([event.provider]) });
      groups.set(event.category, categoryBuckets);
    }
  }

  let clusterIndex = 0;
  for (const [category, buckets] of groups) {
    for (const bucket of buckets) {
      if (bucket.events.length === 1) {
        result.push({ type: 'event', id: bucket.events[0].id });
        continue;
      }
      const strongest = bucket.events.reduce((best, event) =>
        severityRank[event.severity] > severityRank[best.severity] ? event : best);
      result.push({
        type: 'cluster',
        id: `cluster-${category}-${clusterIndex++}`,
        lat: bucket.lat,
        lng: bucket.lng,
        count: bucket.events.length,
        sourceCount: bucket.providers.size,
        severity: strongest.severity,
      });
    }
  }

  return result;
}

function createEvents(count) {
  return Array.from({ length: count }, (_, index) => {
    const verticalPosition = (index + 0.5) / count;
    return {
      id: String(index),
      category: ['afet', 'catisma', 'ekonomi'][index % 3],
      severity: 'dusuk',
      provider: ['USGS', 'EONET', 'GDACS'][index % 3],
      lat: Math.asin(1 - 2 * verticalPosition) * 180 / Math.PI,
      lng: (index * 137.508) % 360 - 180,
      publishedAt: '2026-11-23T00:00:00Z',
    };
  });
}

function medianRuntime(run) {
  const samples = [];
  for (let index = 0; index < 7; index++) {
    const start = performance.now();
    run();
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  return Number(samples[3].toFixed(2));
}

for (const count of [597, 3_000, 8_000]) {
  const events = createEvents(count);
  for (let index = 0; index < 2; index++) {
    groupWithPreviousLinearScan(events);
    groupCurrent(events, 2, null);
  }
  const previousMs = medianRuntime(() => groupWithPreviousLinearScan(events));
  const currentMs = medianRuntime(() => groupCurrent(events, 2, null));
  console.log(JSON.stringify({ events: count, previousMs, currentMs }));
}
