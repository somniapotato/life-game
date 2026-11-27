import { describe, expect, it } from 'vitest';
import { isValidSeed, newSeed, rng } from '../../miniprogram/engine/rng';

describe('rng', () => {
  it('same seed and domain produce the same sequence', () => {
    const a = rng('alpha-1', 'country');
    const b = rng('alpha-1', 'country');
    for (let i = 0; i < 200; i++) expect(a()).toBe(b());
  });

  it('different domains produce different sequences', () => {
    const a = rng('alpha-1', 'country');
    const b = rng('alpha-1', 'sex');
    let same = 0;
    for (let i = 0; i < 100; i++) if (a() === b()) same++;
    expect(same).toBeLessThan(3);
  });

  it('values stay in [0, 1)', () => {
    const random = rng('seed', 'x');
    for (let i = 0; i < 5000; i++) {
      const v = random();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('validates seeds', () => {
    expect(isValidSeed('abc_123-XYZ')).toBe(true);
    expect(isValidSeed('')).toBe(false);
    expect(isValidSeed('a'.repeat(65))).toBe(false);
    expect(isValidSeed('中文')).toBe(false);
    expect(isValidSeed('bad seed')).toBe(false);
  });

  it('generates valid new seeds', () => {
    for (let i = 0; i < 20; i++) expect(isValidSeed(newSeed())).toBe(true);
  });
});
