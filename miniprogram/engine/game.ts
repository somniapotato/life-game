import { drawCountry, TOTAL_BIRTHS } from './draw';
import { autoChoice, getEvent, nextEvent, optionOdds, recordText } from './events';
import {
  healthModifier,
  hazardAt,
  getParams,
  sampleBudget,
  sampleDeathAge,
  expectancyOf,
  MAX_AGE,
} from './mortality';
import { personName, petName } from './names';
import { isValidSeed, rng } from './rng';
import type {
  Career,
  Choice,
  Country,
  Education,
  Effect,
  EraYear,
  Focus,
  GameState,
  LifeRecord,
  LifeSummary,
  Person,
  Religion,
  Settings,
  Sex,
  SocialMobility,
  Stats,
  YearSnapshot,
} from './types';

export const REFLECTION_AGES = [5, 15, 30, 50, 70];

const FOCUS_EFFECTS: Record<Focus, Partial<Stats>> = {
  work: { knowledge: 1, happiness: -2, health: -1 },
  balance: { health: 1, happiness: 1, relationships: 1 },
  family: { relationships: 3, happiness: 1 },
  health: { health: 3, happiness: 1 },
  study: { knowledge: 3, happiness: -1 },
  hobbies: { happiness: 3, knowledge: 1 },
  invest: { knowledge: 1, happiness: 1 },
};

const RELIGIONS: Religion[] = ['secular', 'christian', 'muslim', 'hindu', 'buddhist', 'local'];
const SOCIALS: SocialMobility[] = ['mixed', 'small', 'moving'];

const RANK_TIERS: Array<[number, number]> = [
  [0, 2],
  [0.25, 8],
  [0.5, 22],
  [0.75, 38],
  [1, 50],
  [1.5, 68],
  [2, 78],
  [3, 87],
  [5, 94],
  [8, 97],
  [12, 99],
];

export function gdpBase(country: Country): number {
  return Math.max(100, country.metrics.gdpPpp.value);
}

export function rankPercentile(value: number, reference: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const ratio = value / reference;
  for (let i = 1; i < RANK_TIERS.length; i++) {
    const [x1, y1] = RANK_TIERS[i - 1]!;
    const [x2, y2] = RANK_TIERS[i]!;
    if (ratio <= x2) {
      const t = (ratio - x1) / (x2 - x1);
      return Math.round(y1 + t * (y2 - y1));
    }
  }
  return 99;
}

function clampStat(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function applyStats(state: GameState, delta: Partial<Stats> | undefined): void {
  if (!delta) return;
  for (const key of Object.keys(delta) as Array<keyof Stats>) {
    const change = delta[key];
    if (change === undefined) continue;
    state.stats[key] = clampStat(state.stats[key] + change);
  }
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

function cloneState(state: GameState): GameState {
  return {
    ...state,
    settings: { ...state.settings },
    stats: { ...state.stats },
    family: state.family.map((p) => ({ ...p })),
    flags: [...state.flags],
    events: [...state.events],
    records: state.records.map((r) => ({ ...r })),
    years: state.years.map((y) => ({
      ...y,
      stats: { ...y.stats },
      family: y.family.map((p) => ({ ...p })),
    })),
    reflections: { ...state.reflections },
  };
}

function snapshot(state: GameState, expenses = 0, change = 0): YearSnapshot {
  const gdp = gdpBase(state.country);
  const age = Math.floor(state.age);
  return {
    age,
    stats: { ...state.stats },
    peakHappiness: state.stats.happiness,
    income: state.income,
    expenses,
    change,
    worth: state.worth,
    rank: rankPercentile(state.income, gdp * 0.45),
    worldRank: rankPercentile(state.income, 12000),
    urban: state.urban,
    ownsHome: state.flags.includes('home'),
    family: state.family.map((p) => ({ ...p })),
    icon:
      state.records.find(
        (r) => Math.floor(r.age) === age && r.kind === 'milestone',
      )?.icon ?? '',
  };
}

function makeParent(state: GameState, role: 'mother' | 'father'): Person {
  const sex: Sex = role === 'mother' ? 'female' : 'male';
  const ownAge = (role === 'mother' ? 20 : 22) + Math.floor(rng(state.seed, `${role}:age`)() * 17);
  const name = personName(state.country, sex, state.seed, role);
  const deathAge = sampleDeathAge(
    state.country,
    sex,
    state.birthYear,
    state.seed,
    `${role}:death`,
    ownAge,
  );
  const jobs: Career[] = ['agriculture', 'industry', 'services', 'homework'];
  return {
    id: role,
    role,
    name,
    born: -ownAge,
    death: deathAge - ownAge,
    job: jobs[Math.floor(rng(state.seed, `${role}:job`)() * 4)] ?? 'services',
  };
}

export function createGame(seed: string, settings: Settings): GameState {
  if (!isValidSeed(seed)) throw new Error('Seed must use 1-64 letters, numbers, underscores or hyphens.');
  const draw = drawCountry(seed, settings);
  const country = draw.country;
  const year = draw.year;
  const sexRatio = country.metrics.sexRatio.value || 1.05;
  const sex: Sex = rng(seed, 'sex')() < sexRatio / (1 + sexRatio) ? 'male' : 'female';
  const state: GameState = {
    version: 2,
    seed,
    settings: { ...settings },
    country,
    probability: draw.probability,
    birthYear: year,
    month: 1 + Math.floor(rng(seed, 'month')() * 12),
    name: personName(country, sex, seed, 'self'),
    sex,
    urban: rng(seed, 'urban')() < country.metrics.urban.value / 100,
    quintile: (1 + Math.floor(rng(seed, 'quintile')() * 5)) as 1 | 2 | 3 | 4 | 5,
    religion: RELIGIONS[Math.floor(rng(seed, 'religion')() * RELIGIONS.length)] as Religion,
    social: SOCIALS[Math.floor(rng(seed, 'social')() * SOCIALS.length)] as SocialMobility,
    family: [],
    age: 0,
    phase: 'alive',
    stats: { health: 75, happiness: 64, knowledge: 5, relationships: 65 },
    focus: 'balance',
    income: 0,
    worth: 0,
    pendingCosts: 0,
    career: 'noJob',
    education: 'noSchool',
    flags: ['motherAlive', 'fatherAlive', 'parentAlive'],
    events: [],
    pending: null,
    records: [{ age: 0, key: 'bornRecord', kind: 'milestone', icon: '✦' }],
    years: [],
    reflections: {},
    reflection: null,
    deathAge: null,
    cause: null,
    hazardBudget: sampleBudget(seed, 'mortality'),
    hazardSpent: 0,
    expectancy: expectancyOf(country, sex, year),
  };
  state.family = [makeParent(state, 'mother'), makeParent(state, 'father')];
  state.years = [snapshot(state)];
  state.pending = nextEvent(state)?.id ?? null;
  return state;
}

export function setFocus(state: GameState, focus: Focus): GameState {
  if (state.phase !== 'alive') return state;
  return { ...state, focus };
}

function addFamily(state: GameState, role: 'partner' | 'child' | 'pet', eventId: string, option: number): void {
  const id = `${role}-${state.family.length}`;
  if (role === 'pet') {
    const lifespan = 8 + rng(state.seed, `${id}:death`)() * 10;
    state.family.push({
      id,
      role: 'pet',
      name: petName(state.seed, id),
      born: state.age,
      death: state.age + lifespan,
      job: 'noJob',
    });
    return;
  }
  const sex: Sex = rng(state.seed, `${id}:sex`)() < 0.5 ? 'male' : 'female';
  const name = personName(state.country, sex, state.seed, `${eventId}:${option}:${id}`);
  if (role === 'partner') {
    const partnerAge = 22 + Math.floor(rng(state.seed, `${id}:age`)() * 10);
    const born = state.age - partnerAge;
    const ownDeath = sampleDeathAge(
      state.country,
      sex,
      state.birthYear,
      state.seed,
      `${id}:death`,
      partnerAge,
    );
    state.family.push({
      id,
      role: 'partner',
      name,
      born,
      death: born + ownDeath,
      job: 'services',
    });
    state.flags = unique([...state.flags, 'partner', 'partnerAlive']);
    return;
  }
  const ownDeath = sampleDeathAge(state.country, sex, state.birthYear, state.seed, `${id}:death`, 0);
  state.family.push({
    id,
    role: 'child',
    name,
    born: state.age,
    death: state.age + ownDeath,
    job: 'noJob',
  });
}

function applyEffect(state: GameState, effect: Effect, eventId: string, option: number): void {
  const gdp = gdpBase(state.country);
  applyStats(state, effect.stats);
  if (effect.money !== undefined) state.worth += Math.round(effect.money * gdp);
  if (effect.income !== undefined) state.income = Math.round(effect.income * gdp);
  if (effect.incomeMul !== undefined) state.income = Math.round(state.income * effect.incomeMul);
  if (effect.career !== undefined) state.career = effect.career;
  if (effect.education !== undefined) state.education = effect.education;
  if (effect.urban !== undefined) state.urban = effect.urban;
  if (effect.flags) state.flags = unique([...state.flags, ...effect.flags]);
  if (effect.remove) state.flags = state.flags.filter((flag) => !effect.remove!.includes(flag));
  if (effect.family) addFamily(state, effect.family, eventId, option);
  if (effect.remove?.includes('partner')) {
    for (const person of state.family) {
      if (person.role === 'partner' && person.departed === undefined) person.departed = state.age;
    }
  }
  if (state.worth < 0 && !state.flags.includes('debt')) state.flags.push('debt');
  if (state.worth >= 0) state.flags = state.flags.filter((flag) => flag !== 'debt');
}

export function choose(state: GameState, optionIndex: number): GameState {
  if (state.phase !== 'alive' || !state.pending) return state;
  const event = getEvent(state.pending);
  if (!event) return state;
  const choice: Choice | undefined = event.choices[optionIndex];
  if (!choice) throw new Error('Invalid choice');
  const next = cloneState(state);
  const success =
    rng(next.seed, `event:${event.id}:outcome:${optionIndex}`)() <
    optionOdds(next, event, optionIndex);
  const gdp = gdpBase(next.country);
  const cost = Math.round((choice.cost ?? 0) * gdp);
  next.worth -= cost;
  const effect = success ? choice.success : (choice.failure ?? { stats: { happiness: -3 } });
  applyEffect(next, effect, event.id, optionIndex);
  next.events.push(event.id);
  const icon = effect.family ? '♥' : effect.income !== undefined || effect.incomeMul !== undefined ? '$' : '✦';
  next.records.unshift({
    age: next.age,
    key: event.id,
    event: event.id,
    option: optionIndex,
    success,
    kind: success ? 'event' : 'bad',
    icon,
    ...(cost !== 0 ? { amount: -cost } : {}),
  });
  next.pending = nextEvent(next)?.id ?? null;
  const wholeAge = Math.floor(next.age + 1e-9);
  if (
    next.pending === null &&
    REFLECTION_AGES.includes(wholeAge) &&
    !(wholeAge in next.reflections)
  ) {
    next.reflection = wholeAge;
  }

  const last = next.years[next.years.length - 1];
  if (last) {
    const delta = next.worth - state.worth;
    next.years[next.years.length - 1] = {
      ...snapshot(next),
      income: last.income,
      expenses: last.expenses - delta,
      change: last.change + delta,
    };
  }
  return next;
}

function settleYear(state: GameState): void {
  const age = Math.floor(state.age + 1e-9);
  const gdp = gdpBase(state.country);
  const prevWorth = state.worth;

  applyStats(state, FOCUS_EFFECTS[state.focus]);

  let decay = age > 65 ? 1.8 : age > 40 ? 0.65 : 0.2;
  if (state.flags.includes('smoker')) decay += 1.4;
  if (state.flags.includes('chronic')) decay += 1.1;
  state.stats.health = clampStat(state.stats.health - decay);

  if (age < 18) {
    state.stats.knowledge = clampStat(
      state.stats.knowledge + (state.flags.includes('school') ? 2 : 0.7),
    );
  }

  if (age === 23 && state.flags.includes('university') && state.education === 'tertiary') {
    if (!state.records.some((r) => r.key === 'graduated')) {
      state.records.unshift({ age, key: 'graduated', kind: 'milestone', icon: '✦' });
    }
  }

  if (state.income > 0) {
    state.income = Math.round(state.income * (state.focus === 'work' ? 1.035 : 1.012));
  }

  const childCount = state.family.filter(
    (p) => p.role === 'child' && age - p.born < 18 && age < p.death,
  ).length;
  const expenses =
    age < 18
      ? 0
      : Math.round(gdp * (0.16 + childCount * 0.045) * (state.flags.includes('budget') ? 0.8 : 1));
  const taxes = Math.round(state.income * 0.15);
  const debtInterest = Math.round(Math.min(0, state.worth) * -0.04);
  const invest =
    state.focus === 'invest'
      ? Math.round(Math.max(0, state.worth) * (rng(state.seed, `market:${age}`)() * 0.2 - 0.07))
      : 0;
  const outflow = expenses + taxes + debtInterest;
  state.worth += state.income - outflow + invest;
  if (state.worth < 0 && !state.flags.includes('debt')) state.flags.push('debt');
  if (state.worth >= 0) state.flags = state.flags.filter((flag) => flag !== 'debt');

  state.family.forEach((person, index) => {
    if (person.death <= age && person.death > age - 1) {
      state.stats.happiness = clampStat(state.stats.happiness - 7);
      state.records.unshift({
        age,
        key: person.role === 'pet' ? 'petLoss' : 'familyLoss',
        kind: 'bad',
        icon: '†',
        option: index,
      });
      if (person.role === 'mother') {
        state.flags = state.flags.filter((flag) => flag !== 'motherAlive');
      } else if (person.role === 'father') {
        state.flags = state.flags.filter((flag) => flag !== 'fatherAlive');
      } else if (person.role === 'partner') {
        state.flags = state.flags.filter((flag) => flag !== 'partner' && flag !== 'partnerAlive');
      }
      if (!state.flags.includes('motherAlive') && !state.flags.includes('fatherAlive')) {
        state.flags = state.flags.filter((flag) => flag !== 'parentAlive');
      }
    }
  });

  const quiet = Math.floor(rng(state.seed, `quiet:${age}`)() * 4);
  state.records.unshift({ age, key: `quiet${quiet}`, kind: 'quiet', icon: '·' });
  state.years.push(snapshot(state, outflow, state.worth - prevWorth));

  state.pending = nextEvent(state)?.id ?? null;
  if (state.pending === null && REFLECTION_AGES.includes(age) && !(age in state.reflections)) {
    state.reflection = age;
  }
}

export function advance(state: GameState, years: number): GameState {
  if (!Number.isFinite(years) || years < 0) throw new Error('Invalid elapsed years');
  if (state.phase !== 'alive' || state.pending || state.reflection !== null || years === 0) {
    return state;
  }
  const next = cloneState(state);
  const params = getParams(next.country, next.sex, next.birthYear);
  let remaining = Math.min(years, 120);
  let guard = 0;

  while (
    remaining > 1e-9 &&
    next.phase === 'alive' &&
    !next.pending &&
    next.reflection === null &&
    guard++ < 2000
  ) {
    const step = Math.min(0.25, remaining);
    const oldWhole = Math.floor(next.age + 1e-9);
    const hazard = hazardAt(params, next.age);
    const modifier = healthModifier(next.stats.health, next.flags);
    next.hazardSpent += Math.round((hazard * step * modifier) / 100);
    next.age = Math.round((next.age + step) * 4) / 4;
    remaining -= step;

    if (next.hazardSpent >= next.hazardBudget || next.age >= MAX_AGE) {
      return die(next);
    }

    const newWhole = Math.floor(next.age + 1e-9);
    if (newWhole > oldWhole) {
      for (let year = oldWhole + 1; year <= newWhole; year++) {
        if (next.phase !== 'alive') break;
        settleYear(next);
      }
    }
  }
  return next;
}

export function die(state: GameState): GameState {
  if (state.phase === 'dead') return state;
  const age = Math.min(MAX_AGE, Math.round(state.age * 4) / 4);
  state.phase = 'dead';
  state.age = age;
  state.deathAge = age;
  state.cause =
    age < 5 ? 'childhood' : state.stats.health < 30 || state.flags.includes('chronic') ? 'illness' : 'later';
  state.pending = null;
  state.reflection = null;
  state.records.unshift({ age, key: 'endRecord', kind: 'milestone', icon: '†' });
  const last = state.years[state.years.length - 1];
  if (last) state.years[state.years.length - 1] = { ...last, icon: '†' };
  return state;
}

export function reflect(state: GameState, text: string): GameState {
  if (state.reflection === null) return state;
  const next = cloneState(state);
  const age = state.reflection;
  next.reflections[age] = text.trim().slice(0, 200);
  next.reflection = null;
  return next;
}

export function finish(state: GameState): GameState {
  let current = state;
  for (let i = 0; i < 1000 && current.phase === 'alive'; i++) {
    if (current.pending) {
      const event = getEvent(current.pending);
      if (!event) {
        current = { ...current, pending: null };
        continue;
      }
      current = choose(current, autoChoice(current, event));
    } else if (current.reflection !== null) {
      current = reflect(current, '');
    } else {
      current = advance(current, 120);
    }
  }
  if (current.phase !== 'dead') current = die(current);
  return current;
}

export function summarize(state: GameState): LifeSummary {
  const lifespan = state.deathAge ?? state.age;
  const partner = state.family.find((p) => p.role === 'partner' && p.departed === undefined);
  const partnerStatus: 'alive' | 'lost' | 'none' = partner
    ? partner.death > lifespan
      ? 'alive'
      : 'lost'
    : 'none';
  const lastYear = state.years[state.years.length - 1];
  const timeline = [...state.records]
    .sort((a, b) => a.age - b.age)
    .map((record) => ({
      age: record.age,
      key: record.key,
      kind: record.kind,
      icon: record.icon,
      text: recordText(state, record),
    }));
  return {
    seed: state.seed,
    country: state.country,
    birthYear: state.birthYear,
    name: state.name,
    sex: state.sex,
    urban: state.urban,
    lifespan,
    expectancy: state.expectancy,
    difference: Math.round((lifespan - state.expectancy) * 10) / 10,
    education: state.education,
    career: state.career,
    probability: state.probability,
    deathCause: state.cause,
    peakHappiness: state.years.reduce((max, y) => Math.max(max, y.peakHappiness), 0),
    worth: state.worth,
    income: state.income,
    children: state.family.filter((p) => p.role === 'child').length,
    partnerAge: partner ? Math.round(lifespan - partner.born) : null,
    partnerStatus,
    timeline,
    years: state.years,
    countryRank: lastYear?.rank ?? 0,
    worldRank: lastYear?.worldRank ?? 0,
    recordCount: state.records.length,
    eventCount: state.events.length,
  };
}

