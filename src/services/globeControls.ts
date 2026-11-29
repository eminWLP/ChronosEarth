export interface GlobePointOfView {
  lat: number;
  lng: number;
  altitude: number;
}

export interface GlobeControlActions {
  zoomIn: () => void;
  zoomOut: () => void;
}

export interface GlobeRenderCapabilities {
  devicePixelRatio: number;
  isCoarsePointer: boolean;
  saveData: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
}

export const MIN_GLOBE_ALTITUDE = 0.12;
export const MAX_GLOBE_ALTITUDE = 3.6;
const DEFAULT_GLOBE_ALTITUDE = 2.2;

export function getClusterFocusAltitude(detailLevel: 1 | 2): number {
  return detailLevel === 2 ? 1.25 : 0.72;
}

export function getGlobePixelRatio(capabilities: GlobeRenderCapabilities): number {
  const { devicePixelRatio, isCoarsePointer, saveData, deviceMemory, hardwareConcurrency } = capabilities;
  const constrained = isCoarsePointer || saveData
    || (typeof deviceMemory === 'number' && deviceMemory <= 4)
    || (typeof hardwareConcurrency === 'number' && hardwareConcurrency <= 4);
  const highCapacity = typeof deviceMemory === 'number' && deviceMemory >= 8
    && typeof hardwareConcurrency === 'number' && hardwareConcurrency >= 8;
  const pixelRatioLimit = constrained ? 1 : highCapacity ? 2 : 1.5;
  return Math.min(Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1, pixelRatioLimit);
}

export function scaleGlobePointOfView(
  pointOfView: GlobePointOfView,
  scale: number,
): GlobePointOfView {
  if (!Number.isFinite(scale) || scale <= 0) return pointOfView;
  const altitude = Number.isFinite(pointOfView.altitude) ? pointOfView.altitude : DEFAULT_GLOBE_ALTITUDE;
  return {
    ...pointOfView,
    altitude: Math.min(MAX_GLOBE_ALTITUDE, Math.max(MIN_GLOBE_ALTITUDE, altitude * scale)),
  };
}
