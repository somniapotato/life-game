import { describe, expect, it } from 'vitest';
import { advance, choose, createGame, finish, reflect, summarize } from '../../miniprogram/engine/game';
import { getEvent } from '../../miniprogram/engine/events';
import type { GameState, Settings } from '../../miniprogram/engine/types';

const settings: Settings = { era: 'today', weighting: 'births', minutes: 60 };

function playManually(seed: string): GameState {
  let state = createGame(seed, settings);
  for (let i = 0; i < 1000 && state.phase === 'alive'; i++) {
    if (state.pending) {
      state = choose(state, i % (getEvent(state.pending)?.choices.length ?? 1));
    } else if (state.reflection !== null) {
      state = reflect(state, `反思 ${state.reflection}`);
    } else {
      state = advance(state, 5);
    }
  }
  return state;
}

describe('game', () => {
  it('creates a coherent starting state', () => {
    const state = createGame('hello-world', settings);
    expect(state.country.iso3.length).toBe(3);
    expect(state.age).toBe(0);
    expect(state.phase).toBe('alive');
    expect(state.family).toHaveLength(2);
    expect(state.family[0]!.role).toBe('mother');
    expect(state.family[1]!.role).toBe('father');
    expect(state.stats.health).toBe(75);
    expect(state.years).toHaveLength(1);
    expect(Number.isFinite(state.hazardBudget)).toBe(true);
  });

  it('is deterministic for the same seed', () => {
    const a = finish(createGame('determinism', settings));
    const b = finish(createGame('determinism', settings));
    expect(JSON.stringify(summarize(a))).toBe(JSON.stringify(summarize(b)));
  });

  it('varies across seeds', () => {
    const a = finish(createGame('seed-a', settings));
    const b = finish(createGame('seed-b', settings));
    expect(a.country.iso3 + a.name).not.toBe(b.country.iso3 + b.name);
  });

  it('always terminates with a plausible lifespan', () => {
    for (let i = 0; i < 400; i++) {
      const life = finish(createGame(`life-${i}`, settings));
      expect(life.phase).toBe('dead');
      expect(life.deathAge).not.toBeNull();
      expect(life.deathAge!).toBeGreaterThanOrEqual(0);
      expect(life.deathAge!).toBeLessThanOrEqual(110);
      expect(life.cause).toMatch(/childhood|illness|later/);
    }
  }, 60_000);

  it('never produces NaN or Infinity in yearly snapshots', () => {
    for (let i = 0; i < 200; i++) {
      const life = finish(createGame(`finite-${i}`, settings));
      for (const year of life.years) {
        for (const value of [
          year.age,
          year.income,
          year.expenses,
          year.change,
          year.worth,
          year.rank,
          year.worldRank,
          year.stats.health,
          year.stats.happiness,
          year.stats.knowledge,
          year.stats.relationships,
        ]) {
          expect(Number.isFinite(value)).toBe(true);
        }
      }
      expect(Number.isFinite(life.worth)).toBe(true);
      expect(Number.isFinite(life.income)).toBe(true);
    }
  }, 60_000);

  it('stops advancing while a decision is pending', () => {
    let state = createGame('pending-test', settings);
    let steps = 0;
    while (!state.pending && state.phase === 'alive' && steps++ < 100) {
      state = advance(state, 0.25);
    }
    expect(state.pending).toBeTruthy();
    const before = state.age;
    const after = advance(state, 5);
    expect(after.age).toBe(before);
  });

  it('a choice changes state and records history', () => {
    let state = createGame('choice-test', settings);
    let steps = 0;
    while (!state.pending && state.phase === 'alive' && steps++ < 100) {
      state = advance(state, 0.25);
    }
    const event = getEvent(state.pending)!;
    const before = { worth: state.worth, records: state.records.length };
    state = choose(state, 0);
    expect(state.events).toContain(event.id);
    expect(state.records.length).toBeGreaterThan(before.records);
    expect(state.pending !== event.id || state.pending === null).toBe(true);
  });

  it('manual play reaches death and produces a summary', () => {
    const life = playManually('manual-1');
    expect(life.phase).toBe('dead');
    const summary = summarize(life);
    expect(summary.lifespan).toBeGreaterThanOrEqual(0);
    expect(summary.expectancy).toBeGreaterThan(0);
    expect(summary.timeline.length).toBeGreaterThan(2);
    expect(summary.probability).toBeGreaterThan(0);
    expect(summary.timeline[0]!.text.length).toBeGreaterThan(0);
  });

  it('reflects at the scheduled ages when reached', () => {
    let state = createGame('reflect-test', settings);
    const seen = new Set<number>();
    for (let i = 0; i < 1000 && state.phase === 'alive'; i++) {
      if (state.pending) {
        state = choose(state, 0);
      } else if (state.reflection !== null) {
        seen.add(state.reflection);
        state = reflect(state, '记下了');
      } else {
        state = advance(state, 1);
      }
    }
    expect(seen.size).toBeGreaterThan(0);
    for (const age of seen) expect([5, 15, 30, 50, 70]).toContain(age);
  });
});
