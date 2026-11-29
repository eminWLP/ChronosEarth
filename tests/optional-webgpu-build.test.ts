import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { transformGlobeOptionalWebGPU } from '../scripts/globe-optional-webgpu.mjs';

const globePath = path.resolve(process.cwd(), 'node_modules/three-globe/dist/three-globe.mjs');
const rendererPath = path.resolve(
  process.cwd(),
  'node_modules/globe.gl/node_modules/three-render-objects/dist/three-render-objects.mjs'
);

describe('optional WebGPU build transform', () => {
  it('three-globe defers WebGPU compute modules until its heatmap compute runs', () => {
    const source = fs.readFileSync(globePath, 'utf8');
    const transformed = transformGlobeOptionalWebGPU(source, globePath);

    expect(transformed, 'installed three-globe version should match the guarded transform').toBeTruthy();
    expect(transformed!.code).not.toMatch(/^import .* from 'three\/(?:webgpu|tsl)'/m);
    expect(transformed!.code).toMatch(/await Promise\.all\(\[import\('three\/webgpu'\), import\('three\/tsl'\)\]\)/);
    expect(transformed!.code).toMatch(/if \(!navigator\?\.gpu\)[\s\S]*?return vertexGeoCoords\.map[\s\S]*?await Promise\.all/);
  });

  it('three-render-objects keeps this WebGL application on its default WebGL renderer', () => {
    const source = fs.readFileSync(rendererPath, 'utf8');
    const transformed = transformGlobeOptionalWebGPU(source, rendererPath);

    expect(transformed, 'installed renderer package should match the guarded transform').toBeTruthy();
    expect(transformed!.code).not.toMatch(/^import .* from 'three\/webgpu'/m);
    expect(transformed!.code).toMatch(/new three\.WebGLRenderer\(Object\.assign/);
  });

  it('unrelated modules are never transformed', () => {
    expect(transformGlobeOptionalWebGPU("import { WebGPURenderer } from 'three/webgpu';", 'src/app.ts')).toBeNull();
  });

  it('development resolved dependency URLs receive the same lazy WebGPU handling', () => {
    const source =
      'import { StorageInstancedBufferAttribute, WebGPURenderer } from "/node_modules/.vite/deps/three.webgpu.js?v=dev";\n' +
      'import * as tsl from "/node_modules/.vite/deps/three.tsl.js?v=dev";\n' +
      '  const BW_RADIUS_INFLUENCE = 4;';
    const transformed = transformGlobeOptionalWebGPU(
      source,
      'C:\\project\\node_modules\\three-globe\\dist\\three-globe.mjs?v=dev'
    );

    expect(transformed).toBeTruthy();
    expect(transformed!.code).not.toMatch(/from "\/node_modules\/\.vite\/deps\/three\.(?:webgpu|tsl)\.js/);
    expect(transformed!.code).toMatch(/await Promise\.all\(\[import\('three\/webgpu'\), import\('three\/tsl'\)\]\)/);
  });
});
