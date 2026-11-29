import { spawnSync } from 'node:child_process';
import process from 'node:process';

const steps = [
  { label: 'TypeScript Type Check', command: 'npm run type-check' },
  { label: 'ESLint', command: 'npm run lint' },
  { label: 'Vitest Suite', command: 'npm run test' },
  { label: 'Production Build & Bundle Budget', command: 'npm run build' },
];

const startedAt = Date.now();

for (const step of steps) {
  console.log(`\n=== ${step.label} ===`);
  const result = spawnSync(step.command, {
    stdio: 'inherit',
    shell: true,
  });
  if (result.status !== 0) {
    console.error(`\n[FAIL] ${step.label} failed with exit code ${result.status ?? 1}.`);
    process.exit(result.status ?? 1);
  }
}

const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
console.log(`\n[PASS] All ${steps.length} verification steps passed in ${elapsedSec}s.`);
