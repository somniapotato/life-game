# 另一种人生 · 微信小程序

抽一个出生国，从 0 岁走到人生终点。一个纯前端、离线可玩的互动人生模拟器。

当前版本是 MVP：抽签 → 出生证明 → 逐年推进 + 事件选择 → 死亡 → 结果页 → 分享海报。所有数据打包在小程序内，不依赖后端。

## 快速开始

1. 安装微信开发者工具（稳定版，基础库 3.0+）。
2. 先编译 TypeScript（上传时开发者工具不一定会自动跑 TS 插件，必须有 `.js`）：

```bash
npm install
npm run build:mp
```

3. 打开开发者工具，选择「导入项目」，目录选本仓库根目录。
4. AppID 先用「测试号」或把 `project.config.json` 里的 `touristappid` 换成你自己的小程序 AppID。
4. 导入后确认「详情 → 本地设置」里勾选了「将 JS 编译成 ES5」和 TypeScript 编译插件（项目已配置 `useCompilerPlugins: ["typescript"]`）。
5. 编译即可预览。首页 → 抽签 → 开始人生。

修改 TS 后重新运行 `npm run build:mp`，或者用 `npm run watch:mp` 持续编译。发布前跑 `npm run release:mp`，它会先做完整检查、再生成 JS、最后校验每个页面/组件都有 `.js`。

> 真机预览需要在微信开发者工具里点「预览」，用手机扫码。分享、保存相册等能力需要真实 AppID。

## 分享给别人试玩（不公开）

1. 打开 WorkBuddy 生成的小程序应用卡预览。
2. 点预览右上角「分享」→ 选择「试用小程序」，扫码创建后发布；适合临时分享，无需公开审核。
3. 发布后在分享面板复制或下载对应版本的小程序码，或直接把小程序卡片发给朋友试玩。
4. 也可以选择「绑定已有小程序」，发布体验版并把朋友加为体验者；这同样不对外公开。
5. 代码改动不会自动同步，改完代码要回到分享面板点「更新」重新发布。

> 试用小程序的有效期以分享面板显示为准。结果页「保存到相册」需要在小程序后台的《用户隐私保护指引》里声明相册（仅写入）用途；未配置时仍可用页内「发给朋友试玩」或右上角菜单分享。

## 常用命令

```bash
npm install
npm run check        # 类型检查 + 49 个单测 + 小程序静态检查 + 页面冒烟
npm run test         # 只跑单测
npm run typecheck    # 只做类型检查
npm run build:mp     # 把 miniprogram/**/*.ts 编译成同目录的 .js（发布必须）
npm run watch:mp     # 监听并持续编译
npm run release:mp   # check + build:mp + 校验每个页面/组件都有 .js
npm run validate:mp  # 检查页面/组件文件、JSON、WXML 标签与包体
npm run smoke:pages  # 用 mock 的 wx 在 Node 里跑一遍页面 onLoad 与主要交互
npm run build:data   # 重新生成国家与生命表数据（需要 data-src/ 原始数据）
npm run gen:golden   # 重新生成黄金 seed 快照
```

## 目录

```
miniprogram/          # 源码是 .ts；build:mp 会在旁边生成 .js
├── app.js            # 编译产物，勿手改
├── pages/
│   ├── home/       首页：抽签设置、世界点位、概率前五
│   ├── draw/       转盘与出生证明
│   ├── game/       人生主界面：推进、选择、属性、家庭、财务、存档
│   ├── result/     结果、人生方格、时间线、分享海报
│   ├── data/       国家数据与来源
│   ├── about/      方法、假设与免责声明
│   └── privacy/    隐私保护指引
├── components/
│   ├── globe/            Canvas 世界点位
│   ├── scene/            Canvas 像素场景与家人
│   ├── life-grid/        Canvas 人生方格（90 年 × 52 周）
│   ├── stat-bars/        属性条
│   ├── choice-sheet/     事件选择弹层
│   └── reflection-sheet/ 5/15/30/50/70 岁反思
├── engine/         纯 TS 引擎，不依赖 wx.*
│   ├── rng.ts      FNV-1a + mulberry32，域分隔
│   ├── draw.ts     加权抽国家
│   ├── mortality.ts 生命表查表与累计 hazard
│   ├── events.ts   事件调度与成功率
│   ├── game.ts     create / advance / choose / reflect / summarize
│   └── replay.ts   分享链接的选择序列重放
├── data/
│   ├── countries.generated.ts   UN WPP 2024 + World Bank WDI
│   ├── mortality.generated.ts   生命表参数 + hazard 分位表
│   ├── events.zh.ts             34 个原创中文事件
│   └── name-pools.ts            国家/地区姓名库
└── utils/           Canvas、存档、分享 path、格式化、标签
```

## 发布报错：Couldn't resolve the Js file

如果预览/发布工具提示每个页面、组件都缺少 `.js`，说明它没有替你编译 TypeScript。运行：

```bash
npm run build:mp
```

确认 `miniprogram/pages/*/index.js`、`miniprogram/components/*/index.js`、`miniprogram/app.js` 都存在，再重新打开或刷新项目后发布。发布前建议直接跑：

```bash
npm run release:mp
```

它会检查类型、跑 49 个测试、生成 JS，并校验每个页面/组件都有编译产物。`project.config.json` 的 `packOptions` 已忽略 `.ts`/`.map`，上传包里只有 JS 和 WXML/WXSS/JSON。

## 数据

- 出生数、人口、预期寿命、婴儿/五岁以下死亡率、生育率、出生性别比：UN World Population Prospects 2024（Medium）。
- 人均 GDP（PPP）、城镇化、教育完成率、识字率、就业结构：World Bank World Development Indicators（2015–2024 最新可用年份）。
- 233 个国家/地区参与抽取，2026 年覆盖约 99.86% 的全球出生。缺失指标用同区域、同收入组中位数补齐，并在数据页标注来源与年份。
- 中国台湾地区、香港特别行政区、澳门特别行政区因数据口径与合规原因未纳入抽取。
- 原始 CSV 缓存在 `data-src/`（已 gitignore）。重新生成：

```bash
curl -L "https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_Demographic_Indicators_Medium.csv.gz" \
  -o data-src/wpp/wpp2024_demographic_indicators_medium.csv.gz
npm run build:data
npm run gen:golden
npm run test
```

## 确定性

同一个 seed + 同一套设置 + 同一个数据版本，会得到同一段人生。分享链接携带 seed 和玩家的选项序列（`c` 参数），朋友打开后看到的是同一段人生，而不是重新抽一次。

为了跨 iOS（JavaScriptCore）和 Android（V8）保持一致，运行时不做 `Math.exp/log` 分支；生命表 hazard 在构建期算好并量化成整数，运行时只做整数查表和线性插值。

## 已知限制

- 发布前必须先跑 `npm run build:mp`。开发者工具上传时不会替你编译 TypeScript；缺少 `.js` 会报 `Couldn't resolve the Js file`。`project.config.json` 的 `packOptions` 已经忽略 `.ts`/`.map`，只上传 JS。
- 还没有在真机上跑过完整 QA。需要重点验证：Canvas 首帧、海报保存、分享回流、杀进程续玩、不同屏幕比例。
- 首版海报不含动态小程序码。需要二维码时接微信云开发 `wxacode.getUnlimited`。
- 首版只有中文。文案已经集中在 `data/events.zh.ts` 与 `utils/labels.ts`，后续可拆 i18n。
- 小程序类目、名称、隐私保护指引还需要在微信公众平台配置；代码里已有隐私页与 `wx.requirePrivacyAuthorize` 调用。名称建议避开「游戏」「投胎」「抽奖」等字眼，按互动叙事 / 科普 / 生活模拟申报。
- 结果页的“死亡走马灯”目前是简化版：死亡页展示 3 个时刻，点击进入完整结果页。

## 原创性

本项目的机制参考了公开的人生模拟器玩法，但事件文案、像素形象、配色、组件和数据结构都是独立编写。没有复制任何参考产品的品牌、文案、插画或代码。数据和公式来自 UN 与 World Bank 的公开数据。

每段人生都是虚构，不是对任何真实个人命运的预测。
