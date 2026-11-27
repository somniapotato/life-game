"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EVENT_ORDER = void 0;
exports.getEvent = getEvent;
exports.getCopy = getCopy;
exports.isEligible = isEligible;
exports.nextEvent = nextEvent;
exports.optionOdds = optionOdds;
exports.autoChoice = autoChoice;
exports.recordText = recordText;
exports.choiceLabel = choiceLabel;
const events_zh_1 = require("../data/events.zh");
const BY_ID = new Map(events_zh_1.EVENTS.map((e) => [e.id, e]));
exports.EVENT_ORDER = [...events_zh_1.EVENTS].sort((a, b) => a.min - b.min || a.max - b.max);
function getEvent(id) {
    return id ? BY_ID.get(id) : undefined;
}
function getCopy(id) {
    const copy = id ? events_zh_1.EVENT_COPY[id] : undefined;
    return copy !== null && copy !== void 0 ? copy : { title: '', story: '', after: '' };
}
function isEligible(state, event) {
    if (state.phase !== 'alive')
        return false;
    if (state.events.includes(event.id))
        return false;
    if (state.age < event.min || state.age > event.max + 0.999)
        return false;
    if (event.requires && !event.requires.every((flag) => state.flags.includes(flag)))
        return false;
    if (event.excludes && event.excludes.some((flag) => state.flags.includes(flag)))
        return false;
    return true;
}
function nextEvent(state) {
    for (const event of exports.EVENT_ORDER) {
        if (isEligible(state, event))
            return event;
    }
    return null;
}
function optionOdds(state, event, index) {
    const choice = event.choices[index];
    if (!choice)
        return 0;
    if (choice.odds >= 1)
        return 1;
    let bonus = 0;
    if (['field', 'firstJob', 'exam', 'path'].includes(event.id)) {
        bonus += (state.stats.knowledge - 35) / 400;
    }
    if (event.id === 'firstJob') {
        if (index === 0) {
            bonus += state.flags.includes('tech')
                ? 0.18
                : state.education === 'tertiary'
                    ? 0
                    : -0.18;
        }
        else if (index === 1) {
            bonus += state.flags.includes('careField') ? 0.15 : 0;
        }
        else if (state.flags.includes('tradeTraining')) {
            bonus += 0.12;
        }
    }
    return Math.max(0.05, Math.min(0.98, choice.odds + bonus));
}
function autoChoice(state, event) {
    // 自动选择不是「永远选最稳」：按成功率 × 个人偏好做加权随机，
    // 让自动人生也能走到升学、创业、恋爱等不同分支。
    const weights = event.choices.map((_, index) => {
        const preference = 0.6 + preferenceRoll(state.seed, event.id, index) * 0.8;
        return Math.max(0.001, optionOdds(state, event, index) * preference);
    });
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let ticket = autoRoll(state.seed, event.id) * total;
    for (let i = 0; i < weights.length; i++) {
        ticket -= weights[i];
        if (ticket < 0)
            return i;
    }
    return weights.length - 1;
}
function autoRoll(seed, eventId) {
    let h = 0x811c9dc5;
    const s = `${seed}:${eventId}:auto`;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0) / 4294967296;
}
function preferenceRoll(seed, eventId, index) {
    // 用整数哈希派生，避免引入新的随机流影响主序列。
    let h = 0x811c9dc5;
    const s = `${seed}:${eventId}:preference:${index}`;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0) / 4294967296;
}
function recordText(state, record) {
    var _a, _b, _c;
    if (record.event) {
        const event = getEvent(record.event);
        const copy = getCopy(record.event);
        const label = (_c = (_b = event === null || event === void 0 ? void 0 : event.choices[(_a = record.option) !== null && _a !== void 0 ? _a : 0]) === null || _b === void 0 ? void 0 : _b.label) !== null && _c !== void 0 ? _c : '';
        const outcome = record.success ? '这一步走成了' : '这一步没能如愿';
        return `${copy.title} · ${label}。${outcome}。${copy.after}`;
    }
    switch (record.key) {
        case 'bornRecord':
            return `出生在${state.country.nameZh}。`;
        case 'endRecord':
            return '人生结束。';
        case 'graduated':
            return '大学毕业。';
        case 'familyLoss':
            return '一位家人离开了。';
        case 'petLoss':
            return '宠物离开了。';
        case 'quiet0':
        case 'quiet1':
        case 'quiet2':
        case 'quiet3':
            return '平静的一年。';
        default:
            return record.key;
    }
}
function choiceLabel(eventId, option) {
    var _a, _b, _c;
    return (_c = (_b = (_a = getEvent(eventId)) === null || _a === void 0 ? void 0 : _a.choices[option]) === null || _b === void 0 ? void 0 : _b.label) !== null && _c !== void 0 ? _c : '';
}
