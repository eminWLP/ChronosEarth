import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const regionsSource = fs.readFileSync(path.resolve(process.cwd(), 'src/data/regions.ts'), 'utf8');
const intelTypesSource = fs.readFileSync(path.resolve(process.cwd(), 'src/types/intel.ts'), 'utf8');
const panelSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/intel/CountryListsTabs.tsx'), 'utf8');

describe('region data integrity', () => {
  it('static region reference data contains no unsourced live military or threat claims', () => {
    for (const field of [
      'status:',
      'controllingForce:',
      'contestedParties:',
      'frontlineZone:',
      'threatScore:',
      'militaryActivity:',
      'significance:',
      'population:',
      'provincesCount:',
      'climateOrGeo:',
    ]) {
      expect(regionsSource.includes(field), `Unexpected unsupported region field: ${field}`).toBe(false);
    }
    expect(regionsSource).not.toMatch(
      /Anlık (Canlı|Sıcak)|Füze Teyakkuzu|Harekât Alarmı|Sıcak Harekât Sahası|Cephe|Harekât Alanı|Savunma Sanayi/i
    );
    expect(panelSource).not.toMatch(/reg\.(significance|population|provincesCount|climateOrGeo)/);
    expect(panelSource).toMatch(/Sabit harita referansı/);
    expect(panelSource).toMatch(/sınır veya güncel kontrol alanı değildir/);
  });

  it('region interfaces expose geographic context and live provider-derived counts only', () => {
    expect(intelTypesSource).not.toMatch(/export type RegionOperationalStatus/);
    expect(intelTypesSource).not.toMatch(/export interface RegionMilitaryActivity/);
    const regionInterface = intelTypesSource.slice(
      intelTypesSource.indexOf('export interface RegionInfo'),
      intelTypesSource.indexOf('export interface StrategicChokepoint')
    );
    expect(regionInterface).not.toMatch(/significance|population|provincesCount|climateOrGeo|threatScore|frontline/i);
    expect(intelTypesSource).toMatch(/activeEventsCount\?: number/);
    expect(intelTypesSource).toMatch(/latestEventTitle\?: string/);
  });
});
