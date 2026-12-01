declare module 'globe.gl' {
  import * as THREE from 'three';

  export default class Globe {
    constructor(element: HTMLElement);
    _destructor?: () => void;
    backgroundColor(color: string): this;
    globeImageUrl(url: string): this;
    bumpImageUrl(url: string): this;
    showGraticules(show: boolean): this;
    showAtmosphere(show: boolean): this;
    atmosphereColor(color: string): this;
    atmosphereAltitude(alt: number): this;
    pointOfView(): { lat: number; lng: number; altitude: number };
    pointOfView(pov: { lat: number; lng: number; altitude?: number }, transitionMs?: number): this;
    pauseAnimation(): this;
    resumeAnimation(): this;
    onZoom(callback: (pointOfView: { lat: number; lng: number; altitude: number }) => void): this;
    camera(): THREE.Camera;
    controls(): {
      enableDamping: boolean;
      dampingFactor: number;
      minDistance: number;
      maxDistance: number;
      autoRotate: boolean;
      autoRotateSpeed: number;
    };
    scene(): THREE.Scene;
    renderer(): THREE.WebGLRenderer;
    width(w: number): this;
    height(h: number): this;

    polygonLabel(fn: (d: object) => string): this;
    onPolygonHover(fn: (d: object | null) => void): this;
    onPolygonClick(fn: (d: object) => void): this;
    polygonsData(data: object[]): this;
    polygonAltitude(fn: (d: object) => number): this;
    polygonCapColor(fn: (d: object) => string): this;
    polygonSideColor(fn: (d: object) => string): this;
    polygonStrokeColor(fn: (d: object) => string): this;

    pointLat(fn: (d: object) => number): this;
    pointLng(fn: (d: object) => number): this;
    pointColor(fn: (d: object) => string): this;
    pointAltitude(fn: (d: object) => number): this;
    pointRadius(fn: (d: object) => number): this;
    pointLabel(fn: (d: object) => string): this;
    onPointClick(fn: (d: object) => void): this;
    pointsData(data: object[]): this;

    htmlElementsData(data: object[]): this;
    htmlElement(fn: (d: object) => HTMLElement): this;
    htmlLat(fn: ((d: object) => number) | number): this;
    htmlLng(fn: ((d: object) => number) | number): this;
    htmlAltitude(fn: ((d: object) => number) | number): this;

    ringLat(fn: ((d: object) => number) | number): this;
    ringLng(fn: ((d: object) => number) | number): this;
    ringColor(fn: ((d: object) => string) | string): this;
    ringMaxRadius(fn: ((d: object) => number) | number): this;
    ringPropagationSpeed(speed: ((d: object) => number) | number): this;
    ringRepeatPeriod(period: ((d: object) => number) | number): this;
    ringsData(data: object[]): this;

    heatmapsData(data: object[]): this;
    heatmapPoints(fn: (layer: object) => object[]): this;
    heatmapPointLat(fn: (point: object) => number): this;
    heatmapPointLng(fn: (point: object) => number): this;
    heatmapPointWeight(fn: (point: object) => number): this;
    heatmapBandwidth(fn: (layer: object) => number): this;
    heatmapColorFn(fn: (layer: object) => (value: number) => string): this;
    heatmapColorSaturation(saturation: number): this;
    heatmapBaseAltitude(altitude: number): this;
    heatmapTopAltitude(fn: (layer: object) => number): this;
    heatmapsTransitionDuration(durationMs: number): this;

    arcStartLat(fn: ((d: object) => number) | number): this;
    arcStartLng(fn: ((d: object) => number) | number): this;
    arcEndLat(fn: ((d: object) => number) | number): this;
    arcEndLng(fn: ((d: object) => number) | number): this;
    arcColor(fn: ((d: object) => string | [string, string]) | string | [string, string]): this;
    arcDashLength(len: ((d: object) => number) | number): this;
    arcDashGap(gap: ((d: object) => number) | number): this;
    arcDashAnimateTime(time: ((d: object) => number) | number): this;
    arcStroke(stroke: ((d: object) => number) | number): this;
    arcsData(data: object[]): this;

    labelsData(data: object[]): this;
    labelLat(fn: ((d: object) => number) | number): this;
    labelLng(fn: ((d: object) => number) | number): this;
    labelText(fn: ((d: object) => string) | string): this;
    labelSize(fn: ((d: object) => number) | number): this;
    labelDotRadius(fn: ((d: object) => number) | number): this;
    labelColor(fn: ((d: object) => string) | string): this;
    labelAltitude(fn: ((d: object) => number) | number): this;
    labelResolution(res: number): this;
    labelLabel(fn: (d: object) => string): this;
    onLabelClick(fn: (d: object) => void): this;
  }
}
