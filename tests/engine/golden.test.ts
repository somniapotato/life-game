import { describe, expect, it } from 'vitest';
import golden from '../fixtures/golden-seeds.json';
import { createGame, finish } from '../../miniprogram/engine/game';
import type { EraSetting, Settings, Weighting } from '../../miniprogram/engine/types';

interface GoldenCase {
  seed: string;
  settings: { era: EraSetting; weighting: Weighting; minutes: 30 | 60 | 90 };
  country: string;
  name: string;
  sex: string;
  urban: boolean;
  birthYear: number;
  age: number | null;
  cause: string | null;
  education: string;
  career: string;
  worth: number;
  income: number;
  events: Array<[string, number, number]>;
}

function digest(settings: Settings & { seed: string }) {
  const life = finish(createGame(settings.seed, settings));
  return {
    seed: settings.seed,
    settings: {
      era: settings.era,
      weighting: settings.weighting,
      minutes: settings.minutes,
    },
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
    events: life.records
      .filter((r) => r.event)
      .slice()
      .reverse()
      .map((r) => [r.event, r.option ?? 0, r.success ? 1 : 0]),
  };
}

describe('golden seeds', () => {
  for (const item of golden as GoldenCase[]) {
    it(`replays ${item.seed}`, () => {
      const settings: Settings & { seed: string } = {
        ...item.settings,
        seed: item.seed,
      };
      const actual = digest(settings);
      expect(actual).toEqual(item);
    });
  }
});
