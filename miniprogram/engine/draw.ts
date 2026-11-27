import { COUNTRIES } from '../data/countries.generated';
import { rng } from './rng';
import type { Country, EraSetting, EraYear, Settings, Weighting } from './types';

export const TOTAL_BIRTHS: Record<EraYear, number> = {
  1986: COUNTRIES.reduce((sum, c) => sum + c.births[1986], 0),
  2026: COUNTRIES.reduce((sum, c) => sum + c.births[2026], 0),
  2066: COUNTRIES.reduce((sum, c) => sum + c.births[2066], 0),
};

const ERA_YEARS: EraYear[] = [1986, 2026, 2066];

export function resolveEra(seed: string, setting: EraSetting): EraYear {
  switch (setting) {
    case 'past':
      return 1986;
    case 'today':
      return 2026;
    case 'future':
      return 2066;
    case 'any':
    default:
      return ERA_YEARS[Math.floor(rng(seed, 'era')() * ERA_YEARS.length)] as EraYear;
  }
}

function weightOf(country: Country, year: EraYear, weighting: Weighting): number {
  return weighting === 'population' ? country.population : country.births[year];
}

export interface DrawResult {
  country: Country;
  year: EraYear;
  probability: number;
}

export function drawCountry(seed: string, settings: Settings): DrawResult {
  const year = resolveEra(seed, settings.era);
  const eligible = COUNTRIES.filter((c) => weightOf(c, year, settings.weighting) > 0);
  if (eligible.length === 0) throw new Error('No eligible countries');
  const total = eligible.reduce((sum, c) => sum + weightOf(c, year, settings.weighting), 0);
  let ticket = rng(seed, 'country')() * total;
  let chosen = eligible[eligible.length - 1] as Country;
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

export function findCountry(iso3: string): Country | undefined {
  return COUNTRIES.find((c) => c.iso3 === iso3);
}

export function topBirthCountries(year: EraYear, limit = 5): Array<{ country: Country; probability: number }> {
  return [...COUNTRIES]
    .sort((a, b) => b.births[year] - a.births[year])
    .slice(0, limit)
    .map((country) => ({
      country,
      probability: country.births[year] / TOTAL_BIRTHS[year],
    }));
}
