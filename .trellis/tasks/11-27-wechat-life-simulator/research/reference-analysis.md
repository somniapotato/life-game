# 参考产品分析：1in8b.org/zh（80亿分之一投胎模拟器）

> 调研时间：2026-11-27。仅记录机制与数据来源，不复制对方文案、美术与品牌。

## 1. 产品结构

单页应用（Vite + React），纯前端，无登录、无后端接口。主要内容按路由拆包：

- `/zh/` 首页：抽签设置 + 世界出生动效 + 概率排行 + FAQ
- `/{locale}/life/?seed=…&v=1` 结果页：一次性生成完整人生（不可选择）
- `/{locale}/life/?seed=…&v=2` 互动人生：转盘 → 出生证明 → 主界面（逐年推进 + 事件选择）→ 死亡 → 走马灯 → 结果/分享
- `/{locale}/data/` 数据页：国家指标与来源
- `/{locale}/methodology/` 方法说明
- `/{locale}/share/` 分享落地页

语言：en / ja / ko / zh。主题为暖色纸张质感 + 像素小人 + 地球点位。

## 2. 抽签设置

| 项 | 取值 |
|---|---|
| 时代 era | `past` 1986 / `today` 2026 / `future` 2066 / `any` 随机 |
| 权重 by | `births`（出生数）或 `population`（人口） |
| 时长 minutes | 30 / 60 / 90（影响自动推进速度，不影响结果） |
| 真实出生国 origin | 可选，215 个国家/地区 |

种子：1–64 位 `[A-Za-z0-9_-]`，同一 seed + 参数 + 模型版本可复现同一人生。分享链接携带 seed。

## 3. 数据规模与来源

- 215 个国家/地区；2026 模型覆盖约 1.325 亿新生儿，覆盖率 99.84%。
- 出生数：UN WPP 2024（medium projection），经 OWID 整理；1986 为历史估计，2066 为预测。
- 国家指标：World Bank WDI（预期寿命分性别、婴儿/五岁以下死亡率、性别比、城镇化、人均 GDP PPP、小学/中学/大学完成率、识字率、生育率、农业/工业/就业占比）。
- 缺失指标用「同区域 + 同收入组中位数」兜底，并在界面标注 `observed` / `missing` 与年份。
- 概率排行（2026）：印度 17.38%、中国 6.52%、尼日利亚 5.83%、巴基斯坦 5.24%、刚果（金）3.5%。

## 4. 人生生成模型

### 4.1 出生抽取

`weight = births[year]` 或 `population`；按权重累积抽样；随机源为 FNV-1a 哈希 + 种子派生的 PRNG（非 `Math.random`）。

### 4.2 个体属性

- 性别按国家出生性别比抽取。
- 城乡按城镇化率抽取。
- 家庭：母亲/父亲年龄 20–36 / 22–38，姓名按国家名库生成，死亡年龄按国家生命表抽样。
- 五等分位 quintile、宗教、社会流动类型由 seed 决定（影响叙事与选项）。
- 初始属性：健康 75、幸福 64、知识 5、关系 65。

### 4.3 生命表与死亡

用国家预期寿命、婴儿死亡率、五岁以下死亡率拟合分年龄 hazard（婴儿段 + 1–4 岁段 + Makeham–Gompertz 成人段），使生存曲线在出生时的期望寿命与 WPP 对齐。个体用一次抽样的「hazard budget」累计消耗，健康、吸烟、慢性病、收入会修正 hazard。可能出现婴幼儿期死亡。

### 4.4 时间推进与事件

- 以 0.25 年为最小步长推进；每到整年结算：焦点属性、健康衰减、收入增长、支出、投资、家人死亡、记录。
- 事件有年龄窗口、前置 flag、互斥 flag；同一事件只触发一次。
- 事件 = 标题 + 故事 + 3 个选项；每个选项有成功率、成功/失败效果（属性、flag、金钱、收入、职业、学历、家庭增减）。
- 事件触发时暂停自动推进，等待选择；可开启自动选择（按偏好权重）并显示倒计时。
- 人生节点反思：5/15/30/50/70 岁让玩家写一句话，存入结果。
- 事件共 45 个（我们只借鉴结构，文案全部重写）。

事件 ID 列表（按年龄顺序，供架构参考）：
`temperament, hobby, school, friend, pet, exam, smoking, path, field, military, firstJob, firstRejection, love, quitSmoking, home, child, promotion, secondChild, business, disaster, debt, illness, careParent, relationship, retrain, businessShock, checkup, launchChild, retirement, pension, community, mobility, legacy, companion, lateCare, garden, century, libraryCard, lastBus, firstPayslip, savedLetter, neighborKey, sharedRecipe, benchFriends, morningRadio`

### 4.5 焦点与财务

焦点六选一：工作 work / 平衡 balance / 家庭 family / 健康 health / 学习 study / 爱好 hobbies / 投资 invest（共 7 项，界面为多个 chip）。焦点每年给属性增减。

财务：
- 收入以国家人均 GDP PPP 为基准，学历与职业带来倍率。
- 支出 = 基础生活成本 + 子女数 × 系数；收入 15% 为税费/社保；负资产计息；投资按 seed 派生的年度市场收益波动。
- 记录年度收入、支出、净值变化，结果页可展开流水。
- 结果页给出「国内百分位」和「全球百分位」。

### 4.6 结果页

- 寿命、学历、职业、出生概率、性别、城乡。
- 寿命与国家预期寿命对比；<5 岁死亡有专门提示。
- 人生时间线（里程碑 + 事件 + 家人离世 + 平淡年份）。
- 国家背景指标（GDP PPP、城镇化、五岁存活率、生育率）与来源链接。
- 家庭、收入、人生方格（life grid）。
- 分享：生成分享图、复制链接、编辑 seed 重开。

## 5. 微信小程序适配要点

| 参考实现 | 小程序方案 |
|---|---|
| URL query 传 seed | 页面 query + 分享 path；本地缓存当前人生 |
| 浏览器 canvas / SVG | Canvas 2D（地球点位、人生方格、海报）；普通 UI 用 WXML/WXSS |
| `location.assign` | `wx.navigateTo` / `redirectTo` |
| 复制链接 | 分享小程序卡片（`onShareAppMessage`）+ 生成海报保存相册 |
| 语言切换 | MVP 仅中文，文案层预留 i18n key |
| 后端无 | 纯客户端；分享海报二维码如需动态生成，后续接云开发 |
| 游戏品类 | 小程序（非小游戏），类目按「教育 / 工具 / 生活」申报，避免版号问题 |

## 6. 关键风险

1. **跨端确定性**：iOS（JavaScriptCore）与 Android（V8）的 `Math.exp/log/sin` 末位可能不同。方案是把生命表 hazard、市场收益等预计算成表，运行时只做整数/线性插值。
2. **审核类目**：玩法像游戏，若被判定为小游戏，可能要求版号。定位为互动叙事/科普，无充值、无广告、无抽奖实物。
3. **内容量**：45 个事件 × 3 选项 × 多语言文案是最大工作量；MVP 先做 25–30 个中文事件。
4. **数据版权与署名**：UN WPP、World Bank 为公开数据，需在「关于/方法」页署名并标注版本与年份。
5. **原创性**：只复刻机制，不复制对方文案、像素画、品牌名与视觉资产。
