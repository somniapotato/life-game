import { describe, expect, it } from 'vitest';
import { COUNTRIES } from '../../miniprogram/data/countries.generated';
import { drawCountry, resolveEra, TOTAL_BIRTHS, topBirthCountries } from '../../miniprogram/engine/draw';
import type { Settings } from '../../miniprogram/engine/types';

const settings: Settings = { era: 'today', weighting: 'births', minutes: 60 };

describe('draw', () => {
  it('resolves eras deterministically', () => {
    expect(resolveEra('x', 'past')).toBe(1986);
    expect(resolveEra('x', 'today')).toBe(2026);
    expect(resolveEra('x', 'future')).toBe(2066);
    expect(resolveEra('x', 'any')).toBe(resolveEra('x', 'any'));
  });

  it('same seed draws the same country', () => {
    const a = drawCountry('seed-abc', settings);
    const b = drawCountry('seed-abc', settings);
    expect(a.country.iso3).toBe(b.country.iso3);
    expect(a.year).toBe(b.year);
  });

  it('returns a valid probability', () => {
    for (let i = 0; i < 200; i++) {
      const draw = drawCountry(`p-${i}`, settings);
      expect(draw.probability).toBeGreaterThan(0);
      expect(draw.probability).toBeLessThanOrEqual(1);
    }
  });

  it('weights the draw by births', () => {
    const counts = new Map<string, number>();
    const n = 4000;
    for (let i = 0; i < n; i++) {
      const iso = drawCountry(`dist-${i}`, settings).country.iso3;
      counts.set(iso, (counts.get(iso) ?? 0) + 1);
    }
    const top = topBirthCountries(2026, 5);
    for (const { country, probability } of top) {
      const observed = (counts.get(country.iso3) ?? 0) / n;
      expect(Math.abs(observed - probability)).toBeLessThan(Math.max(0.015, probability * 0.35));
    }
  });

  it('has consistent total births', () => {
    const sum = COUNTRIES.reduce((acc, c) => acc + c.births[2026], 0);
    expect(TOTAL_BIRTHS[2026]).toBe(sum);
    expect(TOTAL_BIRTHS[2026]).toBeGreaterThan(131_000_000);
    expect(TOTAL_BIRTHS[2026]).toBeLessThan(134_000_000);
  });

  it('population weighting never returns zero-weight countries', () => {
    for (let i = 0; i < 200; i++) {
      const draw = drawCountry(`pop-${i}`, { ...settings, weighting: 'population' });
      expect(draw.country.population).toBeGreaterThan(0);
    }
  });
});
