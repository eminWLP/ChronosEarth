import type { IntelEvent, SeverityLevel } from '../types/intel';

export interface GlobeEventCluster {
  id: string;
  type: 'cluster';
  category: IntelEvent['category'];
  categoryCounts: Partial<Record<IntelEvent['category'], number>>;
  severity: SeverityLevel;
  lat: number;
  lng: number;
  count: number;
  sourceCount: number;
  detailLevel: 1 | 2;
}

export type GlobeEventGroup =
  | { type: 'event'; id: string; data: IntelEvent; lat: number; lng: number }
  | GlobeEventCluster;

export const SPATIAL_CLUSTER_THRESHOLD = 500;

export interface GlobeClusterWorkerRequest {
  requestId: number;
  events: IntelEvent[];
  detailLevel: 0 | 1 | 2;
  selectedEventId: string | null;
}

export interface GlobeClusterWorkerResponse {
  requestId: number;
  groups: GlobeEventGroup[];
}

const SEVERITY_RANK: Record<SeverityLevel, number> = {
  dusuk: 0,
  orta: 1,
  yuksek: 2,
  kritik: 3,
};

interface EventBucket {
  events: IntelEvent[];
  lat: number;
  lng: number;
  x: number;
  y: number;
  z: number;
  sumX: number;
  sumY: number;
  sumZ: number;
  cellKey: string | null;
  providers: Set<IntelEvent['provider']>;
  categoryCounts: Partial<Record<IntelEvent['category'], number>>;
}

function toUnitVector(point: { lat: number; lng: number }): { x: number; y: number; z: number } {
  const latitude = point.lat * Math.PI / 180;
  const longitude = point.lng * Math.PI / 180;
  const cosLatitude = Math.cos(latitude);
  return {
    x: cosLatitude * Math.cos(longitude),
    y: cosLatitude * Math.sin(longitude),
    z: Math.sin(latitude),
  };
}

function distanceDegrees(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const lat = (a.lat + b.lat) / 2 * Math.PI / 180;
  const lngDifference = ((a.lng - b.lng + 540) % 360) - 180;
  const scaledLngDifference = lngDifference * Math.cos(lat);
  return Math.hypot(a.lat - b.lat, scaledLngDifference);
}

export function groupEventsForGlobe(
  events: IntelEvent[],
  detailLevel: 0 | 1 | 2,
  selectedEventId: string | null
): GlobeEventGroup[] {
  const buckets: EventBucket[] = [];
  const spatialIndex = new Map<string, EventBucket[]>();
  const result: GlobeEventGroup[] = [];
  const cellDegrees = detailLevel === 2 ? 6 : detailLevel === 1 ? 2.4 : 0;
  // Small live feeds are quicker with a linear scan; use the spatial hash as the feed grows.
  const useSpatialIndex = cellDegrees > 0 && events.length > SPATIAL_CLUSTER_THRESHOLD;
  const spatialCellSize = cellDegrees === 0 ? 0 : 2 * Math.sin(cellDegrees * Math.PI / 360);

  const getCellKey = (point: { x: number; y: number; z: number }) => [point.x, point.y, point.z]
    .map((coordinate) => Math.floor((coordinate + 1) / spatialCellSize))
    .join(',');

  const getCellCoordinates = (key: string) => key.split(',').map(Number);

  const addToCell = (index: Map<string, EventBucket[]>, key: string, bucket: EventBucket) => {
    const cell = index.get(key);
    if (cell) cell.push(bucket);
    else index.set(key, [bucket]);
  };

  for (const event of events) {
    if (
      event.lat === null || event.lng === null ||
      !Number.isFinite(event.lat) || !Number.isFinite(event.lng) ||
      Math.abs(event.lat) > 90 || Math.abs(event.lng) > 180
    ) continue;

    if (cellDegrees === 0 || event.id === selectedEventId) {
      result.push({ type: 'event', id: `ev-${event.id}`, data: event, lat: event.lat, lng: event.lng });
      continue;
    }

    const eventPoint = { lat: event.lat, lng: event.lng };
    const eventVector = toUnitVector(eventPoint);
    let bucket: EventBucket | undefined;

    if (useSpatialIndex) {
      const [cellX, cellY, cellZ] = getCellCoordinates(getCellKey(eventVector));
      for (let dx = -1; dx <= 1 && !bucket; dx++) {
        for (let dy = -1; dy <= 1 && !bucket; dy++) {
          for (let dz = -1; dz <= 1 && !bucket; dz++) {
            const nearby = spatialIndex.get(`${cellX + dx},${cellY + dy},${cellZ + dz}`) || [];
            bucket = nearby.find((candidate) => distanceDegrees(eventPoint, candidate) <= cellDegrees);
          }
        }
      }
    } else {
      bucket = buckets.find((candidate) => distanceDegrees(eventPoint, candidate) <= cellDegrees);
    }

    if (bucket) {
      bucket.events.push(event);
      bucket.sumX += eventVector.x;
      bucket.sumY += eventVector.y;
      bucket.sumZ += eventVector.z;
      const magnitude = Math.hypot(bucket.sumX, bucket.sumY, bucket.sumZ);
      if (magnitude > 1e-12) {
        bucket.x = bucket.sumX / magnitude;
        bucket.y = bucket.sumY / magnitude;
        bucket.z = bucket.sumZ / magnitude;
        bucket.lat = Math.atan2(bucket.z, Math.hypot(bucket.x, bucket.y)) * 180 / Math.PI;
        bucket.lng = Math.atan2(bucket.y, bucket.x) * 180 / Math.PI;
      }
      bucket.providers.add(event.provider);
      bucket.categoryCounts[event.category] = (bucket.categoryCounts[event.category] || 0) + 1;

      if (useSpatialIndex && bucket.cellKey !== null) {
        const nextCellKey = getCellKey(bucket);
        if (bucket.cellKey !== nextCellKey) {
          const previousCell = spatialIndex.get(bucket.cellKey);
          if (previousCell) {
            const bucketIndex = previousCell.indexOf(bucket);
            if (bucketIndex !== -1) previousCell.splice(bucketIndex, 1);
            if (previousCell.length === 0) spatialIndex.delete(bucket.cellKey);
          }
          bucket.cellKey = nextCellKey;
          addToCell(spatialIndex, nextCellKey, bucket);
        }
      }
    } else {
      const nextBucket: EventBucket = {
        events: [event],
        lat: event.lat,
        lng: event.lng,
        ...eventVector,
        sumX: eventVector.x,
        sumY: eventVector.y,
        sumZ: eventVector.z,
        cellKey: useSpatialIndex ? getCellKey(eventVector) : null,
        providers: new Set([event.provider]),
        categoryCounts: { [event.category]: 1 },
      };
      buckets.push(nextBucket);
      if (useSpatialIndex && nextBucket.cellKey !== null) addToCell(spatialIndex, nextBucket.cellKey, nextBucket);
    }
  }

  let clusterIndex = 0;
  for (const bucket of buckets) {
    if (bucket.events.length === 1) {
      const event = bucket.events[0];
      result.push({ type: 'event', id: `ev-${event.id}`, data: event, lat: event.lat!, lng: event.lng! });
      continue;
    }
    const strongest = bucket.events.reduce((best, event) => SEVERITY_RANK[event.severity] > SEVERITY_RANK[best.severity] ? event : best);
    const category = Object.entries(bucket.categoryCounts)
      .sort((a, b) => b[1] - a[1])[0][0] as IntelEvent['category'];
    result.push({
      id: `cluster-${detailLevel}-${clusterIndex++}`,
      type: 'cluster',
      category,
      categoryCounts: bucket.categoryCounts,
      severity: strongest.severity,
      lat: Number(bucket.lat.toFixed(4)),
      lng: Number(bucket.lng.toFixed(4)),
      count: bucket.events.length,
      sourceCount: bucket.providers.size,
      detailLevel: detailLevel === 0 ? 1 : detailLevel,
    });
  }

  return result;
}
