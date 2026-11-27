# 执行计划：微信小程序人生模拟器

> 前提：D1 采用方案 A（v2 互动人生），技术栈为微信原生小程序 + TypeScript；若 D1 改为 B/C，先改本文件的范围与里程碑。

## 0. 里程碑总览

## 进度（2026-11-27）

| 阶段 | 状态 | 说明 |
|---|---|---|
| M0 | 完成 | 工程骨架、数据管线、静态检查脚本 |
| M1 | 完成 | 确定性引擎、34 个原创事件、49 个测试、10 组黄金 seed |
| M2 | 完成 | 首页、转盘抽签、出生证明 |
| M3 | 完成 | 主游戏页、选择、属性、家庭、财务、存档、自动选择 |
| M4 | 完成 | 死亡页、结果页、人生方格、海报绘制与保存入口 |
| M5 | 完成 | 数据页、方法页、来源与免责声明 |
| M6 | 待做 | 需要微信开发者工具与真机：三端一致性、分享回流、相册授权、性能与提审 |

当前 `npm run check` 通过：类型检查、49 个单测、小程序静态检查、页面冒烟（上传包约 724KB，含编译后 JS）。

评审修复已合入：婴儿/五岁以下死亡率插值、组件属性 kebab-case、朋友圈分享回流、丢失事件 id 的存档死锁、结果页死亡原因/反思/年度流水、失败效果预览、隐私保护指引、时代分段指标、简体中文国名、构建期数据校验。


| 阶段 | 交付物 | 估时（单人） |
|---|---|---|
| M0 | 工程骨架、数据管线、CI 脚本 | 3–4 天 |
| M1 | 确定性引擎 + 单元测试 + 黄金快照 | 5–6 天 |
| M2 | 首页、抽签、出生证明 | 2–3 天 |
| M3 | 主游戏页：推进、选择、属性、家庭、财务、存档 | 5–7 天 |
| M4 | 死亡、结果页、人生方格、分享海报 | 4–5 天 |
| M5 | 数据页、方法页、隐私与合规文案 | 2–3 天 |
| M6 | 真机 QA、性能与包体、提审 | 3–5 天 |

合计约 3–4 周。事件文案（25–30 个）在 M1–M3 期间并行写。

## 1. M0 工程与数据

- [ ] `npm init`，安装 `typescript`、`vitest`、`@types/wechat-miniprogram`、`miniprogram-automator`（可选）、`tsx`。
- [ ] 建 `project.config.json`（appid 留占位，`miniprogramRoot: miniprogram/`）。
- [ ] `tsconfig.json`：`strict: true`、`noUncheckedIndexedAccess: true`、`module: ESNext`。
- [ ] `app.json` 页面注册；`app.wxss` 设计 token（颜色、字号、间距、圆角、阴影）。
- [ ] `scripts/build-data.mts`：
  - [ ] 下载/解析 UN WPP 2024 出生数、预期寿命、婴儿/五岁以下死亡率、性别比、生育率。
  - [ ] 解析 World Bank WDI：GDP PPP、城镇化、小学/中学/大学、识字率、农业/工业/就业。
  - [ ] 缺失值 region+income 中位数兜底，写 `basis` / `donorYears`。
  - [ ] 中文国名（CLDR/ISO）与 20 组姓名库。
  - [ ] 输出 `countries.generated.ts`、`mortality.generated.ts`、`meta.ts`。
  - [ ] 校验脚本：215 国、总出生数、前五国家、无负值。
- [ ] `vitest.config.ts` + `npm run test` / `typecheck` / `build:data`。

验证：

```bash
npm run build:data
npm run typecheck
npm run test
```

## 2. M1 确定性引擎

- [ ] `engine/hash.ts`：FNV-1a 32 位。
- [ ] `engine/rng.ts`：mulberry32 + domain 分隔；测试同 seed 同序列。
- [ ] `engine/draw.ts`：加权抽国家（出生数/人口）、时代与年份解析、概率计算。
- [ ] `engine/mortality.ts`：读取预计算参数/表，整数插值累计 hazard；`surviveTo`、`sampleDeathAge`。
- [ ] `engine/names.ts`：按国家与性别取名，父母/伴侣/子女共用。
- [ ] `engine/stats.ts` / `finance.ts` / `family.ts`：属性、年度结算、家庭生老病死。
- [ ] `engine/events.ts` + `data/events.zh.ts`：
  - [ ] 事件 schema 与调度（年龄窗口、requires/excludes、一次性）。
  - [ ] 25–30 个原创事件，覆盖 0–90 岁；每个 2–3 个选项，含成功/失败效果。
  - [ ] 成功率受知识影响（考试/求职/专业选择等）。
- [ ] `engine/game.ts`：`createGame / advance / choose / reflect / finish / summarize`。
- [ ] 单元测试：抽取分布卡方、生命表校准、事件可达、财务无 NaN、整局终止、同种子一致性。
- [ ] `scripts/gen-golden.mts` 生成 10 组黄金 seed 摘要。

验证：

```bash
npm run test
npm run gen:golden
```

## 3. M2 首页、抽签、出生证明

- [ ] `pages/home`：标题、玩法说明、存档入口、设置面板（时代/权重/时长/真实出生国）、概率前五、数据/方法入口。
- [ ] `components/globe`：Canvas 地球点位 + 出生/死亡计数动效。
- [ ] `pages/draw`：转盘（国家名快速切换，3 秒）→ 出生证明卡片。
- [ ] 出生证明：国家、年份、性别、城乡、出生概率、seed；「开始人生」「换一个」。
- [ ] 分享：`onShareAppMessage` 带 seed 与设置。
- [ ] 页面返回栈与深链：从分享进入直接跳到 `draw` 的出生证明或继续存档。

## 4. M3 主游戏页

- [ ] `pages/game` 状态机：dashboard / death / montage。
- [ ] 顶部年龄钟：年龄、年份、姓名、推进速度、暂停/继续、1x/2x。
- [ ] 左侧护照卡：像素小人、姓名、国家、性别、学历/职业、seed。
- [ ] 场景区：城乡/天气/昼夜的 Canvas 小场景 + 家人像素小人。
- [ ] 焦点 chips：7 种，显示每年增减；切换即时生效。
- [ ] 属性条：健康/幸福/知识/关系。
- [ ] 财务卡：净值、收入、国内/全球百分位、流水抽屉。
- [ ] 记录流：里程碑/事件/家人离世/平淡年份，按十年筛选。
- [ ] 选择弹层：标题、故事、选项（效果预览、成功率、成本）、键盘/按钮；自动选择倒计时。
- [ ] 反思弹层：5/15/30/50/70 岁输入一句话，存本地。
- [ ] 死亡：死亡页 → 走马灯（7 个关键年份）→ 结果页。
- [ ] 存档：每年与每次选择后写入；`home` 显示「继续」；数据版本不匹配时提示。
- [ ] 无障碍：字号、对比度、按钮热区 ≥ 44px。

验证：

```bash
npm run test
# 开发者工具 + 真机：完整玩一局 30 分钟模式
```

## 5. M4 结果页、人生方格、分享海报

- [ ] `engine/result.ts`：寿命、国家预期寿命对比、学历、职业、出生概率、时间线、家庭、收入百分位、死亡原因。
- [ ] `pages/result`：摘要卡、时间线、国家背景、方法提示。
- [ ] `components/life-grid`：Canvas 人生方格（90×52），里程碑高亮，年龄刻度。
- [ ] `components/poster`：750×1200 Canvas 海报；国家、姓名、寿命、6 个关键时刻、迷你方格、seed、来源与免责声明。
- [ ] 保存相册：授权、失败引导 `wx.openSetting`、成功 toast。
- [ ] 分享：`onShareAppMessage` / `onShareTimeline` 带 seed；从分享进入复现同一人生。
- [ ] 「再活一次」：新 seed 或改设置重开。

验证：

```bash
# 真机：生成海报 → 保存 → 从相册查看；分享给好友/朋友圈打开一致性
```

## 6. M5 数据页、方法页、合规

- [ ] `pages/data`：出生概率排行（可搜索 215 国）、国家指标详情、observed/fallback 与年份标记。
- [ ] `pages/about`：模型假设、数据来源（UN WPP 2024 / World Bank WDI）、版本号、免责声明、隐私政策入口。
- [ ] `app.json` 隐私接口声明、隐私政策页面。
- [ ] 小程序名称、头像、类目、简介文案（避开「游戏」「投胎」「抽奖」等敏感词）。
- [ ] 所有文案原创性检查：grep 参考产品关键词与文案片段。

## 7. M6 测试、性能、提审

- [ ] `miniprogram-automator` 冒烟：首页 → 抽签 → 选择 → 死亡 → 结果 → 分享 path。
- [ ] 黄金 seed 在 iOS/Android/开发者工具三端对照，逐字段一致。
- [ ] 性能：冷启动、推进帧率、海报生成、人生方格滚动；主包/总包体积。
- [ ] 真机矩阵：iPhone 小屏/刘海屏、Android 中端机、字体放大。
- [ ] 断网、杀进程、拒绝相册授权、分享回流等异常路径。
- [ ] 提审材料：版本说明、测试账号（无需）、隐私政策、类目资质。
- [ ] 审核被拒预案：调整类目/名称/描述；隐藏「游戏」表述；补充科普定位。

## 8. 验证命令

```bash
npm run build:data       # 生成国家/生命表数据
npm run typecheck        # tsc --noEmit
npm run test             # Vitest 引擎测试
npm run gen:golden       # 生成黄金快照
npm run smoke            # miniprogram-automator 冒烟（需开发者工具）
```

## 9. 高风险文件与回滚点

| 文件/模块 | 风险 | 回滚/缓解 |
|---|---|---|
| `scripts/build-data.mts` + generated 数据 | 数据源格式变化、覆盖率不足 | 数据文件带版本；保留上一版生成物；校验脚本失败即阻断 |
| `engine/mortality.ts` | 寿命分布偏离 WPP、跨端不一致 | 构建期校准 + 黄金 seed 三端对照；参数化失败则退回 5 岁档表 |
| `engine/game.ts` | 状态机卡死、存档不兼容 | 纯函数 + 800 步终止测试；存档 version 与 dataVersion 双校验 |
| `data/events.zh.ts` | 内容敏感、事件覆盖断层 | 按年龄段清单核对；敏感词审校；每段人生至少 2 个关键选择 |
| `components/poster` | 海报错位、保存失败 | 多机型截图对照；失败兜底提示与重试 |
| 存档 key/schema | 升级后旧档崩溃 | 版本不匹配直接提示重开，不迁移 |

## 10. 开工前检查

- [ ] D1（玩法范围）、D2（技术栈）、D3（事件数量）已确认。
- [ ] 小程序名称与类目已定。
- [ ] 数据源可访问、许可与署名方式已确认。
- [ ] 事件文案负责人与审校方式已定。
- [ ] 设计 token 与视觉方向已定（暖纸色 + 像素小人 + 地球点位，原创资产）。

## 11. 建议的任务拆分（如需要）

- 子任务 1：数据管线与引擎（M0–M1）
- 子任务 2：抽签与主游戏 UI（M2–M3）
- 子任务 3：结果、分享、数据与合规（M4–M6）

依赖写在各子任务的 prd/implement 中，不靠目录层级暗示。
