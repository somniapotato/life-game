"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TOTAL_BIRTHS = void 0;
exports.resolveEra = resolveEra;
exports.drawCountry = drawCountry;
exports.findCountry = findCountry;
exports.topBirthCountries = topBirthCountries;
const countries_generated_1 = require("../data/countries.generated");
const rng_1 = require("./rng");
exports.TOTAL_BIRTHS = {
    1986: countries_generated_1.COUNTRIES.reduce((sum, c) => sum + c.births[1986], 0),
    2026: countries_generated_1.COUNTRIES.reduce((sum, c) => sum + c.births[2026], 0),
    2066: countries_generated_1.COUNTRIES.reduce((sum, c) => sum + c.births[2066], 0),
};
const ERA_YEARS = [1986, 2026, 2066];
function resolveEra(seed, setting) {
    switch (setting) {
        case 'past':
            return 1986;
        case 'today':
            return 2026;
        case 'future':
            return 2066;
        case 'any':
        default:
            return ERA_YEARS[Math.floor((0, rng_1.rng)(seed, 'era')() * ERA_YEARS.length)];
    }
}
function weightOf(country, year, weighting) {
    return weighting === 'population' ? country.population : country.births[year];
}
function drawCountry(seed, settings) {
    const year = resolveEra(seed, settings.era);
    const eligible = countries_generated_1.COUNTRIES.filter((c) => weightOf(c, year, settings.weighting) > 0);
    if (eligible.length === 0)
        throw new Error('No eligible countries');
    const total = eligible.reduce((sum, c) => sum + weightOf(c, year, settings.weighting), 0);
    let ticket = (0, rng_1.rng)(seed, 'country')() * total;
    let chosen = eligible[eligible.length - 1];
    for (const country of eligible) {
        ticket -= weightOf(country, year, settings.weighting);
        if (ticket < 0) {
            chosen = country;
            break;
        }
    }
    return {
        country: chosen,
        year,
        probability: weightOf(chosen, year, settings.weighting) / total,
    };
}
function findCountry(iso3) {
    return countries_generated_1.COUNTRIES.find((c) => c.iso3 === iso3);
}
function topBirthCountries(year, limit = 5) {
    return [...countries_generated_1.COUNTRIES]
        .sort((a, b) => b.births[year] - a.births[year])
        .slice(0, limit)
        .map((country) => ({
        country,
        probability: country.births[year] / exports.TOTAL_BIRTHS[year],
    }));
}
