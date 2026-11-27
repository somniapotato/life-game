"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.personName = personName;
exports.petName = petName;
const name_pools_1 = require("../data/name-pools");
const rng_1 = require("./rng");
function personName(country, sex, seed, domain) {
    var _a;
    const key = (0, name_pools_1.poolKeyFor)(country.iso3, country.region);
    const pool = (_a = name_pools_1.NAME_POOLS[key]) !== null && _a !== void 0 ? _a : name_pools_1.NAME_POOLS.GEN;
    const random = (0, rng_1.rng)(seed, `name:${domain}`);
    const given = (0, rng_1.pick)(random, sex === 'male' ? pool.male : pool.female);
    const surname = (0, rng_1.pick)(random, pool.surname);
    return pool.order === 'family-first' ? `${surname}${given}` : `${given} ${surname}`;
}
function petName(seed, domain) {
    return (0, rng_1.pick)((0, rng_1.rng)(seed, `pet:${domain}`), name_pools_1.PET_NAMES);
}
