import { describe, it, expect } from 'vitest';
import { getSubsolarPoint } from '../src/services/sunPosition';

describe('sun position', () => {
  it('subsolar point follows the seasonal solstice and stays within geographic bounds', () => {
    const june = getSubsolarPoint(new Date('2026-06-21T12:00:00Z'));
    const december = getSubsolarPoint(new Date('2026-12-21T12:00:00Z'));

    expect(june.lat).toBeGreaterThan(22);
    expect(june.lat).toBeLessThan(24);
    expect(december.lat).toBeLessThan(-22);
    expect(december.lat).toBeGreaterThan(-24);
    expect(june.lng).toBeGreaterThanOrEqual(-180);
    expect(june.lng).toBeLessThanOrEqual(180);
    expect(december.lng).toBeGreaterThanOrEqual(-180);
    expect(december.lng).toBeLessThanOrEqual(180);
  });

  it('subsolar point is finite for valid dates and rejects invalid dates', () => {
    const equinox = getSubsolarPoint(new Date('2026-03-20T12:00:00Z'));

    expect(Number.isFinite(equinox.lat)).toBe(true);
    expect(Number.isFinite(equinox.lng)).toBe(true);
    expect(Math.abs(equinox.lat)).toBeLessThan(2);
    expect(() => getSubsolarPoint(new Date(Number.NaN))).toThrow(RangeError);
  });
});
