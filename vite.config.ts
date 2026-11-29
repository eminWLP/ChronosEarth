import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { globeOptionalWebGPUPlugin } from './scripts/globe-optional-webgpu.mjs';

export default defineConfig({
  plugins: [react(), globeOptionalWebGPUPlugin()],
  base: './',
  optimizeDeps: {
    exclude: ['globe.gl', 'three-globe', 'three-render-objects'],
  },
  build: {
    target: 'es2020',
    sourcemap: false,
  },
});
