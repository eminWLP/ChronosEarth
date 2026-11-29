import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const source = fs.readFileSync(path.resolve(process.cwd(), 'scripts/fetch-data.mjs'), 'utf8');
const parserStart = source.indexOf('function parseGdeltDate(');
const parserEnd = source.indexOf('\nfunction normalizeNameKey(', parserStart);
const parserSource = source.slice(parserStart, parserEnd);
const parserModule = { exports: {} as { parseGdeltDate: (value?: string) => string | null } };
new Function('exports', `${parserSource}\nexports.parseGdeltDate = parseGdeltDate;`)(parserModule.exports);

describe('offline data generator', () => {
  it('skips GDELT entries without a valid source date', () => {
    expect(parserModule.exports.parseGdeltDate('20261122T120000Z')).toBe('2026-11-22T12:00:00.000Z');
    expect(parserModule.exports.parseGdeltDate(undefined)).toBeNull();
    expect(parserModule.exports.parseGdeltDate('invalid')).toBeNull();
    expect(parserModule.exports.parseGdeltDate('20261340T990000Z')).toBeNull();
  });
});
