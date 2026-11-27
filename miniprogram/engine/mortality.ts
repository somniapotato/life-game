import { EXP_SHAPE, HAZARD_QUANTILES, MORTALITY } from '../data/mortality.generated';
import { rng } from './rng';
import type { Country, EraYear, MortalityParams, Sex } from './types';

const FALLBACK: MortalityParams = [5411, 342, 204, 44543, 764];
const MAX_AGE = 110;
const SCALE = 1e6;
const HAZARD_CAP = 3 * SCALE;

const ERA_INDEX: Record<EraYear, 0 | 1 | 2> = { 1986: 0, 2026: 1, 2066: 2 };

export function getParams(country: Country, sex: Sex, year: EraYear): MortalityParams {
  const entry = MORTALITY[country.iso3];
  const list = entry?.[sex];
  const params = list?.[ERA_INDEX[year]];
  return params ?? FALLBACK;
}

export function hazardAtInt(params: MortalityParams, age: number): number {
  if (age < 1) return params[0];
  if (age < 5) return params[1];
  const idx = Math.min(MAX_AGE, Math.max(0, Math.floor(age)));
  const shape = EXP_SHAPE[idx] ?? 0;
  const value = params[2] + Math.round((params[3] * shape) / SCALE);
  return Math.min(HAZARD_CAP, Math.max(0, value));
}

export function hazardAt(params: MortalityParams, age: number): number {
  // 0–4 岁是分段常数（与构建期校准一致），不能做线性插值，否则婴儿死亡率会被抹低。
  if (age < 5) return hazardAtInt(params, age);
  const whole = Math.floor(age);
  const frac = age - whole;
  if (frac <= 0) return hazardAtInt(params, whole);
  const a = hazardAtInt(params, whole);
  const b = hazardAtInt(params, whole + 1);
  return Math.round(a + (b - a) * frac);
}

export function cumulativeHazard(params: MortalityParams, age: number): number {
  const whole = Math.floor(age);
  let sum = 0;
  for (let a = 0; a < whole; a++) sum += hazardAtInt(params, a);
  sum += hazardAtInt(params, whole) * (age - whole);
  return sum;
}

export function expectancyOf(country: Country, sex: Sex, year: EraYear): number {
  const params = getParams(country, sex, year);
  return params[4] / 10;
}

/** 抽样一个 hazard budget：指数分布的离散分位数表，避免运行时 Math.log。 */
export function sampleBudget(seed: string, domain: string): number {
  const r = rng(seed, domain)();
  return HAZARD_QUANTILES[Math.floor(r * HAZARD_QUANTILES.length)] ?? 693147;
}

/** 给定起点年龄，抽一个死亡年龄。用于父母/伴侣/子女。 */
export function sampleDeathAge(
  country: Country,
  sex: Sex,
  year: EraYear,
  seed: string,
  domain: string,
  startAge = 0,
): number {
  const params = getParams(country, sex, year);
  const base = cumulativeHazard(params, startAge);
  const budget = base + sampleBudget(seed, domain);
  let spent = base;
  for (let age = startAge; age < MAX_AGE; age += 0.25) {
    spent += hazardAt(params, age) * 0.25;
    if (spent >= budget) return Math.round(age * 4) / 4;
  }
  return MAX_AGE;
}

export function healthModifier(health: number, flags: readonly string[]): number {
  let mod = 100 + Math.round((75 - health) * 2);
  if (flags.includes('smoker')) mod = Math.round(mod * 1.18);
  if (flags.includes('chronic')) mod = Math.round(mod * 1.12);
  return Math.max(50, Math.min(240, mod));
}

export { MAX_AGE };
