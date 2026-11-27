"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encodeChoices = encodeChoices;
exports.replayLife = replayLife;
const events_1 = require("./events");
const game_1 = require("./game");
/** 把玩家选过的选项按事件顺序编码成 0–2 的数字串，便于放进分享链接。 */
function encodeChoices(state) {
    return state.records
        .filter((record) => record.event)
        .slice()
        .reverse()
        .map((record) => { var _a; return String((_a = record.option) !== null && _a !== void 0 ? _a : 0); })
        .join('');
}
/** 用 seed + 选择串重放同一段人生；缺少选择时退回自动选择。 */
function replayLife(seed, settings, code) {
    let state = (0, game_1.createGame)(seed, settings);
    let eventIndex = 0;
    for (let i = 0; i < 1000 && state.phase === 'alive'; i++) {
        if (state.pending) {
            const event = (0, events_1.getEvent)(state.pending);
            if (!event) {
                state = { ...state, pending: null };
                continue;
            }
            const digit = code[eventIndex];
            const option = digit !== undefined && /^[0-2]$/.test(digit) ? Number(digit) : (0, events_1.autoChoice)(state, event);
            eventIndex++;
            state = (0, game_1.choose)(state, option);
        }
        else if (state.reflection !== null) {
            state = (0, game_1.reflect)(state, '');
        }
        else {
            state = (0, game_1.advance)(state, 120);
        }
    }
    if (state.phase !== 'dead')
        state = (0, game_1.die)(state);
    return state;
}
