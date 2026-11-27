import { getCopy, getEvent, optionOdds, recordText, autoChoice } from '../../engine/events';
import { advance, choose, createGame, gdpBase, reflect, setFocus } from '../../engine/game';
import { encodeChoices } from '../../engine/replay';
import type { Effect, Focus, GameState, LifeRecord, Person } from '../../engine/types';
import { formatAge, formatMoney, signed, truncate } from '../../utils/format';
import { careerLabel, educationLabel, FOCUS_OPTIONS } from '../../utils/labels';
import { drawPath, parseLaunch, resultPath, shareTimelineQuery } from '../../utils/query';
import { clearSave, loadSave, saveGame, saveLastResult } from '../../utils/storage';

const METRIC_LABELS: Record<string, string> = {
  under5Mortality: '五岁存活率',
  literacy: '识字率',
  primary: '小学完成率',
  secondary: '中学完成率',
  tertiary: '大学入学率',
  urban: '城镇化率',
  gdpPpp: '人均 GDP',
  lifeMale: '男性预期寿命',
  lifeFemale: '女性预期寿命',
  fertility: '生育率',
  sexRatio: '出生性别比',
  employment: '就业率',
};

const FLAG_LABELS: Record<string, string> = {
  curious: '好奇',
  social: '外向',
  active: '好动',
  art: '艺术',
  sport: '运动',
  music: '音乐',
  school: '上学',
  highschool: '高中',
  university: '大学',
  tech: '技术',
  careField: '医护',
  businessField: '商科',
  tradeTraining: '手艺',
  military: '参军',
  smoker: '吸烟',
  chronic: '慢性病',
  home: '有房',
  parent: '有孩子',
  business: '创业',
  debt: '负债',
  motherAlive: '母亲健在',
  fatherAlive: '父亲健在',
  parentAlive: '父母健在',
  partner: '有伴侣',
  partnerAlive: '伴侣健在',
  earlyWork: '早工作',
  earlyOut: '早辍学',
  familyHelp: '帮家里',
};

function metricText(state: GameState, key: string | undefined): string {
  if (!key) return '';
  const era = state.country.eraMetrics?.[state.birthYear] as Record<string, number> | undefined;
  const base = (state.country.metrics as Record<string, { value: number }>)[key];
  const value = era && key in era ? Number(era[key]) : base?.value;
  if (value === undefined || !Number.isFinite(value)) return '';
  switch (key) {
    case 'under5Mortality':
      return `五岁存活率 ${((1 - value / 1000) * 100).toFixed(1)}%`;
    case 'urban':
    case 'literacy':
    case 'primary':
    case 'secondary':
    case 'tertiary':
    case 'employment':
      return `${value.toFixed(1)}%`;
    case 'gdpPpp':
      return `人均 GDP ${formatMoney(value)} 国际元`;
    case 'lifeMale':
    case 'lifeFemale':
      return `${value.toFixed(1)} 岁`;
    case 'fertility':
    case 'sexRatio':
      return value.toFixed(2);
    default:
      return '';
  }
}

const STAT_META: Array<{ key: keyof GameState['stats']; label: string; color: string }> = [
  { key: 'health', label: '健康', color: '#3f6b5e' },
  { key: 'happiness', label: '幸福', color: '#b4552f' },
  { key: 'knowledge', label: '知识', color: '#425365' },
  { key: 'relationships', label: '关系', color: '#a98238' },
];

function weatherFor(state: GameState): 'sun' | 'rain' | 'snow' | 'night' {
  const age = Math.floor(state.age);
  if (age % 9 < 1) return 'night';
  if (Math.abs(state.country.lat) > 32 && age % 4 < 1) return 'snow';
  if (age % 4 < 2) return 'rain';
  return 'sun';
}

function aliveFamily(state: GameState): Array<{ key: string; name: string; label: string; age: number }> {
  return state.family
    .filter((person) => person.death > state.age && person.departed === undefined)
    .map((person) => ({
      key: `${person.role}-${person.name}-${Math.round(state.age - person.born)}`,
      name: person.name,
      label:
        person.role === 'mother'
          ? '妈妈'
          : person.role === 'father'
            ? '爸爸'
            : person.role === 'partner'
              ? '伴侣'
              : person.role === 'child'
                ? '孩子'
                : '宠物',
      age: Math.max(0, Math.round(state.age - person.born)),
    }))
    .slice(0, 6);
}

function effectText(effect: Effect | undefined, gdp: number, skipIncome = false): string {
  if (!effect) return '';
  const parts: string[] = [];
  for (const meta of STAT_META) {
    const delta = effect.stats?.[meta.key];
    if (delta !== undefined && delta !== 0) parts.push(`${meta.label} ${signed(delta)}`);
  }
  if (effect.money !== undefined && effect.money !== 0) {
    parts.push(`资产 ${effect.money > 0 ? '+' : '-'}${formatMoney(Math.abs(effect.money * gdp))}`);
  }
  if (!skipIncome && effect.income !== undefined) {
    parts.push(`年收入约 ${formatMoney(effect.income * gdp)}`);
  }
  if (effect.incomeMul !== undefined) {
    parts.push(`收入 ×${effect.incomeMul.toFixed(2)}`);
  }
  if (effect.education) parts.push(`学历：${educationLabel(effect.education)}`);
  if (effect.career) parts.push(`职业：${careerLabel(effect.career)}`);
  if (effect.family === 'partner') parts.push('多一位伴侣');
  if (effect.family === 'child') parts.push('多一个孩子');
  if (effect.family === 'pet') parts.push('多一只宠物');
  if (effect.flags) {
    for (const flag of effect.flags) {
      if (FLAG_LABELS[flag]) parts.push(FLAG_LABELS[flag]!);
    }
  }
  if (effect.remove) {
    for (const flag of effect.remove) {
      if (flag === 'smoker') parts.push('戒烟');
      if (flag === 'partner') parts.push('分开');
    }
  }
  return parts.slice(0, 4).join(' · ');
}

Page({
  data: {
    ready: false,
    stage: 'dashboard' as 'dashboard' | 'death',
    age: '0.0',
    ageInt: 0,
    year: 2026,
    name: '',
    country: '',
    iso: '',
    sexLabel: '',
    urbanLabel: '',
    education: '',
    career: '',
    seedUpper: '',
    stats: [] as Array<{ key: string; label: string; value: number; color: string }>,
    focus: [] as Array<{ key: Focus; label: string; detail: string; active: boolean }>,
    worth: '',
    income: '',
    countryRank: 0,
    worldRank: 0,
    records: [] as Array<{ age: number; icon: string; text: string; kind: string; key: string }>,
    family: [] as Array<{ key: string; name: string; label: string; age: number }>,
    scene: { age: 0, urban: false, weather: 'sun', quintile: 1, family: [] as Array<{ role: string; born: number }> },
    pending: null as null | {
      id: string;
      age: number;
      title: string;
      story: string;
      metricLabel: string;
      metricText: string;
      options: Array<{
        index: number;
        label: string;
        odds: number;
        effects: string;
        failureEffects: string;
        income: string;
        cost: string;
      }>;
      auto: boolean;
      progress: number;
    },
    reflection: null as null | { age: number },
    paused: false,
    speed: 1,
    paceText: '22.5',
    pauseText: '暂停',
    auto: false,
    deathAge: 0,
    deathCause: '',
    deathMoments: [] as Array<{ key: string; age: number; text: string }>,
  },

  game: null as GameState | null,
  timer: null as number | null,
  autoTimer: null as number | null,
  reflectionTimer: null as number | null,
  autoProgress: 0,
  autoFor: '',
  acc: 0,
  lastSavedAge: -1,
  lastChooseAt: 0,

  onLoad(options: Record<string, string | undefined>) {
    const params = parseLaunch(options);
    if (params.choices) {
      wx.redirectTo({ url: resultPath(params.seed, params.settings, params.choices) });
      return;
    }
    const slot = loadSave();
    const saved =
      slot &&
      slot.state.seed === params.seed &&
      slot.state.settings.era === params.settings.era &&
      slot.state.settings.weighting === params.settings.weighting &&
      slot.state.settings.minutes === params.settings.minutes
        ? slot.state
        : null;
    this.game = saved ?? createGame(params.seed, params.settings);
    if (this.game.pending && !getEvent(this.game.pending)) {
      this.game = { ...this.game, pending: null };
    }
    this.lastSavedAge = Math.floor(this.game.age);
    this.sync();
    this.startTimer();
    try {
      wx.setKeepScreenOn({ keepScreenOn: true });
    } catch {
      // ignore
    }
  },

  onShow() {
    if (this.game && this.data.ready) {
      this.startTimer();
      this.sync();
    }
  },

  onHide() {
    this.persist();
    this.stopTimer();
    this.clearAuto();
  },

  onUnload() {
    this.persist();
    this.stopTimer();
    this.clearAuto();
  },

  startTimer() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), 100) as unknown as number;
  },

  stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  },

  clearAuto() {
    if (this.autoTimer) clearInterval(this.autoTimer);
    this.autoTimer = null;
    this.autoFor = '';
    this.autoProgress = 0;
    if (this.reflectionTimer) clearTimeout(this.reflectionTimer);
    this.reflectionTimer = null;
  },

  tick() {
    const game = this.game;
    if (!game || game.phase !== 'alive' || game.pending || game.reflection !== null) return;
    if (this.data.paused || this.data.stage !== 'dashboard') return;
    const pace = (game.settings.minutes * 60) / 80;
    const early = game.age < 6 ? 0.4 : 1;
    this.acc += (0.1 * this.data.speed) / (pace * early);
    if (this.acc < 0.25) return;
    const step = Math.floor(this.acc * 4) / 4;
    this.acc -= step;
    this.game = advance(game, step);
    if (this.game && Math.floor(this.game.age) !== this.lastSavedAge) {
      this.lastSavedAge = Math.floor(this.game.age);
      this.persist();
    }
    this.sync();
  },

  sync() {
    let game: GameState | null = this.game;
    if (!game) return;
    if (game.pending && !getEvent(game.pending)) {
      game = { ...game, pending: null };
      this.game = game;
    }
    const lastYear = game.years[game.years.length - 1];
    const event = game.pending ? getEvent(game.pending) : null;
    const copy = event ? getCopy(event.id) : null;
    const gdp = gdpBase(game.country);

    const pending = event && copy
      ? {
          id: event.id,
          age: Math.floor(game.age),
          title: copy.title,
          story: copy.story,
          metricLabel: event.metric ? (METRIC_LABELS[event.metric] ?? '现实背景') : '现实背景',
          metricText: metricText(game, event.metric),
          options: event.choices.map((choice, index) => {
            const failure = choice.odds < 1 ? (choice.failure ?? { stats: { happiness: -3 } }) : null;
            return {
              index,
              label: choice.label,
              odds: Math.round(optionOdds(game, event, index) * 100),
              effects: effectText(choice.success, gdp, true),
              failureEffects: failure ? effectText(failure, gdp, false) : '',
              income:
                choice.success.income !== undefined
                  ? `年收入约 ${formatMoney(choice.success.income * gdp)}`
                  : '',
              cost: choice.cost ? `花费约 ${formatMoney(choice.cost * gdp)}` : '',
            };
          }),
          auto: this.data.auto,
          progress: this.data.auto ? Math.round((this.autoProgress / 5000) * 100) : 0,
        }
      : null;

    const deathMoments =
      game.phase === 'dead'
        ? game.records
            .filter((record: LifeRecord) => record.kind === 'milestone' || record.kind === 'bad' || record.kind === 'event')
            .slice(0, 3)
            .map((record: LifeRecord) => ({
              key: `${record.age}-${record.key}-${record.option ?? ''}`,
              age: Math.floor(record.age),
              text: truncate(recordText(game, record), 54),
            }))
        : [];

    this.setData({
      ready: true,
      stage: game.phase === 'dead' ? 'death' : 'dashboard',
      age: formatAge(game.age),
      ageInt: Math.floor(game.age),
      year: game.birthYear + Math.floor(game.age),
      name: game.name,
      country: game.country.nameZh,
      iso: game.country.iso3,
      sexLabel: game.sex === 'male' ? '男' : '女',
      urbanLabel: game.urban ? '城市' : '乡村',
      education: educationLabel(game.education),
      career: careerLabel(game.career),
      seedUpper: game.seed.toUpperCase(),
      stats: STAT_META.map((meta) => ({
        key: meta.key,
        label: meta.label,
        value: Math.round(game.stats[meta.key]),
        color: meta.color,
      })),
      focus: FOCUS_OPTIONS.map((option) => ({ ...option, active: option.key === game.focus })),
      worth: formatMoney(game.worth),
      income: formatMoney(game.income),
      countryRank: lastYear?.rank ?? 0,
      worldRank: lastYear?.worldRank ?? 0,
      records: game.records.slice(0, 10).map((record: LifeRecord) => ({
        age: Math.floor(record.age),
        icon: record.icon,
        text: truncate(recordText(game, record), 68),
        kind: record.kind,
        key: `${record.age}-${record.key}-${record.option ?? ''}`,
      })),
      family: aliveFamily(game),
      scene: {
        age: game.age,
        urban: game.urban,
        weather: weatherFor(game),
        quintile: game.quintile,
        family: game.family
          .filter((person: Person) => person.death > game.age && person.departed === undefined)
          .map((person: Person) => ({ role: person.role, born: person.born })),
      },
      pending,
      reflection: game.reflection !== null ? { age: game.reflection } : null,
      paused: this.data.paused,
      speed: this.data.speed,
      paceText: ((game.settings.minutes * 60) / 80 / this.data.speed).toFixed(1),
      pauseText: this.data.paused ? '继续' : '暂停',
      auto: this.data.auto,
      deathAge: Math.round(game.deathAge ?? game.age),
      deathCause:
        game.cause === 'childhood'
          ? '在幼年离开'
          : game.cause === 'illness'
            ? '因病离开'
            : game.cause === 'later'
              ? '在年老时离开'
              : '',
      deathMoments,
    });

    if (pending && this.data.auto && this.autoFor !== pending.id) {
      this.startAuto(event!);
    }
    if (!pending) this.autoFor = '';

    if (game.reflection !== null && this.data.auto && !this.reflectionTimer) {
      this.reflectionTimer = setTimeout(() => {
        this.reflectionTimer = null;
        if (this.game?.reflection !== null && this.data.auto) {
          this.game = reflect(this.game, '');
          this.persist();
          this.sync();
        }
      }, 900) as unknown as number;
    }

    if (game.phase === 'dead') {
      this.stopTimer();
      this.clearAuto();
      clearSave();
      saveLastResult(game);
    }
  },

  persist() {
    if (!this.game) return;
    if (this.game.phase === 'alive') saveGame(this.game);
  },

  startAuto(event: { id: string; choices: unknown[] }) {
    this.clearAuto();
    this.autoFor = event.id;
    this.autoProgress = 0;
    this.autoTimer = setInterval(() => {
      this.autoProgress += 100;
      const progress = Math.min(100, Math.round((this.autoProgress / 5000) * 100));
      if (this.data.pending) this.setData({ 'pending.progress': progress });
      if (this.autoProgress >= 5000) {
        const game = this.game;
        if (!game || game.pending !== event.id) {
          this.clearAuto();
          return;
        }
        const full = getEvent(event.id);
        if (!full) {
          this.clearAuto();
          return;
        }
        this.clearAuto();
        this.game = choose(game, autoChoice(game, full));
        this.acc = 0;
        this.persist();
        this.sync();
      }
    }, 100) as unknown as number;
  },

  togglePause() {
    const paused = !this.data.paused;
    this.setData({ paused, pauseText: paused ? '继续' : '暂停' });
    if (paused) {
      this.clearAuto();
      return;
    }
    if (this.data.auto && this.game?.pending) {
      const event = getEvent(this.game.pending);
      if (event) this.startAuto(event);
    }
  },

  cycleSpeed() {
    const next = this.data.speed === 1 ? 2 : this.data.speed === 2 ? 4 : 1;
    const game = this.game;
    this.setData({
      speed: next,
      paceText: game ? ((game.settings.minutes * 60) / 80 / next).toFixed(1) : this.data.paceText,
    });
  },

  onFocus(e: WechatMiniprogram.TouchEvent) {
    const key = String(e.currentTarget.dataset.key) as Focus;
    if (!this.game) return;
    this.game = setFocus(this.game, key);
    this.persist();
    this.sync();
  },

  onChoose(e: WechatMiniprogram.CustomEvent<{ index: number }>) {
    if (!this.game) return;
    const now = Date.now();
    if (now - this.lastChooseAt < 350) return;
    this.lastChooseAt = now;
    this.clearAuto();
    this.setData({ auto: false });
    this.game = choose(this.game, e.detail.index);
    this.acc = 0;
    this.persist();
    this.sync();
  },

  onToggleAuto() {
    const auto = !this.data.auto;
    this.setData({ auto });
    if (!auto) {
      this.clearAuto();
      if (this.data.pending) this.setData({ 'pending.auto': false, 'pending.progress': 0 });
      return;
    }
    if (this.data.pending) this.setData({ 'pending.auto': true, 'pending.progress': 0 });
    const game = this.game;
    if (game?.pending) {
      const event = getEvent(game.pending);
      if (event) this.startAuto(event);
    } else if (game?.reflection !== null) {
      this.sync();
    }
  },

  onReflectionSubmit(e: WechatMiniprogram.CustomEvent<{ text: string }>) {
    if (!this.game) return;
    if (this.reflectionTimer) clearTimeout(this.reflectionTimer);
    this.reflectionTimer = null;
    this.game = reflect(this.game, e.detail.text);
    this.persist();
    this.sync();
  },

  onReflectionSkip() {
    if (!this.game) return;
    if (this.reflectionTimer) clearTimeout(this.reflectionTimer);
    this.reflectionTimer = null;
    this.game = reflect(this.game, '');
    this.persist();
    this.sync();
  },

  goResult() {
    const game = this.game;
    if (!game) return;
    saveLastResult(game);
    const code = encodeChoices(game);
    wx.redirectTo({ url: resultPath(game.seed, game.settings, code) });
  },

  goHome() {
    wx.reLaunch({ url: '/pages/home/index' });
  },

  onShareAppMessage() {
    const game = this.game;
    if (!game) return { title: '另一种人生', path: '/pages/home/index' };
    if (game.phase === 'dead') {
      return {
        title: `我在${game.country.nameZh}活到了 ${Math.round(game.deathAge ?? 0)} 岁`,
        path: resultPath(game.seed, game.settings, encodeChoices(game)),
      };
    }
    return {
      title: `我抽到了${game.country.nameZh}，来抽你的出生地`,
      path: drawPath(game.seed, game.settings),
    };
  },

  onShareTimeline() {
    const game = this.game;
    if (!game) return { title: '另一种人生' };
    return {
      title: `我在${game.country.nameZh}的另一种人生`,
      query: shareTimelineQuery(game.seed, game.settings, game.phase === 'dead' ? encodeChoices(game) : undefined),
    };
  },
});
