"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hash32 = hash32;
/** FNV-1a 32 位哈希。引擎内所有随机都从这里派生。 */
function hash32(input) {
    let h = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
        h ^= input.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
}
