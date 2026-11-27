import { COUNTRIES, DATA_META } from '../../data/countries.generated';
import { topBirthCountries } from '../../engine/draw';
import { newSeed } from '../../engine/rng';
import type { EraSetting, Minutes, Settings, Weighting } from '../../engine/types';
import { formatNumber, formatPercent } from '../../utils/format';
import { ERA_OPTIONS, MINUTES_OPTIONS, WEIGHTING_OPTIONS } from '../../utils/labels';
import { drawPath, lifePath, settingsQuery } from '../../utils/query';
import { loadPreferences, loadSave, savePreferences } from '../../utils/storage';

function yearForEra(era: string): 1986 | 2026 | 2066 {
  if (era === 'past') return 1986;
  if (era === 'future') return 2066;
  return 2026;
}

Page({
  data: {
    era: 'today' as EraSetting,
    weighting: 'births' as Weighting,
    minutes: 30 as Minutes,
    originIndex: 0,
    originNames: ['不指定'] as string[],
    originCodes: [''] as string[],
    eraOptions: ERA_OPTIONS,
    weightingOptions: WEIGHTING_OPTIONS,
    minutesOptions: MINUTES_OPTIONS,
    top: [] as Array<{ rank: number; name: string; probability: string; bar: number; iso: string }>,
    save: null as null | { name: string; country: string; age: number; year: number },
    dots: COUNTRIES.map((c) => ({ lat: c.lat, lon: c.lon })),
    birthsTotal: formatNumber(DATA_META.includedBirths[2026]),
    coverage: formatPercent(DATA_META.coverage[2026], 2),
    countryCount: DATA_META.countries,
    dataVersion: DATA_META.version,
  },

  onLoad() {
    const prefs = loadPreferences();
    if (prefs) {
      this.setData({
        era: prefs.era,
        weighting: prefs.weighting,
        minutes: prefs.minutes,
      });
    }
    const sorted = [...COUNTRIES].sort((a, b) => a.nameZh.localeCompare(b.nameZh, 'zh'));
    this.setData({
      originNames: ['不指定', ...sorted.map((c) => c.nameZh)],
      originCodes: ['', ...sorted.map((c) => c.iso3)],
    });
    if (prefs?.origin) {
      const index = sorted.findIndex((c) => c.iso3 === prefs.origin);
      if (index >= 0) this.setData({ originIndex: index + 1 });
    }
    this.updateTop();
    this.refreshSave();
  },

  onShow() {
    this.refreshSave();
  },

  updateTop(eraArg?: EraSetting) {
    const era = eraArg ?? this.data.era;
    const year = yearForEra(era);
    const list = topBirthCountries(year, 5);
    const max = list[0]?.probability ?? 1;
    this.setData({
      top: list.map((item, index) => ({
        rank: index + 1,
        name: item.country.nameZh,
        probability: formatPercent(item.probability, 2),
        bar: Math.round((item.probability / max) * 100),
        iso: item.country.iso3,
      })),
    });
  },

  refreshSave() {
    const slot = loadSave();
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

  onEra(e: WechatMiniprogram.TouchEvent) {
    const era = String(e.currentTarget.dataset.key) as EraSetting;
    this.setData({ era });
    this.updateTop(era);
  },

  onWeighting(e: WechatMiniprogram.TouchEvent) {
    const weighting = String(e.currentTarget.dataset.key) as Weighting;
    this.setData({ weighting });
  },

  onMinutes(e: WechatMiniprogram.TouchEvent) {
    const minutes = Number(e.currentTarget.dataset.value) as Minutes;
    this.setData({ minutes });
  },

  onOriginChange(e: WechatMiniprogram.PickerChange) {
    this.setData({ originIndex: Number(e.detail.value) });
  },

  start() {
    const settings: Settings = {
      era: this.data.era,
      weighting: this.data.weighting,
      minutes: this.data.minutes,
    };
    const origin = this.data.originCodes[this.data.originIndex];
    if (origin) settings.origin = origin;
    savePreferences({
      era: settings.era,
      weighting: settings.weighting,
      minutes: settings.minutes,
      ...(origin ? { origin } : {}),
    });
    wx.navigateTo({ url: drawPath(newSeed(), settings) });
  },

  resume() {
    const slot = loadSave();
    if (!slot) return;
    wx.navigateTo({
      url: `/pages/game/index?seed=${encodeURIComponent(slot.state.seed)}&${settingsQuery(slot.state.settings)}`,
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
