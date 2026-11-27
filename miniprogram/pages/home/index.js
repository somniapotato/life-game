"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const countries_generated_1 = require("../../data/countries.generated");
const draw_1 = require("../../engine/draw");
const rng_1 = require("../../engine/rng");
const format_1 = require("../../utils/format");
const labels_1 = require("../../utils/labels");
const query_1 = require("../../utils/query");
const storage_1 = require("../../utils/storage");
function yearForEra(era) {
    if (era === 'past')
        return 1986;
    if (era === 'future')
        return 2066;
    return 2026;
}
Page({
    data: {
        era: 'today',
        weighting: 'births',
        minutes: 30,
        originIndex: 0,
        originNames: ['不指定'],
        originCodes: [''],
        eraOptions: labels_1.ERA_OPTIONS,
        weightingOptions: labels_1.WEIGHTING_OPTIONS,
        minutesOptions: labels_1.MINUTES_OPTIONS,
        top: [],
        save: null,
        dots: countries_generated_1.COUNTRIES.map((c) => ({ lat: c.lat, lon: c.lon })),
        birthsTotal: (0, format_1.formatNumber)(countries_generated_1.DATA_META.includedBirths[2026]),
        coverage: (0, format_1.formatPercent)(countries_generated_1.DATA_META.coverage[2026], 2),
        countryCount: countries_generated_1.DATA_META.countries,
        dataVersion: countries_generated_1.DATA_META.version,
    },
    onLoad() {
        const prefs = (0, storage_1.loadPreferences)();
        if (prefs) {
            this.setData({
                era: prefs.era,
                weighting: prefs.weighting,
                minutes: prefs.minutes,
            });
        }
        const sorted = [...countries_generated_1.COUNTRIES].sort((a, b) => a.nameZh.localeCompare(b.nameZh, 'zh'));
        this.setData({
            originNames: ['不指定', ...sorted.map((c) => c.nameZh)],
            originCodes: ['', ...sorted.map((c) => c.iso3)],
        });
        if (prefs === null || prefs === void 0 ? void 0 : prefs.origin) {
            const index = sorted.findIndex((c) => c.iso3 === prefs.origin);
            if (index >= 0)
                this.setData({ originIndex: index + 1 });
        }
        this.updateTop();
        this.refreshSave();
    },
    onShow() {
        this.refreshSave();
    },
    updateTop(eraArg) {
        var _a, _b;
        const era = eraArg !== null && eraArg !== void 0 ? eraArg : this.data.era;
        const year = yearForEra(era);
        const list = (0, draw_1.topBirthCountries)(year, 5);
        const max = (_b = (_a = list[0]) === null || _a === void 0 ? void 0 : _a.probability) !== null && _b !== void 0 ? _b : 1;
        this.setData({
            top: list.map((item, index) => ({
                rank: index + 1,
                name: item.country.nameZh,
                probability: (0, format_1.formatPercent)(item.probability, 2),
                bar: Math.round((item.probability / max) * 100),
                iso: item.country.iso3,
            })),
        });
    },
    refreshSave() {
        const slot = (0, storage_1.loadSave)();
        if (!slot) {
            this.setData({ save: null });
            return;
        }
        const state = slot.state;
        this.setData({
            save: {
                name: state.name,
                country: state.country.nameZh,
                age: Math.floor(state.age),
                year: state.birthYear + Math.floor(state.age),
            },
        });
    },
    onEra(e) {
        const era = String(e.currentTarget.dataset.key);
        this.setData({ era });
        this.updateTop(era);
    },
    onWeighting(e) {
        const weighting = String(e.currentTarget.dataset.key);
        this.setData({ weighting });
    },
    onMinutes(e) {
        const minutes = Number(e.currentTarget.dataset.value);
        this.setData({ minutes });
    },
    onOriginChange(e) {
        this.setData({ originIndex: Number(e.detail.value) });
    },
    start() {
        const settings = {
            era: this.data.era,
            weighting: this.data.weighting,
            minutes: this.data.minutes,
        };
        const origin = this.data.originCodes[this.data.originIndex];
        if (origin)
            settings.origin = origin;
        (0, storage_1.savePreferences)({
            era: settings.era,
            weighting: settings.weighting,
            minutes: settings.minutes,
            ...(origin ? { origin } : {}),
        });
        wx.navigateTo({ url: (0, query_1.drawPath)((0, rng_1.newSeed)(), settings) });
    },
    resume() {
        const slot = (0, storage_1.loadSave)();
        if (!slot)
            return;
        wx.navigateTo({
            url: `/pages/game/index?seed=${encodeURIComponent(slot.state.seed)}&${(0, query_1.settingsQuery)(slot.state.settings)}`,
        });
    },
    goData() {
        wx.navigateTo({ url: '/pages/data/index' });
    },
    goAbout() {
        wx.navigateTo({ url: '/pages/about/index' });
    },
    onShareAppMessage() {
        return {
            title: '如果重新出生一次，你会落在哪里？',
            path: '/pages/home/index',
        };
    },
    onShareTimeline() {
        return { title: '如果重新出生一次，你会落在哪里？' };
    },
});
