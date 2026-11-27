import { NAME_POOLS, PET_NAMES, poolKeyFor } from '../data/name-pools';
import { pick, rng } from './rng';
import type { Country, Sex } from './types';

export function personName(country: Country, sex: Sex, seed: string, domain: string): string {
  const key = poolKeyFor(country.iso3, country.region);
  const pool = NAME_POOLS[key] ?? NAME_POOLS.GEN!;
  const random = rng(seed, `name:${domain}`);
  const given = pick(random, sex === 'male' ? pool.male : pool.female);
  const surname = pick(random, pool.surname);
  return pool.order === 'family-first' ? `${surname}${given}` : `${given} ${surname}`;
}

export function petName(seed: string, domain: string): string {
  return pick(rng(seed, `pet:${domain}`), PET_NAMES);
}
