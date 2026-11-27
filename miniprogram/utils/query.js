"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseLaunch = parseLaunch;
exports.settingsQuery = settingsQuery;
exports.lifePath = lifePath;
exports.shareQuery = shareQuery;
exports.resultPath = resultPath;
exports.shareTimelineQuery = shareTimelineQuery;
exports.drawPath = drawPath;
exports.sameSettings = sameSettings;
const rng_1 = require("../engine/rng");
function parseLaunch(options) {
    const seed = typeof options.seed === 'string' && (0, rng_1.isValidSeed)(options.seed) ? options.seed : (0, rng_1.newSeed)();
    const era = ['past', 'today', 'future', 'any'].includes(options.era)
        ? options.era
        : 'today';
    const weighting = options.by === 'population' ? 'population' : 'births';
    const minutes = options.minutes === '60' ? 60 : options.minutes === '90' ? 90 : 30;
    const origin = typeof options.origin === 'string' && /^[A-Z]{3}$/.test(options.origin) ? options.origin : undefined;
    return {
        seed,
        settings: { era, weighting, minutes, ...(origin ? { origin } : {}) },
        choices: typeof options.c === 'string' ? options.c.slice(0, 200) : '',
    };
}
function settingsQuery(settings) {
    const parts = [
        `era=${settings.era}`,
        `by=${settings.weighting}`,
        `minutes=${settings.minutes}`,
    ];
    if (settings.origin)
        parts.push(`origin=${settings.origin}`);
    return parts.join('&');
}
function lifePath(seed, settings) {
    return `/pages/game/index?seed=${encodeURIComponent(seed)}&${settingsQuery(settings)}`;
}
/** 分享链接/朋友圈 query 的统一拼装入口，确保设置项不会在任一条分享路径上丢失。 */
function shareQuery(settings, choices) {
    const base = settingsQuery(settings);
    return choices ? `${base}&c=${encodeURIComponent(choices)}` : base;
}
function resultPath(seed, settings, choices) {
    return `/pages/result/index?seed=${encodeURIComponent(seed)}&${shareQuery(settings, choices)}`;
}
/** 朋友圈分享的 query：必须带 seed，否则朋友打开后无法重放同一段人生。 */
function shareTimelineQuery(seed, settings, choices) {
    return `seed=${encodeURIComponent(seed)}&${shareQuery(settings, choices)}`;
}
function drawPath(seed, settings) {
    return `/pages/draw/index?seed=${encodeURIComponent(seed)}&${settingsQuery(settings)}`;
}
function sameSettings(a, b) {
    var _a, _b;
    return (a.era === b.era &&
        a.weighting === b.weighting &&
        a.minutes === b.minutes &&
        ((_a = a.origin) !== null && _a !== void 0 ? _a : '') === ((_b = b.origin) !== null && _b !== void 0 ? _b : ''));
}
