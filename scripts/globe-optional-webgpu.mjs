export function transformGlobeOptionalWebGPU(code, id) {
  const modulePath = id.replaceAll('\\', '/');
  if (modulePath.includes('/three-globe/dist/three-globe.mjs')) {
    const rendererImport = /import\s+\{\s*StorageInstancedBufferAttribute,\s*WebGPURenderer\s*\}\s+from\s+(['"])(?:three\/webgpu|[^'"]*three\.webgpu\.js[^'"]*)\1;/;
    const tslImport = /import\s+\*\s+as\s+tsl\s+from\s+(['"])(?:three\/tsl|[^'"]*three\.tsl\.js[^'"]*)\1;/;
    const insertionPoint = '  const BW_RADIUS_INFLUENCE = 4;';
    if (!rendererImport.test(code) || !tslImport.test(code) || !code.includes(insertionPoint)) return null;
    return {
      code: code
        .replace(rendererImport, '')
        .replace(tslImport, '')
        .replace(insertionPoint, "  const [{ StorageInstancedBufferAttribute, WebGPURenderer }, tsl] = await Promise.all([import('three/webgpu'), import('three/tsl')]);\n" + insertionPoint),
      map: null,
    };
  }

  if (modulePath.includes('/three-render-objects/dist/three-render-objects.mjs')) {
    const rendererImport = /import\s+\{\s*WebGPURenderer\s*\}\s+from\s+(['"])(?:three\/webgpu|[^'"]*three\.webgpu\.js[^'"]*)\1;/;
    const rendererFactory = 'new (useWebGPU ? WebGPURenderer : three.WebGLRenderer)';
    if (!rendererImport.test(code) || !code.includes(rendererFactory)) return null;
    return { code: code.replace(rendererImport, '').replace(rendererFactory, 'new three.WebGLRenderer'), map: null };
  }

  return null;
}

export function globeOptionalWebGPUPlugin() {
  return {
    name: 'chronos-earth-optional-webgpu',
    enforce: 'pre',
    transform(code, id) {
      return transformGlobeOptionalWebGPU(code, id);
    },
  };
}
