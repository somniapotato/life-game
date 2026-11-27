"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const countries_generated_1 = require("../../data/countries.generated");
const format_1 = require("../../utils/format");
const YEARS = [1986, 2026, 2066];
function totalBirths(year) {
    return countries_generated_1.COUNTRIES.reduce((sum, item) => sum + item.births[year], 0);
}
function metricNote(metric) {
    var _a;
    return metric.basis === 'country'
        ? `观测 · ${(_a = metric.year) !== null && _a !== void 0 ? _a : '—'}`
        : '区域/收入组中位数';
}
function detailOf(country, year) {
    const m = country.metrics;
    return {
        iso: country.iso3,
        name: country.nameZh,
        nameEn: country.nameEn,
        region: country.region,
        income: country.incomeGroup,
        births: (0, format_1.formatNumber)(country.births[year]),
        birthsLabel: `${year} 出生`,
        population: (0, format_1.formatNumber)(country.population),
        metrics: [
            { label: '人均 GDP', value: `${(0, format_1.formatMoney)(m.gdpPpp.value)} 国际元`, note: metricNote(m.gdpPpp) },
            { label: '城镇化率', value: (0, format_1.formatPercent)(m.urban.value / 100, 1), note: metricNote(m.urban) },
            { label: '五岁存活率', value: (0, format_1.formatPercent)(1 - m.under5Mortality.value / 1000, 1), note: 'UN WPP 2026' },
            { label: '总和生育率', value: m.fertility.value.toFixed(2), note: 'UN WPP 2026' },
            { label: '男性预期寿命', value: `${m.lifeMale.value.toFixed(1)} 岁`, note: 'UN WPP 2026' },
            { label: '女性预期寿命', value: `${m.lifeFemale.value.toFixed(1)} 岁`, note: 'UN WPP 2026' },
            { label: '小学完成率', value: (0, format_1.formatPercent)(m.primary.value / 100, 1), note: metricNote(m.primary) },
            { label: '大学入学率', value: (0, format_1.formatPercent)(m.tertiary.value / 100, 1), note: metricNote(m.tertiary) },
        ],
    };
}
Page({
    data: {
        year: 2026,
        years: YEARS,
        top: [],
        list: [],
        filtered: [],
        query: '',
        selected: null,
        totals: { included: '', world: '', coverage: '' },
        sources: countries_generated_1.DATA_META.sources,
        version: countries_generated_1.DATA_META.version,
        generatedAt: countries_generated_1.DATA_META.generatedAt,
        countries: countries_generated_1.DATA_META.countries,
    },
    onLoad() {
        this.setData({
            totals: {
                included: (0, format_1.formatNumber)(countries_generated_1.DATA_META.includedBirths[2026]),
                world: (0, format_1.formatNumber)(countries_generated_1.DATA_META.worldBirths[2026]),
                coverage: (0, format_1.formatPercent)(countries_generated_1.DATA_META.coverage[2026], 2),
            },
        });
        this.build();
    },
    build(yearArg) {
        var _a, _b;
        const year = yearArg !== null && yearArg !== void 0 ? yearArg : this.data.year;
        const total = totalBirths(year);
        const sorted = [...countries_generated_1.COUNTRIES].sort((a, b) => b.births[year] - a.births[year]);
        const max = (_b = (_a = sorted[0]) === null || _a === void 0 ? void 0 : _a.births[year]) !== null && _b !== void 0 ? _b : 1;
        const top = sorted.slice(0, 5).map((country, index) => ({
            rank: index + 1,
            name: country.nameZh,
            probability: (0, format_1.formatPercent)(country.births[year] / total, 2),
            bar: Math.round((country.births[year] / max) * 100),
        }));
        const list = sorted.map((country) => ({
            iso: country.iso3,
            name: country.nameZh,
            births: (0, format_1.formatNumber)(country.births[year]),
            probability: (0, format_1.formatPercent)(country.births[year] / total, 3),
        }));
        this.setData({ top, list, filtered: this.applyFilter(list, this.data.query) });
    },
    onYear(e) {
        const year = Number(e.currentTarget.dataset.year);
        this.setData({ year });
        this.build(year);
    },
    onSearch(e) {
        const query = e.detail.value.trim();
        this.setData({ query, filtered: this.applyFilter(this.data.list, query) });
    },
    applyFilter(list, query) {
        if (!query)
            return list.slice(0, 60);
        const lower = query.toLowerCase();
        const matched = list.filter((item) => item.name.includes(query) || item.iso.toLowerCase().includes(lower));
        return matched.slice(0, 60);
    },
    onSelect(e) {
        const iso = String(e.currentTarget.dataset.iso);
        const country = countries_generated_1.COUNTRIES.find((item) => item.iso3 === iso);
        if (!country)
            return;
        this.setData({ selected: detailOf(country, this.data.year) });
    },
    closeDetail() {
        this.setData({ selected: null });
    },
    noop() { },
    onShareAppMessage() {
        return { title: '出生概率：80 亿分之一的起点', path: '/pages/data/index' };
    },
});
