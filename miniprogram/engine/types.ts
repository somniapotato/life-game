export type EraSetting = 'past' | 'today' | 'future' | 'any';
export type EraYear = 1986 | 2026 | 2066;
export type Weighting = 'births' | 'population';
export type Minutes = 30 | 60 | 90;

export interface Settings {
  era: EraSetting;
  weighting: Weighting;
  minutes: Minutes;
  origin?: string;
}

export type Sex = 'male' | 'female';
export type Education = 'noSchool' | 'primary' | 'secondary' | 'tertiary';
export type Career = 'noJob' | 'agriculture' | 'industry' | 'services' | 'outside' | 'homework';
export type Focus = 'work' | 'balance' | 'family' | 'health' | 'study' | 'hobbies' | 'invest';
export type Religion = 'secular' | 'christian' | 'muslim' | 'hindu' | 'buddhist' | 'local';
export type SocialMobility = 'mixed' | 'small' | 'moving';

export interface Stats {
  health: number;
  happiness: number;
  knowledge: number;
  relationships: number;
}

export interface CountryMetric {
  value: number;
  year: number | null;
  basis: 'country' | 'region-income median';
  donorYears?: [number, number] | null;
}

export interface Country {
  iso3: string;
  iso2: string;
  nameZh: string;
  nameEn: string;
  region: string;
  incomeGroup: string;
  lat: number;
  lon: number;
  births: Record<EraYear, number>;
  population: number;
  eraMetrics: Record<
    EraYear,
    {
      lifeMale: number;
      lifeFemale: number;
      infantMortality: number;
      under5Mortality: number;
      fertility: number;
      population: number;
    }
  >;
  metrics: {
    lifeMale: CountryMetric;
    lifeFemale: CountryMetric;
    sexRatio: CountryMetric;
    infantMortality: CountryMetric;
    under5Mortality: CountryMetric;
    fertility: CountryMetric;
    gdpPpp: CountryMetric;
    urban: CountryMetric;
    primary: CountryMetric;
    secondary: CountryMetric;
    tertiary: CountryMetric;
    literacy: CountryMetric;
    agriculture: CountryMetric;
    industry: CountryMetric;
    employment: CountryMetric;
  };
}

/** [h0, h1_4, base, b, e0×10]，hazard 均为百万分率整数 */
export type MortalityParams = [number, number, number, number, number];

export interface Person {
  id: string;
  role: 'mother' | 'father' | 'partner' | 'child' | 'pet';
  name: string;
  born: number;
  death: number;
  job?: Career;
  departed?: number;
}

export type RecordKind = 'milestone' | 'bad' | 'quiet' | 'event';

export interface LifeRecord {
  age: number;
  key: string;
  kind: RecordKind;
  icon: string;
  event?: string;
  option?: number;
  success?: boolean;
  amount?: number;
}

export interface YearSnapshot {
  age: number;
  stats: Stats;
  peakHappiness: number;
  income: number;
  expenses: number;
  change: number;
  worth: number;
  rank: number;
  worldRank: number;
  urban: boolean;
  ownsHome: boolean;
  family: Person[];
  icon: string;
}

export interface GameState {
  version: 2;
  seed: string;
  settings: Settings;
  country: Country;
  probability: number;
  birthYear: EraYear;
  month: number;
  name: string;
  sex: Sex;
  urban: boolean;
  quintile: 1 | 2 | 3 | 4 | 5;
  religion: Religion;
  social: SocialMobility;
  family: Person[];
  age: number;
  phase: 'alive' | 'dead';
  stats: Stats;
  focus: Focus;
  income: number;
  worth: number;
  pendingCosts: number;
  career: Career;
  education: Education;
  flags: string[];
  events: string[];
  pending: string | null;
  records: LifeRecord[];
  years: YearSnapshot[];
  reflections: Record<number, string>;
  reflection: number | null;
  deathAge: number | null;
  cause: 'childhood' | 'illness' | 'later' | null;
  hazardBudget: number;
  hazardSpent: number;
  expectancy: number;
}

export interface Effect {
  stats?: Partial<Stats>;
  flags?: string[];
  remove?: string[];
  money?: number;
  income?: number;
  incomeMul?: number;
  education?: Education;
  career?: Career;
  family?: 'partner' | 'child' | 'pet';
  urban?: boolean;
}

export interface Choice {
  label: string;
  odds: number;
  cost?: number;
  success: Effect;
  failure?: Effect;
}

export interface GameEvent {
  id: string;
  min: number;
  max: number;
  requires?: string[];
  excludes?: string[];
  metric?: string;
  choices: Choice[];
}

export interface EventCopy {
  title: string;
  story: string;
  after: string;
}

export interface TimelineItem {
  age: number;
  key: string;
  kind: RecordKind;
  icon: string;
  text: string;
}

export interface LifeSummary {
  seed: string;
  country: Country;
  probability: number;
  birthYear: EraYear;
  name: string;
  sex: Sex;
  urban: boolean;
  lifespan: number;
  expectancy: number;
  difference: number;
  education: Education;
  career: Career;
  deathCause: 'childhood' | 'illness' | 'later' | null;
  peakHappiness: number;
  worth: number;
  income: number;
  children: number;
  partnerAge: number | null;
  partnerStatus: 'alive' | 'lost' | 'none';
  timeline: TimelineItem[];
  years: YearSnapshot[];
  countryRank: number;
  worldRank: number;
  recordCount: number;
  eventCount: number;
}
