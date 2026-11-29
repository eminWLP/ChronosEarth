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

    polygonLabel(fn: (d: any) => string): this;
    onPolygonHover(fn: (d: any) => void): this;
    onPolygonClick(fn: (d: any) => void): this;
    polygonsData(data: any[]): this;
    polygonAltitude(fn: (d: any) => number): this;
    polygonCapColor(fn: (d: any) => string): this;
    polygonSideColor(fn: (d: any) => string): this;
    polygonStrokeColor(fn: (d: any) => string): this;

    pointLat(fn: (d: any) => number): this;
    pointLng(fn: (d: any) => number): this;
    pointColor(fn: (d: any) => string): this;
    pointAltitude(fn: (d: any) => number): this;
    pointRadius(fn: (d: any) => number): this;
    pointLabel(fn: (d: any) => string): this;
    onPointClick(fn: (d: any) => void): this;
    pointsData(data: any[]): this;

    htmlElementsData(data: any[]): this;
    htmlElement(fn: (d: any) => HTMLElement): this;
    htmlLat(fn: ((d: any) => number) | number): this;
    htmlLng(fn: ((d: any) => number) | number): this;
    htmlAltitude(fn: ((d: any) => number) | number): this;

    ringLat(fn: ((d: any) => number) | number): this;
    ringLng(fn: ((d: any) => number) | number): this;
    ringColor(fn: ((d: any) => string) | string): this;
    ringMaxRadius(fn: ((d: any) => number) | number): this;
    ringPropagationSpeed(speed: ((d: any) => number) | number): this;
    ringRepeatPeriod(period: ((d: any) => number) | number): this;
    ringsData(data: any[]): this;

    heatmapsData(data: any[]): this;
    heatmapPoints(fn: (layer: any) => any[]): this;
    heatmapPointLat(fn: (point: any) => number): this;
    heatmapPointLng(fn: (point: any) => number): this;
    heatmapPointWeight(fn: (point: any) => number): this;
    heatmapBandwidth(fn: (layer: any) => number): this;
    heatmapColorFn(fn: (layer: any) => (value: number) => string): this;
    heatmapColorSaturation(saturation: number): this;
    heatmapBaseAltitude(altitude: number): this;
    heatmapTopAltitude(fn: (layer: any) => number): this;
    heatmapsTransitionDuration(durationMs: number): this;

    arcStartLat(fn: ((d: any) => number) | number): this;
    arcStartLng(fn: ((d: any) => number) | number): this;
    arcEndLat(fn: ((d: any) => number) | number): this;
    arcEndLng(fn: ((d: any) => number) | number): this;
    arcColor(fn: ((d: any) => string | [string, string]) | string | [string, string]): this;
    arcDashLength(len: ((d: any) => number) | number): this;
    arcDashGap(gap: ((d: any) => number) | number): this;
    arcDashAnimateTime(time: ((d: any) => number) | number): this;
    arcStroke(stroke: ((d: any) => number) | number): this;
    arcsData(data: any[]): this;

    labelsData(data: any[]): this;
    labelLat(fn: ((d: any) => number) | number): this;
    labelLng(fn: ((d: any) => number) | number): this;
    labelText(fn: ((d: any) => string) | string): this;
    labelSize(fn: ((d: any) => number) | number): this;
    labelDotRadius(fn: ((d: any) => number) | number): this;
    labelColor(fn: ((d: any) => string) | string): this;
    labelAltitude(fn: ((d: any) => number) | number): this;
    labelResolution(res: number): this;
    labelLabel(fn: (d: any) => string): this;
    onLabelClick(fn: (d: any) => void): this;
  }
}
