/**
 * 构建期数据管线：
 *  - UN WPP 2024 Demographic Indicators (Medium) -> 出生数、人口、预期寿命、婴儿/五岁以下死亡率、生育率、出生性别比
 *  - World Bank WDI (latest 2015-2024) -> GDP PPP、城镇化、教育、就业结构
 *
 * 输出 miniprogram/data/countries.generated.ts 与 mortality.generated.ts。
 * 原始数据缓存在 data-src/，不进入小程序包。
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import worldCountries from 'world-countries';

const require = createRequire(import.meta.url);
const isoCountries: any = require('i18n-iso-countries');
isoCountries.registerLocale(require('i18n-iso-countries/langs/zh.json'));

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_SRC = resolve(ROOT, 'data-src');
const OUT_DIR = resolve(ROOT, 'miniprogram/data');
const WPP_PATH = resolve(DATA_SRC, 'wpp/wpp2024_demographic_indicators_medium.csv.gz');
const WPP_URL =
  'https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_Demographic_Indicators_Medium.csv.gz';

type Era = '1986' | '2026' | '2066';
const ERAS: Era[] = ['1986', '2026', '2066'];

const EXCLUDED = new Set([
  // 合规与口径：中国台湾地区、香港特别行政区、澳门特别行政区不参与「出生国」抽取。
  'TWN',
  'HKG',
  'MAC',
  // 未获国际普遍承认，不纳入。
  'XKX',
]);

const NAME_OVERRIDE: Record<string, string> = {
  CHN: '中国',
  COD: '刚果（金）',
  COG: '刚果（布）',
  PRK: '朝鲜',
  KOR: '韩国',
  LAO: '老挝',
  VNM: '越南',
  RUS: '俄罗斯',
  USA: '美国',
  GBR: '英国',
  IRN: '伊朗',
  SYR: '叙利亚',
  BOL: '玻利维亚',
  VEN: '委内瑞拉',
  TZA: '坦桑尼亚',
  CIV: '科特迪瓦',
  CZE: '捷克',
  NLD: '荷兰',
  CHE: '瑞士',
  ARE: '阿联酋',
  PSE: '巴勒斯坦',
  ESH: '西撒哈拉地区',
  TWN: '中国台湾地区',
  HKG: '中国香港特别行政区',
  MAC: '中国澳门特别行政区',
};

interface WppRow {
  iso3: string;
  location: string;
  births: number;
  population: number;
  lifeMale: number;
  lifeFemale: number;
  infant: number;
  under5: number;
  fertility: number;
  sexRatio: number;
}

interface WbCountryMeta {
  iso3: string;
  region: string;
  incomeGroup: string;
}

interface MetricValue {
  value: number;
  year: number;
}

const WB_INDICATORS = {
  gdpPpp: 'NY.GDP.PCAP.PP.CD',
  urban: 'SP.URB.TOTL.IN.ZS',
  primary: 'SE.PRM.CMPT.ZS',
  secondary: 'SE.SEC.CMPT.LO.ZS',
  tertiary: 'SE.TER.ENRR',
  literacy: 'SE.ADT.LITR.ZS',
  agriculture: 'SL.AGR.EMPL.ZS',
  industry: 'SL.IND.EMPL.ZS',
  employment: 'SL.EMP.TOTL.SP.ZS',
} as const;

type WbMetricKey = keyof typeof WB_INDICATORS;

function ensureWpp(): void {
  mkdirSync(dirname(WPP_PATH), { recursive: true });
  if (existsSync(WPP_PATH)) {
    const size = statSync(WPP_PATH).size;
    if (size > 15_000_000) return;
  }
  throw new Error(
    `缺少 WPP 原始数据：${WPP_PATH}\n请先下载：\ncurl -L "${WPP_URL}" -o "${WPP_PATH}"`,
  );
}

async function readWpp(): Promise<Map<string, Record<Era, WppRow>>> {
  ensureWpp();
  const result = new Map<string, Record<Era, WppRow>>();
  const rl = createInterface({
    input: createReadStream(WPP_PATH).pipe(createGunzip()),
    crlfDelay: Infinity,
  });
  let header: string[] | null = null;
  for await (const line of rl) {
    if (!header) {
      header = line.replace(/^﻿/, '').split(',');
      continue;
    }
    if (!line) continue;
    const cells = splitCsvLine(line);
    const row = Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ''])) as Record<
      string,
      string
    >;
    if (row.LocTypeName !== 'Country/Area') continue;
    const iso3 = (row.ISO3_code ?? '').trim();
    const time = (row.Time ?? '').trim() as Era;
    if (!iso3 || !ERAS.includes(time)) continue;
    const births = num(row.Births);
    if (!Number.isFinite(births)) continue;
    const perEra = result.get(iso3) ?? ({} as Record<Era, WppRow>);
    perEra[time] = {
      iso3,
      location: (row.Location ?? '').trim(),
      births,
      population: num(row.TPopulation1July),
      lifeMale: num(row.LExMale),
      lifeFemale: num(row.LExFemale),
      infant: num(row.IMR) / 1000,
      under5: num(row.Q5) / 1000,
      fertility: num(row.TFR),
      sexRatio: num(row.SRB) / 100,
    };
    result.set(iso3, perEra);
  }
  return result;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (ch === ',' && !quoted) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function num(v: string | undefined): number {
  if (!v) return NaN;
  const n = Number(v.trim());
  return Number.isFinite(n) ? n : NaN;
}

async function fetchJsonCached(url: string, cacheName: string): Promise<unknown> {
  const cacheDir = resolve(DATA_SRC, 'wb');
  mkdirSync(cacheDir, { recursive: true });
  const cachePath = resolve(cacheDir, cacheName);
  if (existsSync(cachePath)) {
    return JSON.parse(readFileSync(cachePath, 'utf8')) as unknown;
  }
  const res = await fetch(url, {
    headers: { 'User-Agent': 'life-game-data-builder/0.1' },
  });
  if (!res.ok) throw new Error(`World Bank ${res.status}: ${url}`);
  const json = (await res.json()) as unknown;
  writeFileSync(cachePath, JSON.stringify(json));
  return json;
}

async function readWbMeta(): Promise<Map<string, WbCountryMeta>> {
  const json = (await fetchJsonCached(
    'https://api.worldbank.org/v2/country?format=json&per_page=400',
    'countries.json',
  )) as [unknown, Array<Record<string, any>>];
  const rows = json[1] ?? [];
  const out = new Map<string, WbCountryMeta>();
  for (const r of rows) {
    const iso3 = String(r.id ?? '');
    const regionId = String(r.region?.id ?? '');
    if (!iso3 || regionId === 'NA') continue;
    out.set(iso3, {
      iso3,
      region: String(r.region?.value ?? 'Other').trim(),
      incomeGroup: String(r.incomeLevel?.value ?? 'Unknown').trim(),
    });
  }
  return out;
}

async function readWbMetric(key: WbMetricKey): Promise<Map<string, MetricValue>> {
  const code = WB_INDICATORS[key];
  const json = (await fetchJsonCached(
    `https://api.worldbank.org/v2/country/all/indicator/${code}?format=json&date=2015:2024&per_page=20000`,
    `${key}.json`,
  )) as [unknown, Array<Record<string, any>>];
  const rows = json[1] ?? [];
  const out = new Map<string, MetricValue>();
  for (const r of rows) {
    const iso3 = String(r.countryiso3code ?? '');
    const value = r.value;
    const year = Number(r.date);
    if (!iso3 || value === null || value === undefined || !Number.isFinite(Number(value))) continue;
    const prev = out.get(iso3);
    if (!prev || year > prev.year) out.set(iso3, { value: Number(value), year });
  }
  return out;
}

function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
}

function buildFallbacks(
  rows: Array<{ iso3: string; region: string; incomeGroup: string; metrics: Record<string, MetricValue | undefined> }>,
): Map<string, Record<WbMetricKey, { value: number; basis: 'country' | 'region-income median'; year: number | null; donorYears: [number, number] | null }>> {
  const keys = Object.keys(WB_INDICATORS) as WbMetricKey[];
  const byGroup = new Map<string, Map<WbMetricKey, number[]>>();
  const byIncome = new Map<string, Map<WbMetricKey, number[]>>();
  const global = new Map<WbMetricKey, number[]>();
  const byYear = new Map<string, { min: number; max: number }>();

  for (const row of rows) {
    const g = `${row.region}|${row.incomeGroup}`;
    const gi = row.incomeGroup;
    for (const key of keys) {
      const mv = row.metrics[key];
      if (!mv) continue;
      let gm = byGroup.get(g);
      if (!gm) byGroup.set(g, (gm = new Map()));
      (gm.get(key) ?? gm.set(key, []).get(key)!).push(mv.value);
      let im = byIncome.get(gi);
      if (!im) byIncome.set(gi, (im = new Map()));
      (im.get(key) ?? im.set(key, []).get(key)!).push(mv.value);
      (global.get(key) ?? global.set(key, []).get(key)!).push(mv.value);
      const y = byYear.get(key);
      if (!y) byYear.set(key, { min: mv.year, max: mv.year });
      else {
        y.min = Math.min(y.min, mv.year);
        y.max = Math.max(y.max, mv.year);
      }
    }
  }

  const out = new Map<string, ReturnType<typeof makeEmpty>>();
  function makeEmpty() {
    return Object.fromEntries(
      keys.map((k) => [k, { value: NaN, basis: 'country' as const, year: null, donorYears: null }]),
    ) as Record<WbMetricKey, { value: number; basis: 'country' | 'region-income median'; year: number | null; donorYears: [number, number] | null }>;
  }

  for (const row of rows) {
    const result = makeEmpty();
    const g = `${row.region}|${row.incomeGroup}`;
    for (const key of keys) {
      const mv = row.metrics[key];
      if (mv) {
        result[key] = { value: mv.value, basis: 'country', year: mv.year, donorYears: null };
        continue;
      }
      const groupVals = byGroup.get(g)?.get(key) ?? [];
      const incomeVals = byIncome.get(row.incomeGroup)?.get(key) ?? [];
      const globalVals = global.get(key) ?? [];
      const vals =
        groupVals.length >= 3
          ? groupVals
          : incomeVals.length > 0
            ? incomeVals
            : globalVals.length > 0
              ? globalVals
              : [];
      const y = byYear.get(key);
      result[key] = {
        value: vals.length > 0 ? median(vals) : NaN,
        basis: 'region-income median',
        year: null,
        donorYears: y ? [y.min, y.max] : null,
      };
    }
    out.set(row.iso3, result);
  }
  return out;
}

/** ---- 生命表校准 ---- */

const EXP_T = 0.095;
const MAX_AGE = 110;
const SCALE = 1e6;

export const EXP_SHAPE: number[] = Array.from({ length: MAX_AGE + 1 }, (_, a) =>
  a < 5 ? 0 : Math.round(Math.exp(EXP_T * (a - 75)) * SCALE),
);

function hazardsFor(infant: number, under5: number, b: number): number[] {
  const inf = clamp(infant, 0, 0.5);
  const u5 = clamp(under5, inf, 0.6);
  const h0 = -Math.log(1 - inf);
  const h14 = -Math.log((1 - u5) / (1 - inf)) / 4;
  const base = 0.00015 + u5 * 0.008;
  const out: number[] = [];
  for (let a = 0; a <= MAX_AGE; a++) {
    if (a === 0) out.push(h0);
    else if (a < 5) out.push(h14);
    else out.push(Math.min(3, base + b * Math.exp(EXP_T * (a - 75))));
  }
  return out;
}

function lifeExpectancy(infant: number, under5: number, b: number): number {
  const h = hazardsFor(infant, under5, b);
  let survival = 1;
  let mean = 0;
  for (let a = 0; a <= MAX_AGE; a++) {
    const hazard = h[a]!;
    const years = hazard > 1e-12 ? (survival * -Math.expm1(-hazard)) / hazard : survival;
    mean += years;
    survival *= Math.exp(-hazard);
  }
  return mean;
}

function calibrate(infant: number, under5: number, target: number): {
  h0: number;
  h14: number;
  base: number;
  b: number;
  e0: number;
} {
  const inf = clamp(infant, 0, 0.5);
  const u5 = clamp(under5, inf, 0.6);
  const h0 = -Math.log(1 - inf);
  const h14 = -Math.log((1 - u5) / (1 - inf)) / 4;
  const base = 0.00015 + u5 * 0.008;
  let lo = 0;
  let hi = 1;
  let b = 0;
  if (lifeExpectancy(inf, u5, lo) <= target) {
    b = 0;
  } else {
    for (let i = 0; i < 64; i++) {
      b = (lo + hi) / 2;
      const e = lifeExpectancy(inf, u5, b);
      if (e > target) lo = b;
      else hi = b;
    }
    b = (lo + hi) / 2;
  }
  const e0 = lifeExpectancy(inf, u5, b);
  return {
    h0: Math.round(h0 * SCALE),
    h14: Math.round(h14 * SCALE),
    base: Math.round(base * SCALE),
    b: Math.round(b * SCALE),
    e0: Math.round(e0 * 10),
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function hazardQuantiles(n: number): number[] {
  return Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n;
    return Math.round(-Math.log1p(-u) * SCALE);
  });
}

/** ---- 主流程 ---- */

async function main(): Promise<void> {
  console.log('读取 WPP 2024 ...');
  const wpp = await readWpp();
  console.log(`WPP 国家/地区：${wpp.size}`);

  console.log('读取 World Bank ...');
  const wbMeta = await readWbMeta();
  const wbMetrics = {} as Record<WbMetricKey, Map<string, MetricValue>>;
  for (const key of Object.keys(WB_INDICATORS) as WbMetricKey[]) {
    wbMetrics[key] = await readWbMetric(key);
    console.log(`  ${key}: ${wbMetrics[key].size}`);
  }

  const wcByIso3 = new Map(worldCountries.map((c) => [c.cca3, c]));

  const baseRows: Array<{
    iso3: string;
    nameZh: string;
    region: string;
    incomeGroup: string;
    lat: number;
    lon: number;
    wpp: Record<Era, WppRow>;
    metrics: Record<WbMetricKey, MetricValue | undefined>;
  }> = [];

  for (const [iso3, eras] of wpp) {
    if (EXCLUDED.has(iso3)) continue;
    const y2026 = eras['2026'];
    if (!y2026 || !(y2026.births > 0)) continue;
    const wc = wcByIso3.get(iso3);
    const iso2 = wc?.cca2 ?? '';
    const zhName = iso2 ? isoCountries.getName(iso2, 'zh') : undefined;
    const zh = NAME_OVERRIDE[iso3] ?? zhName ?? wc?.translations?.zho?.common ?? y2026.location;
    const meta = wbMeta.get(iso3);
    const lat = wc?.latlng?.[0] ?? 0;
    const lon = wc?.latlng?.[1] ?? 0;
    const metrics = {} as Record<WbMetricKey, MetricValue | undefined>;
    for (const key of Object.keys(WB_INDICATORS) as WbMetricKey[]) {
      metrics[key] = wbMetrics[key].get(iso3);
    }
    baseRows.push({
      iso3,
      nameZh: zh,
      region: meta?.region ?? 'Other',
      incomeGroup: meta?.incomeGroup ?? 'Unknown',
      lat,
      lon,
      wpp: eras,
      metrics,
    });
  }

  baseRows.sort((a, b) => b.wpp['2026'].births - a.wpp['2026'].births);
  console.log(`纳入抽取：${baseRows.length} 个国家/地区`);

  const fallbacks = buildFallbacks(baseRows);

  const eraMetric = (w: WppRow | undefined) =>
    w
      ? {
          lifeMale: round(w.lifeMale, 2),
          lifeFemale: round(w.lifeFemale, 2),
          infantMortality: round(w.infant * 1000, 3),
          under5Mortality: round(w.under5 * 1000, 3),
          fertility: round(w.fertility, 3),
          population: Math.round(w.population * 1000),
        }
      : {
          lifeMale: 0,
          lifeFemale: 0,
          infantMortality: 0,
          under5Mortality: 0,
          fertility: 0,
          population: 0,
        };

  const countries = baseRows.map((row) => {
    const fb = fallbacks.get(row.iso3)!;
    const y = row.wpp['2026'];
    const metric = (key: WbMetricKey) => {
      const m = fb[key];
      if (!Number.isFinite(m.value)) {
        return { value: 0, year: null, basis: 'region-income median' as const, donorYears: null };
      }
      return {
        value: round(m.value, 4),
        year: m.year,
        basis: m.basis,
        donorYears: m.donorYears,
      };
    };
    return {
      iso3: row.iso3,
      iso2: wcByIso3.get(row.iso3)?.cca2 ?? '',
      nameZh: row.nameZh,
      nameEn: y.location,
      region: row.region,
      incomeGroup: row.incomeGroup,
      lat: round(row.lat, 4),
      lon: round(row.lon, 4),
      births: {
        '1986': Math.round((row.wpp['1986']?.births ?? 0) * 1000),
        '2026': Math.round(row.wpp['2026'].births * 1000),
        '2066': Math.round((row.wpp['2066']?.births ?? 0) * 1000),
      },
      population: Math.round(y.population * 1000),
      eraMetrics: {
        '1986': eraMetric(row.wpp['1986']),
        '2026': eraMetric(row.wpp['2026']),
        '2066': eraMetric(row.wpp['2066']),
      },
      metrics: {
        lifeMale: { value: round(y.lifeMale, 2), year: 2026, basis: 'country' as const },
        lifeFemale: { value: round(y.lifeFemale, 2), year: 2026, basis: 'country' as const },
        sexRatio: { value: round(y.sexRatio, 4), year: 2026, basis: 'country' as const },
        infantMortality: { value: round(y.infant * 1000, 3), year: 2026, basis: 'country' as const },
        under5Mortality: { value: round(y.under5 * 1000, 3), year: 2026, basis: 'country' as const },
        fertility: { value: round(y.fertility, 3), year: 2026, basis: 'country' as const },
        gdpPpp: metric('gdpPpp'),
        urban: metric('urban'),
        primary: metric('primary'),
        secondary: metric('secondary'),
        tertiary: metric('tertiary'),
        literacy: metric('literacy'),
        agriculture: metric('agriculture'),
        industry: metric('industry'),
        employment: metric('employment'),
      },
    };
  });

  const mortality: Record<string, { male: unknown[]; female: unknown[] }> = {};
  for (const row of baseRows) {
    const male: unknown[] = [];
    const female: unknown[] = [];
    for (const era of ERAS) {
      const y = row.wpp[era];
      if (!y) {
        male.push([0, 0, 0, 0, 0]);
        female.push([0, 0, 0, 0, 0]);
        continue;
      }
      const m = calibrate(y.infant, y.under5, y.lifeMale);
      const f = calibrate(y.infant, y.under5, y.lifeFemale);
      male.push([m.h0, m.h14, m.base, m.b, m.e0]);
      female.push([f.h0, f.h14, f.base, f.b, f.e0]);
    }
    mortality[row.iso3] = { male, female };
  }

  const worldBirths = Object.fromEntries(
    ERAS.map((era) => [
      era,
      Array.from(wpp.values()).reduce((sum, eras) => sum + (eras[era]?.births ?? 0) * 1000, 0),
    ]),
  ) as Record<Era, number>;
  const includedBirths = Object.fromEntries(
    ERAS.map((era) => [era, countries.reduce((sum, c) => sum + c.births[era], 0)]),
  ) as Record<Era, number>;
  const coverage = Object.fromEntries(
    ERAS.map((era) => [era, includedBirths[era] / worldBirths[era]]),
  ) as Record<Era, number>;

  const meta = {
    version: 'wpp2024-wb2025.2',
    generatedAt: new Date().toISOString().slice(0, 10),
    countries: countries.length,
    excluded: Array.from(EXCLUDED),
    worldBirths,
    includedBirths,
    coverage,
    sources: [
      {
        name: 'UN World Population Prospects 2024 (Medium variant)',
        url: 'https://population.un.org/wpp/',
        fields: 'births, population, life expectancy, infant/under-5 mortality, fertility, sex ratio at birth',
      },
      {
        name: 'World Bank World Development Indicators',
        url: 'https://databank.worldbank.org/source/world-development-indicators',
        fields: 'GDP per capita PPP, urbanization, education, employment',
      },
    ],
  };

  assertData(countries, mortality, meta as any);

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(
    resolve(OUT_DIR, 'countries.generated.ts'),
    `// AUTO-GENERATED by scripts/build-data.mts. Do not edit.\n` +
      `import type { Country } from '../engine/types';\n\n` +
      `export const DATA_META = ${JSON.stringify(meta, null, 2)} as const;\n\n` +
      `export const COUNTRIES: Country[] = ${JSON.stringify(countries)};\n`,
  );
  writeFileSync(
    resolve(OUT_DIR, 'mortality.generated.ts'),
    `// AUTO-GENERATED by scripts/build-data.mts. Do not edit.\n` +
      `import type { MortalityParams } from '../engine/types';\n\n` +
      `export const EXP_SHAPE: number[] = ${JSON.stringify(EXP_SHAPE)};\n\n` +
      `export const HAZARD_QUANTILES: number[] = ${JSON.stringify(hazardQuantiles(1024))};\n\n` +
      `export const MORTALITY: Record<string, { male: MortalityParams[]; female: MortalityParams[] }> = ${JSON.stringify(mortality)};\n`,
  );

  console.log(`输出：${OUT_DIR}/countries.generated.ts`);
  console.log(`输出：${OUT_DIR}/mortality.generated.ts`);
  console.log(
    `覆盖：2026 ${(coverage['2026'] * 100).toFixed(2)}% · ${includedBirths['2026'].toLocaleString()} / ${Math.round(worldBirths['2026']).toLocaleString()}`,
  );
}

function round(v: number, digits: number): number {
  const p = 10 ** digits;
  return Math.round(v * p) / p;
}

function assertData(
  countries: Array<Record<string, any>>,
  mortality: Record<string, { male: unknown[]; female: unknown[] }>,
  meta: { includedBirths: Record<Era, number>; worldBirths: Record<Era, number>; coverage: Record<Era, number> },
): void {
  const errors: string[] = [];
  if (countries.length < 200 || countries.length > 250) {
    errors.push(`国家/地区数量异常：${countries.length}`);
  }
  const top5 = [...countries]
    .sort((a, b) => b.births['2026'] - a.births['2026'])
    .slice(0, 5)
    .map((c) => c.iso3)
    .join(',');
  if (top5 !== 'IND,CHN,NGA,PAK,COD') errors.push(`2026 出生前五异常：${top5}`);
  for (const era of ERAS) {
    if (!(meta.coverage[era] > 0.99)) errors.push(`${era} 覆盖率过低：${meta.coverage[era]}`);
    if (!(meta.includedBirths[era] > 0)) errors.push(`${era} 纳入出生数为空`);
    if (!(meta.worldBirths[era] > 0)) errors.push(`${era} 全球出生数为空`);
  }
  for (const country of countries) {
    if (!country.nameZh) errors.push(`${country.iso3} 缺少中文名`);
    if (!(country.population > 0)) errors.push(`${country.iso3} 人口异常`);
    for (const era of ERAS) {
      if (!(country.births[era] >= 0)) errors.push(`${country.iso3} ${era} 出生数为负`);
      const em = country.eraMetrics?.[era];
      if (!em || !Number.isFinite(em.lifeMale) || !Number.isFinite(em.lifeFemale)) {
        errors.push(`${country.iso3} ${era} 预期寿命缺失`);
      }
    }
    for (const [key, metric] of Object.entries(country.metrics as Record<string, { value: number }>)) {
      if (!Number.isFinite(metric.value) || metric.value < 0) {
        errors.push(`${country.iso3} 指标 ${key} 异常：${metric.value}`);
      }
    }
    if (!(country.metrics.under5Mortality.value >= country.metrics.infantMortality.value)) {
      errors.push(`${country.iso3} 五岁以下死亡率低于婴儿死亡率`);
    }
  }
  for (const [iso3, tables] of Object.entries(mortality)) {
    for (const sex of ['male', 'female'] as const) {
      const list = tables[sex];
      if (!Array.isArray(list) || list.length !== 3) {
        errors.push(`${iso3} ${sex} 生命表数量异常`);
        continue;
      }
      for (const params of list) {
        if (!Array.isArray(params) || params.length !== 5 || params.some((v) => !Number.isFinite(v))) {
          errors.push(`${iso3} ${sex} 生命表参数异常`);
          continue;
        }
        const e0 = Number(params[4]) / 10;
        if (e0 < 15 || e0 > 100) errors.push(`${iso3} ${sex} 预期寿命异常：${e0}`);
      }
    }
  }
  if (errors.length) {
    throw new Error(`数据校验失败：\n- ${errors.slice(0, 20).join('\n- ')}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
