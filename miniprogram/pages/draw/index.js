"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const countries_generated_1 = require("../../data/countries.generated");
const game_1 = require("../../engine/game");
const rng_1 = require("../../engine/rng");
const format_1 = require("../../utils/format");
const query_1 = require("../../utils/query");
const SPIN_NAMES = countries_generated_1.COUNTRIES.map((c) => c.nameZh).slice(0, 120);
Page({
    data: {
        stage: 'roulette',
        spinName: '正在抽取…',
        country: '',
        iso: '',
        year: 2026,
        sexLabel: '',
        urbanLabel: '',
        probability: '',
        seedDisplay: '',
        seed: '',
        settings: { era: 'today', weighting: 'births', minutes: 30 },
        spinCount: 0,
    },
    game: null,
    timer: null,
    spinTimeout: null,
    onLoad(options) {
        const params = (0, query_1.parseLaunch)(options);
        const game = (0, game_1.createGame)(params.seed, params.settings);
        this.game = game;
        this.setData({
            seed: params.seed,
            seedDisplay: params.seed.toUpperCase(),
            settings: params.settings,
        });
        this.startSpin(game);
    },
    onUnload() {
        if (this.timer)
            clearInterval(this.timer);
        if (this.spinTimeout)
            clearTimeout(this.spinTimeout);
    },
    startSpin(game) {
        let count = 0;
        this.timer = setInterval(() => {
            var _a;
            count++;
            const name = (_a = SPIN_NAMES[Math.floor(Math.random() * SPIN_NAMES.length)]) !== null && _a !== void 0 ? _a : '…';
            this.setData({ spinName: name, spinCount: count });
        }, 80);
        this.spinTimeout = setTimeout(() => {
            var _a;
            if (this.timer)
                clearInterval(this.timer);
            this.timer = null;
            this.setData({
                stage: 'certificate',
                country: game.country.nameZh,
                iso: game.country.iso3,
                year: game.birthYear,
                sexLabel: game.sex === 'male' ? '男' : '女',
                urbanLabel: game.urban ? '城市' : '乡村',
                probability: (0, format_1.formatPercent)(game.probability, 4),
            });
            (_a = wx.vibrateShort) === null || _a === void 0 ? void 0 : _a.call(wx, { type: 'light' });
        }, 2600);
    },
    startLife() {
        const game = this.game;
        if (!game)
            return;
        wx.redirectTo({ url: (0, query_1.lifePath)(game.seed, game.settings) });
    },
    again() {
        const settings = this.data.settings;
        wx.redirectTo({ url: (0, query_1.drawPath)((0, rng_1.newSeed)(), settings) });
    },
    backHome() {
        wx.navigateBack({
            delta: 1,
            fail: () => wx.reLaunch({ url: '/pages/home/index' }),
        });
    },
    onShareAppMessage() {
        const game = this.game;
        if (!game)
            return { title: '另一种人生', path: '/pages/home/index' };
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
            title: `我抽到了${game.country.nameZh}，来抽你的出生地`,
            query: (0, query_1.shareTimelineQuery)(game.seed, game.settings),
        };
    },
});
