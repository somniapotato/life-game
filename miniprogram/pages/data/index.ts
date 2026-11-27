import { COUNTRIES, DATA_META } from '../../data/countries.generated';
import type { Country, CountryMetric, EraYear } from '../../engine/types';
import { formatMoney, formatNumber, formatPercent } from '../../utils/format';

const YEARS: EraYear[] = [1986, 2026, 2066];

function totalBirths(year: EraYear): number {
  return COUNTRIES.reduce((sum, item) => sum + item.births[year], 0);
}

function metricNote(metric: CountryMetric): string {
  return metric.basis === 'country'
    ? `观测 · ${metric.year ?? '—'}`
    : '区域/收入组中位数';
}

function detailOf(country: Country, year: EraYear) {
  const m = country.metrics;
  return {
    iso: country.iso3,
    name: country.nameZh,
    nameEn: country.nameEn,
    region: country.region,
    income: country.incomeGroup,
    births: formatNumber(country.births[year]),
    birthsLabel: `${year} 出生`,
    population: formatNumber(country.population),
    metrics: [
      { label: '人均 GDP', value: `${formatMoney(m.gdpPpp.value)} 国际元`, note: metricNote(m.gdpPpp) },
      { label: '城镇化率', value: formatPercent(m.urban.value / 100, 1), note: metricNote(m.urban) },
      { label: '五岁存活率', value: formatPercent(1 - m.under5Mortality.value / 1000, 1), note: 'UN WPP 2026' },
      { label: '总和生育率', value: m.fertility.value.toFixed(2), note: 'UN WPP 2026' },
      { label: '男性预期寿命', value: `${m.lifeMale.value.toFixed(1)} 岁`, note: 'UN WPP 2026' },
      { label: '女性预期寿命', value: `${m.lifeFemale.value.toFixed(1)} 岁`, note: 'UN WPP 2026' },
      { label: '小学完成率', value: formatPercent(m.primary.value / 100, 1), note: metricNote(m.primary) },
      { label: '大学入学率', value: formatPercent(m.tertiary.value / 100, 1), note: metricNote(m.tertiary) },
    ],
  };
}

Page({
  data: {
    year: 2026 as EraYear,
    years: YEARS,
    top: [] as Array<{ rank: number; name: string; probability: string; bar: number }>,
    list: [] as Array<{ iso: string; name: string; births: string; probability: string }>,
    filtered: [] as Array<{ iso: string; name: string; births: string; probability: string }>,
    query: '',
    selected: null as null | ReturnType<typeof detailOf>,
    totals: { included: '', world: '', coverage: '' },
    sources: DATA_META.sources,
    version: DATA_META.version,
    generatedAt: DATA_META.generatedAt,
    countries: DATA_META.countries,
  },

  onLoad() {
    this.setData({
      totals: {
        included: formatNumber(DATA_META.includedBirths[2026]),
        world: formatNumber(DATA_META.worldBirths[2026]),
        coverage: formatPercent(DATA_META.coverage[2026], 2),
      },
    });
    this.build();
  },

  build(yearArg?: EraYear) {
    const year = yearArg ?? this.data.year;
    const total = totalBirths(year);
    const sorted = [...COUNTRIES].sort((a, b) => b.births[year] - a.births[year]);
    const max = sorted[0]?.births[year] ?? 1;
    const top = sorted.slice(0, 5).map((country, index) => ({
      rank: index + 1,
      name: country.nameZh,
      probability: formatPercent(country.births[year] / total, 2),
      bar: Math.round((country.births[year] / max) * 100),
    }));
    const list = sorted.map((country) => ({
      iso: country.iso3,
      name: country.nameZh,
      births: formatNumber(country.births[year]),
      probability: formatPercent(country.births[year] / total, 3),
    }));
    this.setData({ top, list, filtered: this.applyFilter(list, this.data.query) });
  },

  onYear(e: WechatMiniprogram.TouchEvent) {
    const year = Number(e.currentTarget.dataset.year) as EraYear;
    this.setData({ year });
    this.build(year);
  },

  onSearch(e: WechatMiniprogram.Input) {
    const query = e.detail.value.trim();
    this.setData({ query, filtered: this.applyFilter(this.data.list, query) });
  },

  applyFilter(
    list: Array<{ iso: string; name: string; births: string; probability: string }>,
    query: string,
  ) {
    if (!query) return list.slice(0, 60);
    const lower = query.toLowerCase();
    const matched = list.filter(
      (item) => item.name.includes(query) || item.iso.toLowerCase().includes(lower),
    );
    return matched.slice(0, 60);
  },

  onSelect(e: WechatMiniprogram.TouchEvent) {
    const iso = String(e.currentTarget.dataset.iso);
    const country = COUNTRIES.find((item) => item.iso3 === iso);
    if (!country) return;
    this.setData({ selected: detailOf(country, this.data.year) });
  },

  closeDetail() {
    this.setData({ selected: null });
  },

  noop() {},

  onShareAppMessage() {
    return { title: '出生概率：80 亿分之一的起点', path: '/pages/data/index' };
  },
});
