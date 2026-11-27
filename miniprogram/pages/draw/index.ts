import { COUNTRIES } from '../../data/countries.generated';
import { createGame } from '../../engine/game';
import { newSeed } from '../../engine/rng';
import type { GameState, Settings } from '../../engine/types';
import { formatPercent } from '../../utils/format';
import { drawPath, lifePath, parseLaunch, shareTimelineQuery } from '../../utils/query';

const SPIN_NAMES = COUNTRIES.map((c) => c.nameZh).slice(0, 120);

Page({
  data: {
    stage: 'roulette' as 'roulette' | 'certificate',
    spinName: '正在抽取…',
    country: '',
    iso: '',
    year: 2026,
    sexLabel: '',
    urbanLabel: '',
    probability: '',
    seedDisplay: '',
    seed: '',
    settings: { era: 'today', weighting: 'births', minutes: 30 } as Settings,
    spinCount: 0,
  },

  game: null as GameState | null,
  timer: null as number | null,
  spinTimeout: null as number | null,

  onLoad(options: Record<string, string | undefined>) {
    const params = parseLaunch(options);
    const game = createGame(params.seed, params.settings);
    this.game = game;
    this.setData({
      seed: params.seed,
      seedDisplay: params.seed.toUpperCase(),
      settings: params.settings,
    });
    this.startSpin(game);
  },

  onUnload() {
    if (this.timer) clearInterval(this.timer);
    if (this.spinTimeout) clearTimeout(this.spinTimeout);
  },

  startSpin(game: GameState) {
    let count = 0;
    this.timer = setInterval(() => {
      count++;
      const name = SPIN_NAMES[Math.floor(Math.random() * SPIN_NAMES.length)] ?? '…';
      this.setData({ spinName: name, spinCount: count });
    }, 80) as unknown as number;

    this.spinTimeout = setTimeout(() => {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      this.setData({
        stage: 'certificate',
        country: game.country.nameZh,
        iso: game.country.iso3,
        year: game.birthYear,
        sexLabel: game.sex === 'male' ? '男' : '女',
        urbanLabel: game.urban ? '城市' : '乡村',
        probability: formatPercent(game.probability, 4),
      });
      wx.vibrateShort?.({ type: 'light' });
    }, 2600) as unknown as number;
  },

  startLife() {
    const game = this.game;
    if (!game) return;
    wx.redirectTo({ url: lifePath(game.seed, game.settings) });
  },

  again() {
    const settings = this.data.settings;
    wx.redirectTo({ url: drawPath(newSeed(), settings) });
  },

  backHome() {
    wx.navigateBack({
      delta: 1,
      fail: () => wx.reLaunch({ url: '/pages/home/index' }),
    });
  },

  onShareAppMessage() {
    const game = this.game;
    if (!game) return { title: '另一种人生', path: '/pages/home/index' };
    return {
      title: `我抽到了${game.country.nameZh}，来抽你的出生地`,
      path: drawPath(game.seed, game.settings),
    };
  },

  onShareTimeline() {
    const game = this.game;
    if (!game) return { title: '另一种人生' };
    return {
      title: `我抽到了${game.country.nameZh}，来抽你的出生地`,
      query: shareTimelineQuery(game.seed, game.settings),
    };
  },
});
