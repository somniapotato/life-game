import { DATA_META } from '../../data/countries.generated';
import { formatNumber, formatPercent } from '../../utils/format';

Page({
  data: {
    version: DATA_META.version,
    generatedAt: DATA_META.generatedAt,
    countries: DATA_META.countries,
    coverage: formatPercent(DATA_META.coverage[2026], 2),
    worldBirths: formatNumber(DATA_META.worldBirths[2026]),
    includedBirths: formatNumber(DATA_META.includedBirths[2026]),
    sources: DATA_META.sources,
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
