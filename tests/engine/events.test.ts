import { describe, expect, it } from 'vitest';
import { EVENTS, EVENT_COPY } from '../../miniprogram/data/events.zh';
import { advance, choose, createGame, reflect } from '../../miniprogram/engine/game';
import { getEvent, nextEvent } from '../../miniprogram/engine/events';
import { rng } from '../../miniprogram/engine/rng';
import type { GameState, Settings } from '../../miniprogram/engine/types';

const settings: Settings = { era: 'today', weighting: 'births', minutes: 60 };

function playWithChoices(seed: string): GameState {
  let state = createGame(seed, settings);
  const random = rng(seed, 'test-choices');
  for (let i = 0; i < 1000 && state.phase === 'alive'; i++) {
    if (state.pending) {
      const event = getEvent(state.pending)!;
      state = choose(state, Math.floor(random() * event.choices.length));
    } else if (state.reflection !== null) {
      state = reflect(state, '');
    } else {
      state = advance(state, 1);
    }
  }
  return state;
}

describe('events data', () => {
  it('has unique ids and copy for every event', () => {
    const ids = new Set<string>();
    for (const event of EVENTS) {
      expect(ids.has(event.id)).toBe(false);
      ids.add(event.id);
      expect(EVENT_COPY[event.id]).toBeTruthy();
      expect(event.min).toBeLessThanOrEqual(event.max);
      expect(event.choices.length).toBeGreaterThanOrEqual(2);
      expect(event.choices.length).toBeLessThanOrEqual(3);
      for (const choice of event.choices) {
        expect(choice.label.length).toBeGreaterThan(0);
        expect(choice.odds).toBeGreaterThan(0);
        expect(choice.odds).toBeLessThanOrEqual(1);
      }
    }
  });

  it('covers all life stages', () => {
    expect(EVENTS.some((e) => e.max <= 12)).toBe(true);
    expect(EVENTS.some((e) => e.min >= 18 && e.max <= 35)).toBe(true);
    expect(EVENTS.some((e) => e.min >= 60)).toBe(true);
  });

  it('most events can be reached by a player who picks varied choices', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const life = playWithChoices(`reach-${i}`);
      for (const id of life.events) seen.add(id);
    }
    const unreachable = EVENTS.filter((e) => !seen.has(e.id)).map((e) => e.id);
    expect(unreachable.filter((id) => id !== 'century')).toEqual([]);
  }, 60_000);

  it('the century event is available at age 96 once earlier events are done', () => {
    const base = createGame('century-fixture', settings);
    const state: GameState = {
      ...base,
      age: 96,
      events: EVENTS.filter((e) => e.id !== 'century').map((e) => e.id),
      flags: [
        ...base.flags,
        'highschool',
        'university',
        'smoker',
        'chronic',
        'partner',
        'partnerAlive',
        'parent',
        'business',
        'debt',
      ],
      phase: 'alive',
      pending: null,
    };
    expect(nextEvent(state)?.id).toBe('century');
  });
});
