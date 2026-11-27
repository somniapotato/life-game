"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveGame = saveGame;
exports.loadSave = loadSave;
exports.clearSave = clearSave;
exports.saveLastResult = saveLastResult;
exports.loadLastResult = loadLastResult;
exports.loadPreferences = loadPreferences;
exports.savePreferences = savePreferences;
const countries_generated_1 = require("../data/countries.generated");
const SAVE_KEY = 'another-life:save:v2';
const RESULT_KEY = 'another-life:last-result:v2';
const PREFS_KEY = 'another-life:prefs:v2';
function safeGet(key) {
    try {
        const value = wx.getStorageSync(key);
        return value !== null && value !== void 0 ? value : null;
    }
    catch (_a) {
        return null;
    }
}
function safeSet(key, value) {
    try {
        wx.setStorageSync(key, value);
    }
    catch (_a) {
        // 存档失败不应打断游戏。
    }
}
function safeRemove(key) {
    try {
        wx.removeStorageSync(key);
    }
    catch (_a) {
        // ignore
    }
}
function saveGame(state) {
    if (state.phase !== 'alive') {
        safeRemove(SAVE_KEY);
        return;
    }
    const slot = {
        version: 2,
        savedAt: Date.now(),
        dataVersion: countries_generated_1.DATA_META.version,
        state,
    };
    safeSet(SAVE_KEY, slot);
}
function loadSave() {
    const slot = safeGet(SAVE_KEY);
    if (!slot || slot.version !== 2 || slot.dataVersion !== countries_generated_1.DATA_META.version)
        return null;
    if (!slot.state || slot.state.version !== 2)
        return null;
    return slot;
}
function clearSave() {
    safeRemove(SAVE_KEY);
}
function saveLastResult(state) {
    const slot = {
        version: 2,
        savedAt: Date.now(),
        dataVersion: countries_generated_1.DATA_META.version,
        state,
    };
    safeSet(RESULT_KEY, slot);
}
function loadLastResult() {
    var _a;
    const slot = safeGet(RESULT_KEY);
    if (!slot || slot.version !== 2 || slot.dataVersion !== countries_generated_1.DATA_META.version)
        return null;
    return (_a = slot.state) !== null && _a !== void 0 ? _a : null;
}
function loadPreferences() {
    return safeGet(PREFS_KEY);
}
function savePreferences(prefs) {
    safeSet(PREFS_KEY, prefs);
}
