import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  getClusterFocusAltitude,
  getGlobePixelRatio,
  scaleGlobePointOfView,
} from '../src/services/globeControls';

const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
const topBarSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TopBar.tsx'), 'utf8');
const canvasSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/GlobeCanvas.tsx'), 'utf8');

describe('globe controls', () => {
  it('zoom steps preserve the current globe target and stay within camera limits', () => {
    const current = { lat: 41, lng: 29, altitude: 2 };
    const zoomIn = scaleGlobePointOfView(current, 0.78);
    const zoomOut = scaleGlobePointOfView(current, 1.28);

    expect(zoomIn.lat).toBe(current.lat);
    expect(zoomIn.lng).toBe(current.lng);
    expect(zoomIn.altitude).toBeLessThan(current.altitude);
    expect(zoomOut.altitude).toBeGreaterThan(current.altitude);
    expect(scaleGlobePointOfView(current, 0.001).altitude).toBe(0.12);
    expect(scaleGlobePointOfView(current, 100).altitude).toBe(3.6);
    expect(scaleGlobePointOfView(current, Number.NaN)).toEqual(current);
  });

  it('cluster drill-down moves from regional clusters to individual records', () => {
    expect(getClusterFocusAltitude(2)).toBe(1.25);
    expect(getClusterFocusAltitude(1)).toBe(0.72);
    expect(canvasSource).toMatch(/bölgesel kümeleri aç/);
    expect(canvasSource).toMatch(/tekil kayıtları göster/);
    expect(canvasSource).toMatch(/getClusterFocusAltitude\(item\.detailLevel\)/);
  });

  it('globe sharpens high-capacity desktop rendering while protecting constrained systems', () => {
    expect(
      getGlobePixelRatio({
        devicePixelRatio: 2.5,
        isCoarsePointer: false,
        saveData: false,
        deviceMemory: 16,
        hardwareConcurrency: 16,
      })
    ).toBe(2);
    expect(
      getGlobePixelRatio({
        devicePixelRatio: 2,
        isCoarsePointer: false,
        saveData: false,
        deviceMemory: 4,
        hardwareConcurrency: 8,
      })
    ).toBe(1);
    expect(
      getGlobePixelRatio({
        devicePixelRatio: 1,
        isCoarsePointer: false,
        saveData: false,
      })
    ).toBe(1);
  });

  it('globe zoom and reset controls are connected to accessible toolbar buttons', () => {
    expect(topBarSource).toMatch(/onZoomInGlobe/);
    expect(topBarSource).toMatch(/onZoomOutGlobe/);
    expect(topBarSource).toMatch(/onResetView/);
    expect(topBarSource).toMatch(/Küreyi yakınlaştır/);
    expect(topBarSource).toMatch(/Küreyi uzaklaştır/);
    expect(topBarSource).toMatch(/Başlangıç görünümüne dön/);
    expect(appSource).toMatch(/globeActionsRef\.current\?\.zoomIn\(\)/);
    expect(appSource).toMatch(/globeActionsRef\.current\?\.zoomOut\(\)/);
    expect(appSource).toMatch(/onResetView=\{handleResetView\}/);
    expect(canvasSource).toMatch(/scaleGlobePointOfView/);
    expect(canvasSource).toMatch(/getGlobePixelRatio\(/);
  });
});
