import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const component = fs.readFileSync(path.resolve(process.cwd(), 'src/components/GlobeCanvas.tsx'), 'utf8');
const types = fs.readFileSync(path.resolve(process.cwd(), 'src/types/globe.gl.d.ts'), 'utf8');
const library = fs.readFileSync(path.resolve(process.cwd(), 'node_modules/globe.gl/dist/globe.gl.mjs'), 'utf8');
const packageLock = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package-lock.json'), 'utf8'));

describe('globe visibility & local textures', () => {
  it('hidden tabs pause the actual Globe.gl frame loop and visible tabs resume it', () => {
    expect(component).toMatch(/if \(document\.visibilityState === 'hidden'\) \{\s*globe\.pauseAnimation\(\);\s*\}/);
    expect(component).toMatch(/if \(isVisible\) globe\.resumeAnimation\(\);\s*else globe\.pauseAnimation\(\);/);
    expect(component).toMatch(/controls\.autoRotate = isVisible && autoRotateRef\.current/);
    expect(types).toMatch(/pauseAnimation\(\): this;/);
    expect(types).toMatch(/resumeAnimation\(\): this;/);
  });

  it('Globe.gl pause cancels its frame request and resume restarts the render cycle', () => {
    expect(library).toMatch(
      /pauseAnimation:\s*function\s*\(state\)\s*\{\s*if \(state\.animationFrameRequestId !== null\)\s*\{\s*cancelAnimationFrame\(state\.animationFrameRequestId\);\s*state\.animationFrameRequestId = null;/
    );
    expect(library).toMatch(
      /resumeAnimation:\s*function\s*\(state\)\s*\{\s*if \(state\.animationFrameRequestId === null\)\s*\{\s*this\._animationCycle\(\);/
    );
  });

  it('globe textures are bundled locally and the renderer uses those local assets', () => {
    const assets: Array<[string, number[]]> = [
      ['earth-blue-marble.jpg', [0xff, 0xd8, 0xff]],
      ['earth-night.jpg', [0xff, 0xd8, 0xff]],
      ['earth-dark.jpg', [0xff, 0xd8, 0xff]],
      ['earth-topology.png', [0x89, 0x50, 0x4e, 0x47]],
    ];

    for (const [filename, signature] of assets) {
      const texturePath = path.resolve(process.cwd(), 'public/textures', filename);
      const bytes = fs.readFileSync(texturePath);
      expect(bytes.length, `${filename} should be a complete texture`).toBeGreaterThan(10_000);
      expect([...bytes.subarray(0, signature.length)]).toEqual(signature);
      expect(component).toContain(`/textures/${filename}`);
    }

    expect(packageLock.packages['node_modules/three-globe'].version).toBe('2.45.6');
    expect(component).not.toMatch(/https:\/\/unpkg\.com\/three-globe\/example\/img\//);
  });
});
