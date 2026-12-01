import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const outputDirectory = path.resolve('dist');
const html = fs.readFileSync(path.join(outputDirectory, 'index.html'), 'utf8');
const entryPath = html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/)?.[1];
if (!entryPath) throw new Error('Production HTML does not reference its JavaScript entry.');

const assetsDirectory = path.join(outputDirectory, 'assets');
const assets = fs.readdirSync(assetsDirectory);
const assetSize = (fileName) => fs.statSync(path.join(assetsDirectory, fileName)).size;
const fail = (message) => {
  console.error(`Bundle budget failed: ${message}`);
  process.exitCode = 1;
};

const entryName = path.basename(entryPath);
const entryBytes = assetSize(entryName);
if (entryBytes > 400_000) fail(`initial application entry is ${(entryBytes / 1000).toFixed(0)} kB; maximum is 400 kB`);

const deferredBundles = [
  { pattern: /^GlobeCanvas-.*\.js$/, maximumBytes: 1_500_000, label: 'deferred globe renderer' },
  { pattern: /^three\.webgpu-.*\.js$/, maximumBytes: 700_000, label: 'optional WebGPU renderer' },
  { pattern: /^three\.tsl-.*\.js$/, maximumBytes: 50_000, label: 'optional WebGPU shader tools' },
];
const preloadedPaths = [...html.matchAll(/<link\b[^>]*>/g)]
  .map(([tag]) => tag)
  .filter((tag) => /\brel="modulepreload"/.test(tag))
  .map((tag) => tag.match(/\bhref="([^"]+)"/)?.[1])
  .filter((href) => href !== undefined);
for (const bundle of deferredBundles) {
  const fileName = assets.find((candidate) => bundle.pattern.test(candidate));
  if (!fileName) {
    fail(`could not find the ${bundle.label} bundle; update the budget check when its output name changes`);
    continue;
  }
  const size = assetSize(fileName);
  if (size > bundle.maximumBytes) fail(`${bundle.label} is ${(size / 1000).toFixed(0)} kB; maximum is ${(bundle.maximumBytes / 1000).toFixed(0)} kB`);
  const emittedPath = `./assets/${fileName}`;
  if (preloadedPaths.includes(emittedPath)) fail(`${bundle.label} is preloaded before its feature is opened`);
}

if (process.exitCode) process.exit();
console.log(`Bundle budgets passed: initial entry ${(entryBytes / 1000).toFixed(0)} kB; globe and WebGPU remain deferred.`);
