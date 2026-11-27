"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const countries_generated_1 = require("../../data/countries.generated");
const format_1 = require("../../utils/format");
Page({
    data: {
        version: countries_generated_1.DATA_META.version,
        generatedAt: countries_generated_1.DATA_META.generatedAt,
        countries: countries_generated_1.DATA_META.countries,
        coverage: (0, format_1.formatPercent)(countries_generated_1.DATA_META.coverage[2026], 2),
        worldBirths: (0, format_1.formatNumber)(countries_generated_1.DATA_META.worldBirths[2026]),
        includedBirths: (0, format_1.formatNumber)(countries_generated_1.DATA_META.includedBirths[2026]),
        sources: countries_generated_1.DATA_META.sources,
    },
    goHome() {
        wx.reLaunch({ url: '/pages/home/index' });
    },
    goPrivacy() {
        wx.navigateTo({ url: '/pages/privacy/index' });
    },
    onShareAppMessage() {
        return { title: '关于「另一种人生」', path: '/pages/about/index' };
    },
    onShareTimeline() {
        return { title: '关于「另一种人生」' };
    },
});
