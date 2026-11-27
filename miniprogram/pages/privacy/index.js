"use strict";
Page({
    goBack() {
        wx.navigateBack({
            delta: 1,
            fail: () => wx.reLaunch({ url: '/pages/home/index' }),
        });
    },
    goHome() {
        wx.reLaunch({ url: '/pages/home/index' });
    },
    onShareAppMessage() {
        return { title: '隐私保护指引 · 另一种人生', path: '/pages/privacy/index' };
    },
    onShareTimeline() {
        return { title: '隐私保护指引 · 另一种人生' };
    },
});
