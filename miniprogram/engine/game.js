"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REFLECTION_AGES = void 0;
exports.gdpBase = gdpBase;
exports.rankPercentile = rankPercentile;
exports.createGame = createGame;
exports.setFocus = setFocus;
exports.choose = choose;
exports.advance = advance;
exports.die = die;
exports.reflect = reflect;
exports.finish = finish;
exports.summarize = summarize;
const draw_1 = require("./draw");
const events_1 = require("./events");
const mortality_1 = require("./mortality");
const names_1 = require("./names");
const rng_1 = require("./rng");
exports.REFLECTION_AGES = [5, 15, 30, 50, 70];
const FOCUS_EFFECTS = {
    work: { knowledge: 1, happiness: -2, health: -1 },
    balance: { health: 1, happiness: 1, relationships: 1 },
    family: { relationships: 3, happiness: 1 },
    health: { health: 3, happiness: 1 },
    study: { knowledge: 3, happiness: -1 },
    hobbies: { happiness: 3, knowledge: 1 },
    invest: { knowledge: 1, happiness: 1 },
};
const RELIGIONS = ['secular', 'christian', 'muslim', 'hindu', 'buddhist', 'local'];
const SOCIALS = ['mixed', 'small', 'moving'];
const RANK_TIERS = [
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
function gdpBase(country) {
    return Math.max(100, country.metrics.gdpPpp.value);
}
function rankPercentile(value, reference) {
    if (!Number.isFinite(value) || value <= 0)
        return 0;
    const ratio = value / reference;
    for (let i = 1; i < RANK_TIERS.length; i++) {
        const [x1, y1] = RANK_TIERS[i - 1];
        const [x2, y2] = RANK_TIERS[i];
        if (ratio <= x2) {
            const t = (ratio - x1) / (x2 - x1);
            return Math.round(y1 + t * (y2 - y1));
        }
    }
    return 99;
}
function clampStat(value) {
    return Math.max(0, Math.min(100, value));
}
function applyStats(state, delta) {
    if (!delta)
        return;
    for (const key of Object.keys(delta)) {
        const change = delta[key];
        if (change === undefined)
            continue;
        state.stats[key] = clampStat(state.stats[key] + change);
    }
}
function unique(values) {
    return Array.from(new Set(values));
}
function cloneState(state) {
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
function snapshot(state, expenses = 0, change = 0) {
    var _a, _b;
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
        icon: (_b = (_a = state.records.find((r) => Math.floor(r.age) === age && r.kind === 'milestone')) === null || _a === void 0 ? void 0 : _a.icon) !== null && _b !== void 0 ? _b : '',
    };
}
function makeParent(state, role) {
    var _a;
    const sex = role === 'mother' ? 'female' : 'male';
    const ownAge = (role === 'mother' ? 20 : 22) + Math.floor((0, rng_1.rng)(state.seed, `${role}:age`)() * 17);
    const name = (0, names_1.personName)(state.country, sex, state.seed, role);
    const deathAge = (0, mortality_1.sampleDeathAge)(state.country, sex, state.birthYear, state.seed, `${role}:death`, ownAge);
    const jobs = ['agriculture', 'industry', 'services', 'homework'];
    return {
        id: role,
        role,
        name,
        born: -ownAge,
        death: deathAge - ownAge,
        job: (_a = jobs[Math.floor((0, rng_1.rng)(state.seed, `${role}:job`)() * 4)]) !== null && _a !== void 0 ? _a : 'services',
    };
}
function createGame(seed, settings) {
    var _a, _b;
    if (!(0, rng_1.isValidSeed)(seed))
        throw new Error('Seed must use 1-64 letters, numbers, underscores or hyphens.');
    const draw = (0, draw_1.drawCountry)(seed, settings);
    const country = draw.country;
    const year = draw.year;
    const sexRatio = country.metrics.sexRatio.value || 1.05;
    const sex = (0, rng_1.rng)(seed, 'sex')() < sexRatio / (1 + sexRatio) ? 'male' : 'female';
    const state = {
        version: 2,
        seed,
        settings: { ...settings },
        country,
        probability: draw.probability,
        birthYear: year,
        month: 1 + Math.floor((0, rng_1.rng)(seed, 'month')() * 12),
        name: (0, names_1.personName)(country, sex, seed, 'self'),
        sex,
        urban: (0, rng_1.rng)(seed, 'urban')() < country.metrics.urban.value / 100,
        quintile: (1 + Math.floor((0, rng_1.rng)(seed, 'quintile')() * 5)),
        religion: RELIGIONS[Math.floor((0, rng_1.rng)(seed, 'religion')() * RELIGIONS.length)],
        social: SOCIALS[Math.floor((0, rng_1.rng)(seed, 'social')() * SOCIALS.length)],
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
        hazardBudget: (0, mortality_1.sampleBudget)(seed, 'mortality'),
        hazardSpent: 0,
        expectancy: (0, mortality_1.expectancyOf)(country, sex, year),
    };
    state.family = [makeParent(state, 'mother'), makeParent(state, 'father')];
    state.years = [snapshot(state)];
    state.pending = (_b = (_a = (0, events_1.nextEvent)(state)) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : null;
    return state;
}
function setFocus(state, focus) {
    if (state.phase !== 'alive')
        return state;
    return { ...state, focus };
}
function addFamily(state, role, eventId, option) {
    const id = `${role}-${state.family.length}`;
    if (role === 'pet') {
        const lifespan = 8 + (0, rng_1.rng)(state.seed, `${id}:death`)() * 10;
        state.family.push({
            id,
            role: 'pet',
            name: (0, names_1.petName)(state.seed, id),
            born: state.age,
            death: state.age + lifespan,
            job: 'noJob',
        });
        return;
    }
    const sex = (0, rng_1.rng)(state.seed, `${id}:sex`)() < 0.5 ? 'male' : 'female';
    const name = (0, names_1.personName)(state.country, sex, state.seed, `${eventId}:${option}:${id}`);
    if (role === 'partner') {
        const partnerAge = 22 + Math.floor((0, rng_1.rng)(state.seed, `${id}:age`)() * 10);
        const born = state.age - partnerAge;
        const ownDeath = (0, mortality_1.sampleDeathAge)(state.country, sex, state.birthYear, state.seed, `${id}:death`, partnerAge);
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
    const ownDeath = (0, mortality_1.sampleDeathAge)(state.country, sex, state.birthYear, state.seed, `${id}:death`, 0);
    state.family.push({
        id,
        role: 'child',
        name,
        born: state.age,
        death: state.age + ownDeath,
        job: 'noJob',
    });
}
function applyEffect(state, effect, eventId, option) {
    var _a;
    const gdp = gdpBase(state.country);
    applyStats(state, effect.stats);
    if (effect.money !== undefined)
        state.worth += Math.round(effect.money * gdp);
    if (effect.income !== undefined)
        state.income = Math.round(effect.income * gdp);
    if (effect.incomeMul !== undefined)
        state.income = Math.round(state.income * effect.incomeMul);
    if (effect.career !== undefined)
        state.career = effect.career;
    if (effect.education !== undefined)
        state.education = effect.education;
    if (effect.urban !== undefined)
        state.urban = effect.urban;
    if (effect.flags)
        state.flags = unique([...state.flags, ...effect.flags]);
    if (effect.remove)
        state.flags = state.flags.filter((flag) => !effect.remove.includes(flag));
    if (effect.family)
        addFamily(state, effect.family, eventId, option);
    if ((_a = effect.remove) === null || _a === void 0 ? void 0 : _a.includes('partner')) {
        for (const person of state.family) {
            if (person.role === 'partner' && person.departed === undefined)
                person.departed = state.age;
        }
    }
    if (state.worth < 0 && !state.flags.includes('debt'))
        state.flags.push('debt');
    if (state.worth >= 0)
        state.flags = state.flags.filter((flag) => flag !== 'debt');
}
function choose(state, optionIndex) {
    var _a, _b, _c, _d;
    if (state.phase !== 'alive' || !state.pending)
        return state;
    const event = (0, events_1.getEvent)(state.pending);
    if (!event)
        return state;
    const choice = event.choices[optionIndex];
    if (!choice)
        throw new Error('Invalid choice');
    const next = cloneState(state);
    const success = (0, rng_1.rng)(next.seed, `event:${event.id}:outcome:${optionIndex}`)() <
        (0, events_1.optionOdds)(next, event, optionIndex);
    const gdp = gdpBase(next.country);
    const cost = Math.round(((_a = choice.cost) !== null && _a !== void 0 ? _a : 0) * gdp);
    next.worth -= cost;
    const effect = success ? choice.success : ((_b = choice.failure) !== null && _b !== void 0 ? _b : { stats: { happiness: -3 } });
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
    next.pending = (_d = (_c = (0, events_1.nextEvent)(next)) === null || _c === void 0 ? void 0 : _c.id) !== null && _d !== void 0 ? _d : null;
    const wholeAge = Math.floor(next.age + 1e-9);
    if (next.pending === null &&
        exports.REFLECTION_AGES.includes(wholeAge) &&
        !(wholeAge in next.reflections)) {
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
function settleYear(state) {
    var _a, _b;
    const age = Math.floor(state.age + 1e-9);
    const gdp = gdpBase(state.country);
    const prevWorth = state.worth;
    applyStats(state, FOCUS_EFFECTS[state.focus]);
    let decay = age > 65 ? 1.8 : age > 40 ? 0.65 : 0.2;
    if (state.flags.includes('smoker'))
        decay += 1.4;
    if (state.flags.includes('chronic'))
        decay += 1.1;
    state.stats.health = clampStat(state.stats.health - decay);
    if (age < 18) {
        state.stats.knowledge = clampStat(state.stats.knowledge + (state.flags.includes('school') ? 2 : 0.7));
    }
    if (age === 23 && state.flags.includes('university') && state.education === 'tertiary') {
        if (!state.records.some((r) => r.key === 'graduated')) {
            state.records.unshift({ age, key: 'graduated', kind: 'milestone', icon: '✦' });
        }
    }
    if (state.income > 0) {
        state.income = Math.round(state.income * (state.focus === 'work' ? 1.035 : 1.012));
    }
    const childCount = state.family.filter((p) => p.role === 'child' && age - p.born < 18 && age < p.death).length;
    const expenses = age < 18
        ? 0
        : Math.round(gdp * (0.16 + childCount * 0.045) * (state.flags.includes('budget') ? 0.8 : 1));
    const taxes = Math.round(state.income * 0.15);
    const debtInterest = Math.round(Math.min(0, state.worth) * -0.04);
    const invest = state.focus === 'invest'
        ? Math.round(Math.max(0, state.worth) * ((0, rng_1.rng)(state.seed, `market:${age}`)() * 0.2 - 0.07))
        : 0;
    const outflow = expenses + taxes + debtInterest;
    state.worth += state.income - outflow + invest;
    if (state.worth < 0 && !state.flags.includes('debt'))
        state.flags.push('debt');
    if (state.worth >= 0)
        state.flags = state.flags.filter((flag) => flag !== 'debt');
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
            }
            else if (person.role === 'father') {
                state.flags = state.flags.filter((flag) => flag !== 'fatherAlive');
            }
            else if (person.role === 'partner') {
                state.flags = state.flags.filter((flag) => flag !== 'partner' && flag !== 'partnerAlive');
            }
            if (!state.flags.includes('motherAlive') && !state.flags.includes('fatherAlive')) {
                state.flags = state.flags.filter((flag) => flag !== 'parentAlive');
            }
        }
    });
    const quiet = Math.floor((0, rng_1.rng)(state.seed, `quiet:${age}`)() * 4);
    state.records.unshift({ age, key: `quiet${quiet}`, kind: 'quiet', icon: '·' });
    state.years.push(snapshot(state, outflow, state.worth - prevWorth));
    state.pending = (_b = (_a = (0, events_1.nextEvent)(state)) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : null;
    if (state.pending === null && exports.REFLECTION_AGES.includes(age) && !(age in state.reflections)) {
        state.reflection = age;
    }
}
function advance(state, years) {
    if (!Number.isFinite(years) || years < 0)
        throw new Error('Invalid elapsed years');
    if (state.phase !== 'alive' || state.pending || state.reflection !== null || years === 0) {
        return state;
    }
    const next = cloneState(state);
    const params = (0, mortality_1.getParams)(next.country, next.sex, next.birthYear);
    let remaining = Math.min(years, 120);
    let guard = 0;
    while (remaining > 1e-9 &&
        next.phase === 'alive' &&
        !next.pending &&
        next.reflection === null &&
        guard++ < 2000) {
        const step = Math.min(0.25, remaining);
        const oldWhole = Math.floor(next.age + 1e-9);
        const hazard = (0, mortality_1.hazardAt)(params, next.age);
        const modifier = (0, mortality_1.healthModifier)(next.stats.health, next.flags);
        next.hazardSpent += Math.round((hazard * step * modifier) / 100);
        next.age = Math.round((next.age + step) * 4) / 4;
        remaining -= step;
        if (next.hazardSpent >= next.hazardBudget || next.age >= mortality_1.MAX_AGE) {
            return die(next);
        }
        const newWhole = Math.floor(next.age + 1e-9);
        if (newWhole > oldWhole) {
            for (let year = oldWhole + 1; year <= newWhole; year++) {
                if (next.phase !== 'alive')
                    break;
                settleYear(next);
            }
        }
    }
    return next;
}
function die(state) {
    if (state.phase === 'dead')
        return state;
    const age = Math.min(mortality_1.MAX_AGE, Math.round(state.age * 4) / 4);
    state.phase = 'dead';
    state.age = age;
    state.deathAge = age;
    state.cause =
        age < 5 ? 'childhood' : state.stats.health < 30 || state.flags.includes('chronic') ? 'illness' : 'later';
    state.pending = null;
    state.reflection = null;
    state.records.unshift({ age, key: 'endRecord', kind: 'milestone', icon: '†' });
    const last = state.years[state.years.length - 1];
    if (last)
        state.years[state.years.length - 1] = { ...last, icon: '†' };
    return state;
}
function reflect(state, text) {
    if (state.reflection === null)
        return state;
    const next = cloneState(state);
    const age = state.reflection;
    next.reflections[age] = text.trim().slice(0, 200);
    next.reflection = null;
    return next;
}
function finish(state) {
    let current = state;
    for (let i = 0; i < 1000 && current.phase === 'alive'; i++) {
        if (current.pending) {
            const event = (0, events_1.getEvent)(current.pending);
            if (!event) {
                current = { ...current, pending: null };
                continue;
            }
            current = choose(current, (0, events_1.autoChoice)(current, event));
        }
        else if (current.reflection !== null) {
            current = reflect(current, '');
        }
        else {
            current = advance(current, 120);
        }
    }
    if (current.phase !== 'dead')
        current = die(current);
    return current;
}
function summarize(state) {
    var _a, _b, _c;
    const lifespan = (_a = state.deathAge) !== null && _a !== void 0 ? _a : state.age;
    const partner = state.family.find((p) => p.role === 'partner' && p.departed === undefined);
    const partnerStatus = partner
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
        text: (0, events_1.recordText)(state, record),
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
        countryRank: (_b = lastYear === null || lastYear === void 0 ? void 0 : lastYear.rank) !== null && _b !== void 0 ? _b : 0,
        worldRank: (_c = lastYear === null || lastYear === void 0 ? void 0 : lastYear.worldRank) !== null && _c !== void 0 ? _c : 0,
        recordCount: state.records.length,
        eventCount: state.events.length,
    };
}
