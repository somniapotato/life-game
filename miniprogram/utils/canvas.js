"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.queryCanvas = queryCanvas;
exports.getPixelRatio = getPixelRatio;
exports.offscreenCanvas = offscreenCanvas;
exports.roundRect = roundRect;
exports.fitText = fitText;
function queryCanvas(scope, selector, dprOverride) {
    return new Promise((resolve, reject) => {
        const query = scope ? wx.createSelectorQuery().in(scope) : wx.createSelectorQuery();
        query
            .select(selector)
            .fields({ node: true, size: true })
            .exec((res) => {
            var _a, _b;
            const item = res === null || res === void 0 ? void 0 : res[0];
            if (!(item === null || item === void 0 ? void 0 : item.node)) {
                reject(new Error(`Canvas not found: ${selector}`));
                return;
            }
            const canvas = item.node;
            const width = Math.max(1, Math.round((_a = item.width) !== null && _a !== void 0 ? _a : 300));
            const height = Math.max(1, Math.round((_b = item.height) !== null && _b !== void 0 ? _b : 150));
            const dpr = dprOverride !== null && dprOverride !== void 0 ? dprOverride : getPixelRatio();
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            const ctx = canvas.getContext('2d');
            ctx.scale(dpr, dpr);
            resolve({ canvas, ctx, width, height, dpr });
        });
    });
}
function getPixelRatio() {
    var _a, _b;
    try {
        const info = (_b = (_a = wx).getWindowInfo) === null || _b === void 0 ? void 0 : _b.call(_a);
        if (info === null || info === void 0 ? void 0 : info.pixelRatio)
            return info.pixelRatio;
    }
    catch (_c) {
        // fall through
    }
    try {
        return wx.getSystemInfoSync().pixelRatio || 2;
    }
    catch (_d) {
        return 2;
    }
}
function offscreenCanvas(width, height) {
    if (!wx.createOffscreenCanvas)
        return null;
    const canvas = wx.createOffscreenCanvas({ type: '2d', width, height });
    const ctx = canvas.getContext('2d');
    return { canvas, ctx, width, height, dpr: 1 };
}
function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}
function fitText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth)
        return text;
    let value = text;
    while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) {
        value = value.slice(0, -1);
    }
    return `${value}…`;
}
