import { describe, expect, it } from 'vitest';
import { advance, choose, createGame, reflect, summarize } from '../../miniprogram/engine/game';
import { encodeChoices, replayLife } from '../../miniprogram/engine/replay';
import { getEvent } from '../../miniprogram/engine/events';
import { rng } from '../../miniprogram/engine/rng';
import type { GameState, Settings } from '../../miniprogram/engine/types';

const settings: Settings = { era: 'today', weighting: 'births', minutes: 60 };

function play(seed: string): GameState {
  let state = createGame(seed, settings);
  const random = rng(seed, 'manual');
  for (let i = 0; i < 1000 && state.phase === 'alive'; i++) {
    if (state.pending) {
      const event = getEvent(state.pending)!;
      state = choose(state, Math.floor(random() * event.choices.length));
    } else if (state.reflection !== null) {
      state = reflect(state, `反思 ${state.reflection}`);
    } else {
      state = advance(state, 1);
    }
  }
  return state;
}

function digest(life: GameState) {
  const summary = summarize(life);
  return {
    country: summary.country.iso3,
    name: summary.name,
    sex: summary.sex,
    lifespan: summary.lifespan,
    worth: summary.worth,
    events: life.records
      .filter((record) => record.event)
      .map((record) => [record.event, record.option, record.success]),
  };
}

describe('replay', () => {
  it('replays a player-created life exactly', () => {
    for (let i = 0; i < 25; i++) {
      const life = play(`share-${i}`);
      const code = encodeChoices(life);
      const replayed = replayLife(life.seed, settings, code);
      expect(digest(replayed)).toEqual(digest(life));
    }
  }, 60_000);

  it('falls back to automatic choices when the code is empty', () => {
    const life = replayLife('share-empty', settings, '');
    expect(life.phase).toBe('dead');
    expect(life.deathAge).not.toBeNull();
  });

  it('ignores invalid digits in the choice code', () => {
    const life = replayLife('share-bad', settings, 'xxxx99');
    expect(life.phase).toBe('dead');
  });
});
