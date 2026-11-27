App({
  globalData: {
    version: '0.1.0',
  },
  onLaunch() {
    try {
      (wx as any).showShareMenu?.({ menus: ['shareAppMessage', 'shareTimeline'] });
    } catch {
      // 老版本基础库没有朋友圈分享，忽略即可。
    }
  },
});
