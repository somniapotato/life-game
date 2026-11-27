import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, finish } from '../miniprogram/engine/game';
import type { EraSetting, Weighting } from '../miniprogram/engine/types';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const CASES: Array<{ seed: string; era: EraSetting; weighting: Weighting; minutes: 30 | 60 | 90 }> = [
  { seed: 'golden-001', era: 'today', weighting: 'births', minutes: 60 },
  { seed: 'golden-002', era: 'past', weighting: 'births', minutes: 60 },
  { seed: 'golden-003', era: 'future', weighting: 'births', minutes: 60 },
  { seed: 'golden-004', era: 'today', weighting: 'population', minutes: 30 },
  { seed: 'golden-005', era: 'any', weighting: 'births', minutes: 90 },
  { seed: 'golden-006', era: 'today', weighting: 'births', minutes: 60 },
  { seed: 'golden-007', era: 'past', weighting: 'population', minutes: 60 },
  { seed: 'golden-008', era: 'future', weighting: 'births', minutes: 30 },
  { seed: 'golden-009', era: 'any', weighting: 'population', minutes: 60 },
  { seed: 'golden-010', era: 'today', weighting: 'births', minutes: 30 },
];

const golden = CASES.map((settings) => {
  const life = finish(createGame(settings.seed, settings));
  const events = life.records
    .filter((r) => r.event)
    .slice()
    .reverse()
    .map((r) => [r.event, r.option ?? 0, r.success ? 1 : 0]);
  return {
    seed: settings.seed,
    settings: { era: settings.era, weighting: settings.weighting, minutes: settings.minutes },
    country: life.country.iso3,
    name: life.name,
    sex: life.sex,
    urban: life.urban,
    birthYear: life.birthYear,
    age: life.deathAge,
    cause: life.cause,
    education: life.education,
    career: life.career,
    worth: life.worth,
    income: life.income,
    events,
  };
});

const out = resolve(ROOT, 'tests/fixtures/golden-seeds.json');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify(golden, null, 2)}\n`);
console.log(`Wrote ${golden.length} golden lives to ${out}`);
