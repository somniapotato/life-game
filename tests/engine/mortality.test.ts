import { describe, expect, it } from 'vitest';
import { findCountry } from '../../miniprogram/engine/draw';
import {
  cumulativeHazard,
  expectancyOf,
  getParams,
  hazardAt,
  sampleDeathAge,
} from '../../miniprogram/engine/mortality';

const cases: Array<[string, 'male' | 'female', 1986 | 2026 | 2066]> = [
  ['CHN', 'male', 2026],
  ['CHN', 'female', 2026],
  ['IND', 'male', 2026],
  ['NGA', 'female', 2026],
  ['JPN', 'female', 2026],
  ['USA', 'male', 2026],
  ['AFG', 'male', 1986],
];

describe('mortality', () => {
  it('expectancy stays in a plausible range', () => {
    for (const [iso, sex, year] of cases) {
      const country = findCountry(iso);
      expect(country).toBeTruthy();
      const e0 = expectancyOf(country!, sex, year);
      expect(e0).toBeGreaterThan(20);
      expect(e0).toBeLessThan(100);
    }
  });

  it('hazards are non-negative and cumulative is monotonic', () => {
    const country = findCountry('CHN')!;
    const params = getParams(country, 'female', 2026);
    let prev = 0;
    for (let age = 0; age <= 110; age += 0.5) {
      const h = hazardAt(params, age);
      expect(h).toBeGreaterThanOrEqual(0);
      const cum = cumulativeHazard(params, age);
      expect(cum).toBeGreaterThanOrEqual(prev);
      prev = cum;
    }
  });

  it('sampled death ages center around country expectancy', () => {
    const country = findCountry('CHN')!;
    const e0 = expectancyOf(country, 'male', 2026);
    let sum = 0;
    const n = 3000;
    for (let i = 0; i < n; i++) sum += sampleDeathAge(country, 'male', 2026, `m-${i}`, 'death');
    const mean = sum / n;
    expect(Math.abs(mean - e0)).toBeLessThan(3);
  });

  it('realized infant and under-5 mortality match the source data', () => {
    const cases: Array<[string, 'male' | 'female', number, number]> = [
      ['NGA', 'female', 0.067, 0.101],
      ['AFG', 'male', 0.04, 0.051],
      ['IND', 'male', 0.021, 0.026],
    ];
    for (const [iso, sex, infant, under5] of cases) {
      const country = findCountry(iso)!;
      const n = 5000;
      let infantDeaths = 0;
      let under5Deaths = 0;
      for (let i = 0; i < n; i++) {
        const age = sampleDeathAge(country, sex, 2026, `imr-${iso}-${i}`, 'death');
        if (age < 1) infantDeaths++;
        if (age < 5) under5Deaths++;
      }
      expect(Math.abs(infantDeaths / n - infant)).toBeLessThan(0.012);
      expect(Math.abs(under5Deaths / n - under5)).toBeLessThan(0.018);
    }
  });

  it('high-mortality countries die younger than low-mortality countries', () => {
    const afg = findCountry('AFG')!;
    const jpn = findCountry('JPN')!;
    let afgSum = 0;
    let jpnSum = 0;
    const n = 1000;
    for (let i = 0; i < n; i++) {
      afgSum += sampleDeathAge(afg, 'male', 2026, `a-${i}`, 'death');
      jpnSum += sampleDeathAge(jpn, 'male', 2026, `j-${i}`, 'death');
    }
    expect(afgSum / n).toBeLessThan(jpnSum / n - 10);
  });
});
