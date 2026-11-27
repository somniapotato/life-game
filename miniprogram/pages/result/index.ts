import { DATA_META } from '../../data/countries.generated';
import { createGame, finish, summarize } from '../../engine/game';
import { findCountry } from '../../engine/draw';
import { expectancyOf } from '../../engine/mortality';
import { encodeChoices, replayLife } from '../../engine/replay';
import { newSeed } from '../../engine/rng';
import type { GameState, LifeSummary } from '../../engine/types';
import { offscreenCanvas, queryCanvas, type CanvasBundle } from '../../utils/canvas';
import { drawPoster } from '../../utils/draw';
import { formatAge, formatMoney, formatPercent } from '../../utils/format';
import { CAUSE_LABELS, careerLabel, educationLabel } from '../../utils/labels';
import { drawPath, parseLaunch, resultPath, shareTimelineQuery } from '../../utils/query';
import { loadLastResult } from '../../utils/storage';

function contextItems(summary: LifeSummary) {
  const metrics = summary.country.metrics;
  const era = summary.country.eraMetrics?.[summary.birthYear] ?? {
    lifeMale: metrics.lifeMale.value,
    lifeFemale: metrics.lifeFemale.value,
    under5Mortality: metrics.under5Mortality.value,
    fertility: metrics.fertility.value,
  };
  const note = (basis: string, year: number | null) =>
    basis === 'country' ? `2026 快照 · ${year ?? '—'}` : '2026 快照 · 区域/收入组中位数';
  return [
    {
      label: '人均 GDP',
      value: `${formatMoney(metrics.gdpPpp.value)} 国际元`,
      note: note(metrics.gdpPpp.basis, metrics.gdpPpp.year),
    },
    {
      label: '城镇化率',
      value: formatPercent(metrics.urban.value / 100, 1),
      note: note(metrics.urban.basis, metrics.urban.year),
    },
    {
      label: '五岁存活率',
      value: formatPercent(1 - era.under5Mortality / 1000, 1),
      note: `${summary.birthYear} · UN WPP`,
    },
    {
      label: '总和生育率',
      value: Number(era.fertility).toFixed(2),
      note: `${summary.birthYear} · UN WPP`,
    },
    {
      label: '男性预期寿命',
      value: `${Number(era.lifeMale).toFixed(1)} 岁`,
      note: `${summary.birthYear} · UN WPP`,
    },
    {
      label: '女性预期寿命',
      value: `${Number(era.lifeFemale).toFixed(1)} 岁`,
      note: `${summary.birthYear} · UN WPP`,
    },
  ];
}

Page({
  data: {
    ready: false,
    country: '',
    iso: '',
    name: '',
    sexLabel: '',
    urbanLabel: '',
    birthYear: 2026,
    seedUpper: '',
    lifespan: 0,
    expectancy: 0,
    differenceText: '',
    differenceGood: true,
    earlyNote: '',
    deathCause: '',
    reflections: [] as Array<{ age: number; text: string }>,
    ledgerOpen: false,
    ledger: [] as Array<{ age: number; income: string; expenses: string; worth: string }>,
    education: '',
    career: '',
    probability: '',
    peakHappiness: 0,
    worth: '',
    income: '',
    children: 0,
    partnerText: '',
    countryRank: 0,
    worldRank: 0,
    timeline: [] as Array<{ age: number; icon: string; text: string; kind: string }>,
    timelineTotal: 0,
    showAll: false,
    stats: [] as Array<{ key: string; label: string; value: number; color: string }>,
    context: [] as Array<{ label: string; value: string; note: string }>,
    gridRecords: [] as Array<{ age: number; kind: string }>,
    origin: null as null | { name: string; life: number },
    dataVersion: DATA_META.version,
    posterPath: '',
    posterVisible: false,
    saving: false,
    generating: false,
  },

  life: null as GameState | null,
  summary: null as LifeSummary | null,
  choices: '',
  settings: null as GameState['settings'] | null,

  onLoad(options: Record<string, string | undefined>) {
    const params = parseLaunch(options);
    this.settings = params.settings;
    let life: GameState | null = null;

    if (params.choices) {
      life = replayLife(params.seed, params.settings, params.choices);
      this.choices = params.choices;
    }
    if (!life) {
      const last = loadLastResult();
      if (last && last.seed === params.seed && last.phase === 'dead') {
        life = last;
        this.choices = encodeChoices(last);
      }
    }
    if (!life) {
      life = finish(createGame(params.seed, params.settings));
      this.choices = encodeChoices(life);
    }

    this.life = life;
    this.summary = summarize(life);
    this.render(this.summary);

    if (params.settings.origin) {
      const origin = findCountry(params.settings.origin);
      if (origin) {
        const originLife = expectancyOf(origin, life.sex, life.birthYear);
        this.setData({ origin: { name: origin.nameZh, life: Math.round(originLife * 10) / 10 } });
      }
    }
  },

  render(summary: LifeSummary) {
    const meaningful = summary.timeline.filter((item) => item.kind !== 'quiet');
    const timeline = (this.data.showAll ? meaningful : meaningful.slice(0, 24)).map((item, index) => ({
      key: `${item.age}-${index}-${item.key}`,
      age: Math.floor(item.age),
      icon: item.icon,
      text: item.text,
      kind: item.kind,
    }));
    const difference = summary.difference;
    const reflections = Object.entries(this.life?.reflections ?? {})
      .map(([age, text]) => ({ age: Number(age), text: String(text).trim() }))
      .filter((item) => item.text.length > 0)
      .sort((a, b) => a.age - b.age);
    const ledger = summary.years
      .filter((year) => year.age >= 16)
      .map((year) => ({
        age: year.age,
        income: formatMoney(year.income),
        expenses: formatMoney(year.expenses),
        worth: formatMoney(year.worth),
      }));
    this.setData({
      ready: true,
      country: summary.country.nameZh,
      iso: summary.country.iso3,
      name: summary.name,
      sexLabel: summary.sex === 'male' ? '男' : '女',
      urbanLabel: summary.urban ? '城市' : '乡村',
      birthYear: summary.birthYear,
      seedUpper: summary.seed.toUpperCase(),
      lifespan: Math.round(summary.lifespan),
      expectancy: Math.round(summary.expectancy * 10) / 10,
      differenceText:
        difference >= 0
          ? `比这个国家的平均寿命多 ${difference.toFixed(1)} 年`
          : `比这个国家的平均寿命少 ${Math.abs(difference).toFixed(1)} 年`,
      differenceGood: difference >= 0,
      deathCause: summary.deathCause ? CAUSE_LABELS[summary.deathCause] : '—',
      reflections,
      ledger,
      earlyNote:
        summary.lifespan < 5
          ? '这个孩子在五岁前离开了。现实里，婴幼儿死亡率仍然是很多国家最重要的一组数字之一。'
          : summary.lifespan < 18
            ? '还没有成年，人生就结束了。'
            : '',
      education: educationLabel(summary.education),
      career: careerLabel(summary.career),
      probability: formatPercent(summary.probability, 4),
      peakHappiness: Math.round(summary.peakHappiness),
      worth: formatMoney(summary.worth),
      income: formatMoney(summary.income),
      children: summary.children,
      partnerText:
        summary.partnerStatus === 'alive'
          ? `${summary.partnerAge} 岁`
          : summary.partnerStatus === 'lost'
            ? '先离开了'
            : '没有伴侣',
      countryRank: summary.countryRank,
      worldRank: summary.worldRank,
      timeline,
      timelineTotal: meaningful.length,
      stats: [
        { key: 'peak', label: '幸福峰值', value: Math.round(summary.peakHappiness), color: '#b4552f' },
        { key: 'rank', label: '国内收入', value: summary.countryRank, color: '#3f6b5e' },
        {
          key: 'world',
          label: '全球收入',
          value: summary.worldRank,
          color: '#425365',
        },
      ],
      context: contextItems(summary),
      gridRecords: summary.timeline.map((item) => ({ age: item.age, kind: item.kind })),
    });
  },

  toggleAll() {
    const showAll = !this.data.showAll;
    this.setData({ showAll });
    if (this.summary) this.render(this.summary);
  },

  toggleLedger() {
    this.setData({ ledgerOpen: !this.data.ledgerOpen });
  },

  async generatePoster() {
    if (this.data.generating || !this.summary) return;
    this.setData({ generating: true });
    try {
      const width = 750;
      const height = 1334;
      let bundle: CanvasBundle | null = offscreenCanvas(width, height);
      if (!bundle) {
        bundle = await queryCanvas(undefined, '#poster-canvas', 1);
      }
      drawPoster(bundle.ctx, width, height, {
        summary: this.summary,
        dataVersion: DATA_META.version,
      });
      let path: string;
      try {
        path = await exportCanvas(bundle.canvas);
      } catch {
        const hidden = await queryCanvas(undefined, '#poster-canvas', 1);
        drawPoster(hidden.ctx, width, height, {
          summary: this.summary,
          dataVersion: DATA_META.version,
        });
        path = await exportCanvas(hidden.canvas);
      }
      this.setData({ posterPath: path, posterVisible: true, generating: false });
    } catch {
      this.setData({ generating: false });
      wx.showToast({ title: '生成失败，请重试', icon: 'none' });
    }
  },

  savePoster() {
    const path = this.data.posterPath;
    if (!path) {
      wx.showToast({ title: '请先生成分享图', icon: 'none' });
      return;
    }
    if (this.data.saving) return;
    this.setData({ saving: true });

    const doSave = () => {
      wx.saveImageToPhotosAlbum({
        filePath: path,
        success: () => {
          this.setData({ saving: false });
          wx.showToast({ title: '已保存到相册', icon: 'success' });
        },
        fail: (err) => {
          this.setData({ saving: false });
          const message = String((err as { errMsg?: string })?.errMsg ?? '');
          if (message.includes('privacy')) {
            wx.showModal({
              title: '需要同意隐私保护指引',
              content: '保存图片前，请先阅读并同意隐私保护指引。',
              confirmText: '查看',
              success: (res) => {
                if (res.confirm) wx.navigateTo({ url: '/pages/privacy/index' });
              },
            });
            return;
          }
          wx.showModal({
            title: '需要相册权限',
            content: '请在设置里允许保存图片到相册。',
            confirmText: '去设置',
            success: (res) => {
              if (res.confirm) wx.openSetting({});
            },
          });
        },
      });
    };

    const requirePrivacy = (wx as any).requirePrivacyAuthorize;
    if (typeof requirePrivacy === 'function') {
      requirePrivacy({
        success: doSave,
        fail: () => {
          this.setData({ saving: false });
          wx.showModal({
            title: '需要同意隐私保护指引',
            content: '保存图片前，请先阅读并同意隐私保护指引。',
            confirmText: '查看',
            success: (res) => {
              if (res.confirm) wx.navigateTo({ url: '/pages/privacy/index' });
            },
          });
        },
      });
    } else {
      doSave();
    }
  },

  closePoster() {
    this.setData({ posterVisible: false });
  },

  noop() {},

  again() {
    if (!this.settings) return;
    wx.reLaunch({ url: drawPath(newSeed(), this.settings) });
  },

  goHome() {
    wx.reLaunch({ url: '/pages/home/index' });
  },

  onShareAppMessage() {
    const life = this.life;
    if (!life || !this.settings) return { title: '另一种人生', path: '/pages/home/index' };
    return {
      title: `${life.name}在${life.country.nameZh}活到了 ${Math.round(life.deathAge ?? 0)} 岁`,
      path: resultPath(life.seed, this.settings, this.choices),
    };
  },

  onShareTimeline() {
    const life = this.life;
    if (!life || !this.settings) return { title: '另一种人生' };
    return {
      title: `${life.name}在${life.country.nameZh}的另一种人生`,
      query: shareTimelineQuery(life.seed, this.settings, this.choices),
    };
  },
});

async function exportCanvas(canvas: any): Promise<string> {
  return new Promise((resolve, reject) => {
    wx.canvasToTempFilePath({
      canvas,
      fileType: 'png',
      success: (res) => resolve(res.tempFilePath),
      fail: (err) => reject(err),
    });
  });
}
