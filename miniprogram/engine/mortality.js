"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_AGE = void 0;
exports.getParams = getParams;
exports.hazardAtInt = hazardAtInt;
exports.hazardAt = hazardAt;
exports.cumulativeHazard = cumulativeHazard;
exports.expectancyOf = expectancyOf;
exports.sampleBudget = sampleBudget;
exports.sampleDeathAge = sampleDeathAge;
exports.healthModifier = healthModifier;
const mortality_generated_1 = require("../data/mortality.generated");
const rng_1 = require("./rng");
const FALLBACK = [5411, 342, 204, 44543, 764];
const MAX_AGE = 110;
exports.MAX_AGE = MAX_AGE;
const SCALE = 1e6;
const HAZARD_CAP = 3 * SCALE;
const ERA_INDEX = { 1986: 0, 2026: 1, 2066: 2 };
function getParams(country, sex, year) {
    const entry = mortality_generated_1.MORTALITY[country.iso3];
    const list = entry === null || entry === void 0 ? void 0 : entry[sex];
    const params = list === null || list === void 0 ? void 0 : list[ERA_INDEX[year]];
    return params !== null && params !== void 0 ? params : FALLBACK;
}
function hazardAtInt(params, age) {
    var _a;
    if (age < 1)
        return params[0];
    if (age < 5)
        return params[1];
    const idx = Math.min(MAX_AGE, Math.max(0, Math.floor(age)));
    const shape = (_a = mortality_generated_1.EXP_SHAPE[idx]) !== null && _a !== void 0 ? _a : 0;
    const value = params[2] + Math.round((params[3] * shape) / SCALE);
    return Math.min(HAZARD_CAP, Math.max(0, value));
}
function hazardAt(params, age) {
    // 0–4 岁是分段常数（与构建期校准一致），不能做线性插值，否则婴儿死亡率会被抹低。
    if (age < 5)
        return hazardAtInt(params, age);
    const whole = Math.floor(age);
    const frac = age - whole;
    if (frac <= 0)
        return hazardAtInt(params, whole);
    const a = hazardAtInt(params, whole);
    const b = hazardAtInt(params, whole + 1);
    return Math.round(a + (b - a) * frac);
}
function cumulativeHazard(params, age) {
    const whole = Math.floor(age);
    let sum = 0;
    for (let a = 0; a < whole; a++)
        sum += hazardAtInt(params, a);
    sum += hazardAtInt(params, whole) * (age - whole);
    return sum;
}
function expectancyOf(country, sex, year) {
    const params = getParams(country, sex, year);
    return params[4] / 10;
}
/** 抽样一个 hazard budget：指数分布的离散分位数表，避免运行时 Math.log。 */
function sampleBudget(seed, domain) {
    var _a;
    const r = (0, rng_1.rng)(seed, domain)();
    return (_a = mortality_generated_1.HAZARD_QUANTILES[Math.floor(r * mortality_generated_1.HAZARD_QUANTILES.length)]) !== null && _a !== void 0 ? _a : 693147;
}
/** 给定起点年龄，抽一个死亡年龄。用于父母/伴侣/子女。 */
function sampleDeathAge(country, sex, year, seed, domain, startAge = 0) {
    const params = getParams(country, sex, year);
    const base = cumulativeHazard(params, startAge);
    const budget = base + sampleBudget(seed, domain);
    let spent = base;
    for (let age = startAge; age < MAX_AGE; age += 0.25) {
        spent += hazardAt(params, age) * 0.25;
        if (spent >= budget)
            return Math.round(age * 4) / 4;
    }
    return MAX_AGE;
}
function healthModifier(health, flags) {
    let mod = 100 + Math.round((75 - health) * 2);
    if (flags.includes('smoker'))
        mod = Math.round(mod * 1.18);
    if (flags.includes('chronic'))
        mod = Math.round(mod * 1.12);
    return Math.max(50, Math.min(240, mod));
}
