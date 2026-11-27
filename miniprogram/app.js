"use strict";
App({
    globalData: {
        version: '0.1.0',
    },
    onLaunch() {
        var _a, _b;
        try {
            (_b = (_a = wx).showShareMenu) === null || _b === void 0 ? void 0 : _b.call(_a, { menus: ['shareAppMessage', 'shareTimeline'] });
        }
        catch (_c) {
            // 老版本基础库没有朋友圈分享，忽略即可。
        }
    },
});
