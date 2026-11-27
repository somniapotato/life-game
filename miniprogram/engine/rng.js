"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rng = rng;
exports.pick = pick;
exports.isValidSeed = isValidSeed;
exports.newSeed = newSeed;
const hash_1 = require("./hash");
/**
 * mulberry32 + 域分隔。同一 seed 下不同 domain 互不影响。
 * 仅使用整数运算，iOS/Android 结果一致。
 */
function rng(seed, domain) {
    let a = ((0, hash_1.hash32)(`${seed}:${domain}`) || 0x9e3779b9) >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/** 从数组中按均匀随机取一个。 */
function pick(random, items) {
    return items[Math.floor(random() * items.length)];
}
/** 1–64 位字母、数字、下划线、连字符。 */
function isValidSeed(seed) {
    return /^[A-Za-z0-9_-]{1,64}$/.test(seed);
}
/** 生成新种子。只在「重开」时使用，不参与引擎确定性。 */
function newSeed() {
    const time = Date.now().toString(36);
    const salt = Math.floor(Math.random() * 0xffffffff).toString(36);
    return `${time}-${salt}`;
}
