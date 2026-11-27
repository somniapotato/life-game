"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const events_1 = require("../../engine/events");
const game_1 = require("../../engine/game");
const replay_1 = require("../../engine/replay");
const format_1 = require("../../utils/format");
const labels_1 = require("../../utils/labels");
const query_1 = require("../../utils/query");
const storage_1 = require("../../utils/storage");
const METRIC_LABELS = {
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
const FLAG_LABELS = {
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
function metricText(state, key) {
    var _a;
    if (!key)
        return '';
    const era = (_a = state.country.eraMetrics) === null || _a === void 0 ? void 0 : _a[state.birthYear];
    const base = state.country.metrics[key];
    const value = era && key in era ? Number(era[key]) : base === null || base === void 0 ? void 0 : base.value;
    if (value === undefined || !Number.isFinite(value))
        return '';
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
            return `人均 GDP ${(0, format_1.formatMoney)(value)} 国际元`;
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
const STAT_META = [
    { key: 'health', label: '健康', color: '#3f6b5e' },
    { key: 'happiness', label: '幸福', color: '#b4552f' },
    { key: 'knowledge', label: '知识', color: '#425365' },
    { key: 'relationships', label: '关系', color: '#a98238' },
];
function weatherFor(state) {
    const age = Math.floor(state.age);
    if (age % 9 < 1)
        return 'night';
    if (Math.abs(state.country.lat) > 32 && age % 4 < 1)
        return 'snow';
    if (age % 4 < 2)
        return 'rain';
    return 'sun';
}
function aliveFamily(state) {
    return state.family
        .filter((person) => person.death > state.age && person.departed === undefined)
        .map((person) => ({
        key: `${person.role}-${person.name}-${Math.round(state.age - person.born)}`,
        name: person.name,
        label: person.role === 'mother'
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
function effectText(effect, gdp, skipIncome = false) {
    var _a;
    if (!effect)
        return '';
    const parts = [];
    for (const meta of STAT_META) {
        const delta = (_a = effect.stats) === null || _a === void 0 ? void 0 : _a[meta.key];
        if (delta !== undefined && delta !== 0)
            parts.push(`${meta.label} ${(0, format_1.signed)(delta)}`);
    }
    if (effect.money !== undefined && effect.money !== 0) {
        parts.push(`资产 ${effect.money > 0 ? '+' : '-'}${(0, format_1.formatMoney)(Math.abs(effect.money * gdp))}`);
    }
    if (!skipIncome && effect.income !== undefined) {
        parts.push(`年收入约 ${(0, format_1.formatMoney)(effect.income * gdp)}`);
    }
    if (effect.incomeMul !== undefined) {
        parts.push(`收入 ×${effect.incomeMul.toFixed(2)}`);
    }
    if (effect.education)
        parts.push(`学历：${(0, labels_1.educationLabel)(effect.education)}`);
    if (effect.career)
        parts.push(`职业：${(0, labels_1.careerLabel)(effect.career)}`);
    if (effect.family === 'partner')
        parts.push('多一位伴侣');
    if (effect.family === 'child')
        parts.push('多一个孩子');
    if (effect.family === 'pet')
        parts.push('多一只宠物');
    if (effect.flags) {
        for (const flag of effect.flags) {
            if (FLAG_LABELS[flag])
                parts.push(FLAG_LABELS[flag]);
        }
    }
    if (effect.remove) {
        for (const flag of effect.remove) {
            if (flag === 'smoker')
                parts.push('戒烟');
            if (flag === 'partner')
                parts.push('分开');
        }
    }
    return parts.slice(0, 4).join(' · ');
}
Page({
    data: {
        ready: false,
        stage: 'dashboard',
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
        stats: [],
        focus: [],
        worth: '',
        income: '',
        countryRank: 0,
        worldRank: 0,
        records: [],
        family: [],
        scene: { age: 0, urban: false, weather: 'sun', quintile: 1, family: [] },
        pending: null,
        reflection: null,
        paused: false,
        speed: 1,
        paceText: '22.5',
        pauseText: '暂停',
        auto: false,
        deathAge: 0,
        deathCause: '',
        deathMoments: [],
    },
    game: null,
    timer: null,
    autoTimer: null,
    reflectionTimer: null,
    autoProgress: 0,
    autoFor: '',
    acc: 0,
    lastSavedAge: -1,
    lastChooseAt: 0,
    onLoad(options) {
        const params = (0, query_1.parseLaunch)(options);
        if (params.choices) {
            wx.redirectTo({ url: (0, query_1.resultPath)(params.seed, params.settings, params.choices) });
            return;
        }
        const slot = (0, storage_1.loadSave)();
        const saved = slot &&
            slot.state.seed === params.seed &&
            slot.state.settings.era === params.settings.era &&
            slot.state.settings.weighting === params.settings.weighting &&
            slot.state.settings.minutes === params.settings.minutes
            ? slot.state
            : null;
        this.game = saved !== null && saved !== void 0 ? saved : (0, game_1.createGame)(params.seed, params.settings);
        if (this.game.pending && !(0, events_1.getEvent)(this.game.pending)) {
            this.game = { ...this.game, pending: null };
        }
        this.lastSavedAge = Math.floor(this.game.age);
        this.sync();
        this.startTimer();
        try {
            wx.setKeepScreenOn({ keepScreenOn: true });
        }
        catch (_a) {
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
        if (this.timer)
            return;
        this.timer = setInterval(() => this.tick(), 100);
    },
    stopTimer() {
        if (this.timer)
            clearInterval(this.timer);
        this.timer = null;
    },
    clearAuto() {
        if (this.autoTimer)
            clearInterval(this.autoTimer);
        this.autoTimer = null;
        this.autoFor = '';
        this.autoProgress = 0;
        if (this.reflectionTimer)
            clearTimeout(this.reflectionTimer);
        this.reflectionTimer = null;
    },
    tick() {
        const game = this.game;
        if (!game || game.phase !== 'alive' || game.pending || game.reflection !== null)
            return;
        if (this.data.paused || this.data.stage !== 'dashboard')
            return;
        const pace = (game.settings.minutes * 60) / 80;
        const early = game.age < 6 ? 0.4 : 1;
        this.acc += (0.1 * this.data.speed) / (pace * early);
        if (this.acc < 0.25)
            return;
        const step = Math.floor(this.acc * 4) / 4;
        this.acc -= step;
        this.game = (0, game_1.advance)(game, step);
        if (this.game && Math.floor(this.game.age) !== this.lastSavedAge) {
            this.lastSavedAge = Math.floor(this.game.age);
            this.persist();
        }
        this.sync();
    },
    sync() {
        var _a, _b, _c, _d;
        let game = this.game;
        if (!game)
            return;
        if (game.pending && !(0, events_1.getEvent)(game.pending)) {
            game = { ...game, pending: null };
            this.game = game;
        }
        const lastYear = game.years[game.years.length - 1];
        const event = game.pending ? (0, events_1.getEvent)(game.pending) : null;
        const copy = event ? (0, events_1.getCopy)(event.id) : null;
        const gdp = (0, game_1.gdpBase)(game.country);
        const pending = event && copy
            ? {
                id: event.id,
                age: Math.floor(game.age),
                title: copy.title,
                story: copy.story,
                metricLabel: event.metric ? ((_a = METRIC_LABELS[event.metric]) !== null && _a !== void 0 ? _a : '现实背景') : '现实背景',
                metricText: metricText(game, event.metric),
                options: event.choices.map((choice, index) => {
                    var _a;
                    const failure = choice.odds < 1 ? ((_a = choice.failure) !== null && _a !== void 0 ? _a : { stats: { happiness: -3 } }) : null;
                    return {
                        index,
                        label: choice.label,
                        odds: Math.round((0, events_1.optionOdds)(game, event, index) * 100),
                        effects: effectText(choice.success, gdp, true),
                        failureEffects: failure ? effectText(failure, gdp, false) : '',
                        income: choice.success.income !== undefined
                            ? `年收入约 ${(0, format_1.formatMoney)(choice.success.income * gdp)}`
                            : '',
                        cost: choice.cost ? `花费约 ${(0, format_1.formatMoney)(choice.cost * gdp)}` : '',
                    };
                }),
                auto: this.data.auto,
                progress: this.data.auto ? Math.round((this.autoProgress / 5000) * 100) : 0,
            }
            : null;
        const deathMoments = game.phase === 'dead'
            ? game.records
                .filter((record) => record.kind === 'milestone' || record.kind === 'bad' || record.kind === 'event')
                .slice(0, 3)
                .map((record) => {
                var _a;
                return ({
                    key: `${record.age}-${record.key}-${(_a = record.option) !== null && _a !== void 0 ? _a : ''}`,
                    age: Math.floor(record.age),
                    text: (0, format_1.truncate)((0, events_1.recordText)(game, record), 54),
                });
            })
            : [];
        this.setData({
            ready: true,
            stage: game.phase === 'dead' ? 'death' : 'dashboard',
            age: (0, format_1.formatAge)(game.age),
            ageInt: Math.floor(game.age),
            year: game.birthYear + Math.floor(game.age),
            name: game.name,
            country: game.country.nameZh,
            iso: game.country.iso3,
            sexLabel: game.sex === 'male' ? '男' : '女',
            urbanLabel: game.urban ? '城市' : '乡村',
            education: (0, labels_1.educationLabel)(game.education),
            career: (0, labels_1.careerLabel)(game.career),
            seedUpper: game.seed.toUpperCase(),
            stats: STAT_META.map((meta) => ({
                key: meta.key,
                label: meta.label,
                value: Math.round(game.stats[meta.key]),
                color: meta.color,
            })),
            focus: labels_1.FOCUS_OPTIONS.map((option) => ({ ...option, active: option.key === game.focus })),
            worth: (0, format_1.formatMoney)(game.worth),
            income: (0, format_1.formatMoney)(game.income),
            countryRank: (_b = lastYear === null || lastYear === void 0 ? void 0 : lastYear.rank) !== null && _b !== void 0 ? _b : 0,
            worldRank: (_c = lastYear === null || lastYear === void 0 ? void 0 : lastYear.worldRank) !== null && _c !== void 0 ? _c : 0,
            records: game.records.slice(0, 10).map((record) => {
                var _a;
                return ({
                    age: Math.floor(record.age),
                    icon: record.icon,
                    text: (0, format_1.truncate)((0, events_1.recordText)(game, record), 68),
                    kind: record.kind,
                    key: `${record.age}-${record.key}-${(_a = record.option) !== null && _a !== void 0 ? _a : ''}`,
                });
            }),
            family: aliveFamily(game),
            scene: {
                age: game.age,
                urban: game.urban,
                weather: weatherFor(game),
                quintile: game.quintile,
                family: game.family
                    .filter((person) => person.death > game.age && person.departed === undefined)
                    .map((person) => ({ role: person.role, born: person.born })),
            },
            pending,
            reflection: game.reflection !== null ? { age: game.reflection } : null,
            paused: this.data.paused,
            speed: this.data.speed,
            paceText: ((game.settings.minutes * 60) / 80 / this.data.speed).toFixed(1),
            pauseText: this.data.paused ? '继续' : '暂停',
            auto: this.data.auto,
            deathAge: Math.round((_d = game.deathAge) !== null && _d !== void 0 ? _d : game.age),
            deathCause: game.cause === 'childhood'
                ? '在幼年离开'
                : game.cause === 'illness'
                    ? '因病离开'
                    : game.cause === 'later'
                        ? '在年老时离开'
                        : '',
            deathMoments,
        });
        if (pending && this.data.auto && this.autoFor !== pending.id) {
            this.startAuto(event);
        }
        if (!pending)
            this.autoFor = '';
        if (game.reflection !== null && this.data.auto && !this.reflectionTimer) {
            this.reflectionTimer = setTimeout(() => {
                var _a;
                this.reflectionTimer = null;
                if (((_a = this.game) === null || _a === void 0 ? void 0 : _a.reflection) !== null && this.data.auto) {
                    this.game = (0, game_1.reflect)(this.game, '');
                    this.persist();
                    this.sync();
                }
            }, 900);
        }
        if (game.phase === 'dead') {
            this.stopTimer();
            this.clearAuto();
            (0, storage_1.clearSave)();
            (0, storage_1.saveLastResult)(game);
        }
    },
    persist() {
        if (!this.game)
            return;
        if (this.game.phase === 'alive')
            (0, storage_1.saveGame)(this.game);
    },
    startAuto(event) {
        this.clearAuto();
        this.autoFor = event.id;
        this.autoProgress = 0;
        this.autoTimer = setInterval(() => {
            this.autoProgress += 100;
            const progress = Math.min(100, Math.round((this.autoProgress / 5000) * 100));
            if (this.data.pending)
                this.setData({ 'pending.progress': progress });
            if (this.autoProgress >= 5000) {
                const game = this.game;
                if (!game || game.pending !== event.id) {
                    this.clearAuto();
                    return;
                }
                const full = (0, events_1.getEvent)(event.id);
                if (!full) {
                    this.clearAuto();
                    return;
                }
                this.clearAuto();
                this.game = (0, game_1.choose)(game, (0, events_1.autoChoice)(game, full));
                this.acc = 0;
                this.persist();
                this.sync();
            }
        }, 100);
    },
    togglePause() {
        var _a;
        const paused = !this.data.paused;
        this.setData({ paused, pauseText: paused ? '继续' : '暂停' });
        if (paused) {
            this.clearAuto();
            return;
        }
        if (this.data.auto && ((_a = this.game) === null || _a === void 0 ? void 0 : _a.pending)) {
            const event = (0, events_1.getEvent)(this.game.pending);
            if (event)
                this.startAuto(event);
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
    onFocus(e) {
        const key = String(e.currentTarget.dataset.key);
        if (!this.game)
            return;
        this.game = (0, game_1.setFocus)(this.game, key);
        this.persist();
        this.sync();
    },
    onChoose(e) {
        if (!this.game)
            return;
        const now = Date.now();
        if (now - this.lastChooseAt < 350)
            return;
        this.lastChooseAt = now;
        this.clearAuto();
        this.setData({ auto: false });
        this.game = (0, game_1.choose)(this.game, e.detail.index);
        this.acc = 0;
        this.persist();
        this.sync();
    },
    onToggleAuto() {
        const auto = !this.data.auto;
        this.setData({ auto });
        if (!auto) {
            this.clearAuto();
            if (this.data.pending)
                this.setData({ 'pending.auto': false, 'pending.progress': 0 });
            return;
        }
        if (this.data.pending)
            this.setData({ 'pending.auto': true, 'pending.progress': 0 });
        const game = this.game;
        if (game === null || game === void 0 ? void 0 : game.pending) {
            const event = (0, events_1.getEvent)(game.pending);
            if (event)
                this.startAuto(event);
        }
        else if ((game === null || game === void 0 ? void 0 : game.reflection) !== null) {
            this.sync();
        }
    },
    onReflectionSubmit(e) {
        if (!this.game)
            return;
        if (this.reflectionTimer)
            clearTimeout(this.reflectionTimer);
        this.reflectionTimer = null;
        this.game = (0, game_1.reflect)(this.game, e.detail.text);
        this.persist();
        this.sync();
    },
    onReflectionSkip() {
        if (!this.game)
            return;
        if (this.reflectionTimer)
            clearTimeout(this.reflectionTimer);
        this.reflectionTimer = null;
        this.game = (0, game_1.reflect)(this.game, '');
        this.persist();
        this.sync();
    },
    goResult() {
        const game = this.game;
        if (!game)
            return;
        (0, storage_1.saveLastResult)(game);
        const code = (0, replay_1.encodeChoices)(game);
        wx.redirectTo({ url: (0, query_1.resultPath)(game.seed, game.settings, code) });
    },
    goHome() {
        wx.reLaunch({ url: '/pages/home/index' });
    },
    onShareAppMessage() {
        var _a;
        const game = this.game;
        if (!game)
            return { title: '另一种人生', path: '/pages/home/index' };
        if (game.phase === 'dead') {
            return {
                title: `我在${game.country.nameZh}活到了 ${Math.round((_a = game.deathAge) !== null && _a !== void 0 ? _a : 0)} 岁`,
                path: (0, query_1.resultPath)(game.seed, game.settings, (0, replay_1.encodeChoices)(game)),
            };
        }
        return {
            title: `我抽到了${game.country.nameZh}，来抽你的出生地`,
            path: (0, query_1.drawPath)(game.seed, game.settings),
        };
    },
    onShareTimeline() {
        const game = this.game;
        if (!game)
            return { title: '另一种人生' };
        return {
            title: `我在${game.country.nameZh}的另一种人生`,
            query: (0, query_1.shareTimelineQuery)(game.seed, game.settings, game.phase === 'dead' ? (0, replay_1.encodeChoices)(game) : undefined),
        };
    },
});
