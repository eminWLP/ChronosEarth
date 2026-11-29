import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const workflow = fs.readFileSync(path.resolve(process.cwd(), '.github/workflows/ci.yml'), 'utf8');

describe('CI workflow', () => {
  it('runs the project test, lint, type-check, and production build scripts', () => {
    for (const command of ['npm run test', 'npm run lint', 'npm run type-check', 'npm run build']) {
      expect(workflow).toContain(`run: ${command}`);
    }
  });
});
