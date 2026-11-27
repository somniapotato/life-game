# 技术设计：微信小程序人生模拟器

## 1. 总体架构

```
┌─────────────────────────────────────────────┐
│ 微信小程序（原生 + TypeScript）              │
│                                             │
│  pages/                                     │
│   home → draw → game → result → data/about  │
│        │                                    │
│  components/  (WXML/WXSS/Canvas)            │
│        │                                    │
│  engine/  纯 TS、无 wx API、可在 Node 测试   │
│   rng · draw · mortality · events · game    │
│        │                                    │
│  data/    构建期生成的国家表、生命表、事件   │
└─────────────────────────────────────────────┘
          ↑ 构建期
  scripts/build-data.mts
  UN WPP 2024 + World Bank WDI (CSV/JSON)
```

原则：

1. **引擎与平台分离**。`engine/` 不 import 任何 `wx.*`，全部纯函数；小程序层只负责渲染与调度。
2. **数据在构建期定型**。国家指标、生命表 hazard、名称库、事件库编译成 TS/JSON 常量，运行时零网络请求。
3. **确定性优先**。所有随机来自种子派生的整数 PRNG；决策路径不做跨引擎可能不一致的浮点超越函数。
4. **状态可序列化**。完整人生状态是普通 JSON，可直接进 `wx.setStorageSync`，也可作为测试快照。

## 2. 目录结构

```
life-game/
├── project.config.json
├── package.json                 # 依赖与脚本
├── tsconfig.json
├── vitest.config.ts
├── scripts/
│   ├── build-data.mts           # 数据管线
│   └── gen-golden.mts           # 黄金种子快照
├── data-src/                    # 原始 CSV（git 忽略）
├── miniprogram/
│   ├── app.ts / app.json / app.wxss
│   ├── pages/
│   │   ├── home/
│   │   ├── draw/
│   │   ├── game/
│   │   ├── result/
│   │   ├── data/
│   │   └── about/
│   ├── components/
│   │   ├── globe/               # Canvas 地球点位
│   │   ├── pixel-avatar/        # 像素小人（纯 Canvas 绘制）
│   │   ├── stat-bars/
│   │   ├── choice-sheet/
│   │   ├── life-grid/           # 人生方格 Canvas
│   │   ├── timeline/
│   │   ├── country-picker/
│   │   └── poster/              # 分享海报 Canvas
│   ├── engine/
│   │   ├── types.ts
│   │   ├── hash.ts              # FNV-1a
│   │   ├── rng.ts               # mulberry32 + 域分隔
│   │   ├── draw.ts              # 加权抽国家
│   │   ├── names.ts
│   │   ├── mortality.ts         # 查表 + 整数插值
│   │   ├── stats.ts
│   │   ├── finance.ts
│   │   ├── family.ts
│   │   ├── events.ts            # 事件调度与结算
│   │   ├── game.ts              # create / advance / choose / die
│   │   └── result.ts            # 结果摘要
│   ├── data/
│   │   ├── countries.generated.ts
│   │   ├── mortality.generated.ts
│   │   ├── country-names.zh.ts
│   │   ├── name-pools.ts
│   │   ├── events.zh.ts
│   │   └── meta.ts
│   ├── utils/
│   │   ├── canvas.ts
│   │   ├── share.ts
│   │   ├── storage.ts
│   │   ├── format.ts
│   │   └── i18n.ts
│   └── styles/
│       ├── tokens.wxss
│       └── typography.wxss
└── tests/
    ├── engine/
    │   ├── rng.test.ts
    │   ├── draw.test.ts
    │   ├── mortality.test.ts
    │   ├── events.test.ts
    │   ├── finance.test.ts
    │   ├── game.test.ts
    │   └── golden.test.ts
    └── fixtures/golden-seeds.json
```

## 3. 页面与状态机

```
home
  └─(开始)─> draw ──(3s)──> certificate ──(开始人生)──> game
                                                        │
                                    ┌───────────────────┤
                                    ↓                   ↓
                                 pending 事件         reflection
                                    │                   │
                                    └──> 结算 ──────────┘
                                                        │
                                                    death ─> montage ─> result
                                                                          ├─> 分享海报
                                                                          ├─> 重开 ─> draw
                                                                          └─> 回首页
```

`game` 页内部阶段：`roulette`（也可放在 draw 页）→ `certificate` → `dashboard` → `death` → `montage` → `result`。小程序拆页后：

- `draw` 页：转盘 + 出生证明（两步同一页，避免返回栈过深）
- `game` 页：dashboard + 选择弹层 + 反思弹层 + 死亡/走马灯
- `result` 页：结果详情 + 海报

## 4. 核心数据契约

### 4.1 种子与随机

```ts
type Seed = string; // 1-64 位 [A-Za-z0-9_-]

// FNV-1a 32 位
function hash32(s: string): number;

// 域分隔的确定性随机流：同一 seed 下不同用途互不影响
function rng(seed: Seed, domain: string): () => number; // [0,1)
```

禁止在引擎内使用 `Math.random()`。所有随机调用都带 domain：`country`、`sex`、`urban`、`quintile`、`mortality`、`market:2026`、`event:<id>:outcome:<n>` 等。

### 4.2 国家数据

```ts
interface CountryMetric {
  value: number;
  year: number | null;
  basis: 'country' | 'region-income median';
  donorYears?: [number, number];
}

interface Country {
  iso3: string;
  iso2: string;
  nameZh: string;
  region: string;
  incomeGroup: string;
  lat: number;
  lon: number;
  births: { '1986': number; '2026': number; '2066': number };
  population: number;
  metrics: {
    lifeMale: CountryMetric;
    lifeFemale: CountryMetric;
    sexRatio: CountryMetric;
    urban: CountryMetric;
    gdpPpp: CountryMetric;
    infantMortality: CountryMetric;
    under5Mortality: CountryMetric;
    primary: CountryMetric;
    secondary: CountryMetric;
    tertiary: CountryMetric;
    literacy: CountryMetric;
    fertility: CountryMetric;
    agriculture: CountryMetric;
    industry: CountryMetric;
    employment: CountryMetric;
  };
}
```

### 4.3 生命表

构建期按 `iso3 × sex × era(1986/2026/2066)` 生成 0–110 岁逐年 hazard，存成整数（`Math.round(hazard * 1e6)`）：

```ts
interface LifeTable {
  expectancy: number;       // 与 WPP 对齐
  infant: number;
  under5: number;
  hazards: number[];        // 长度 111，百万分率整数
}
```

运行时用整数插值计算累计 hazard，避免 `Math.exp/log` 的跨引擎差异。校准方法：参数化 Makeham–Gompertz + 婴幼儿段，二分搜索参数使 `e0` 等于目标预期寿命；构建期检查 `|e0 - WPP| <= 0.1` 岁。

### 4.4 人生状态

```ts
interface GameState {
  version: 2;
  seed: Seed;
  settings: Settings;
  country: Country;
  birthYear: 1986 | 2026 | 2066;
  month: number;
  name: string;
  sex: 'male' | 'female';
  urban: boolean;
  quintile: 1 | 2 | 3 | 4 | 5;
  religion: 'secular' | 'christian' | 'muslim' | 'hindu' | 'buddhist' | 'local';
  social: 'mixed' | 'small' | 'moving';
  family: Person[];
  age: number;              // 0..110，步长 0.25
  phase: 'alive' | 'dead';
  stats: { health: number; happiness: number; knowledge: number; relationships: number };
  focus: Focus;
  income: number;
  worth: number;
  education: Education;
  career: Career;
  flags: string[];
  events: string[];
  pending: string | null;   // 当前待决策事件 id
  records: LifeRecord[];
  years: YearSnapshot[];
  reflections: Record<number, string>;
  reflection: number | null;
  deathAge: number | null;
  cause: 'childhood' | 'illness' | 'later' | null;
  hazardBudget: number;     // 整数化
  hazardSpent: number;
  expectancy: number;
}
```

所有引擎入口都是纯函数：

```ts
createGame(seed, settings): GameState
advance(state, years): GameState       // 停在 pending / reflection / death
choose(state, optionIndex): GameState
reflect(state, text): GameState
finish(state): GameState               // 快进到死亡（自动选择）
summarize(state): LifeSummary          // 结果页数据
```

`advance` 必须满足：不改入参、不跳步、事件与反思优先于继续推进；任何输入下 `age` 不减小，循环在 800 步内终止。

### 4.5 事件

```ts
interface GameEvent {
  id: string;
  min: number;
  max: number;
  requires?: string[];
  excludes?: string[];
  choices: Choice[];
}

interface Choice {
  label: string;            // i18n key
  odds: number;             // 0..1
  cost?: number;            // 占国家 GDP PPP 的比例
  success: Effect;
  failure?: Effect;
}

interface Effect {
  stats?: Partial<Stats>;
  flags?: string[];
  remove?: string[];
  money?: number;           // 占 GDP PPP 的比例
  income?: number;          // 占 GDP PPP 的比例
  education?: Education;
  career?: Career;
  family?: 'partner' | 'child' | 'pet';
  urban?: boolean;
}
```

调度：按 `min..max`、`requires/excludes`、未触发过筛选，取年龄最小者；同一年只出一个事件。结算用 `rng(seed, 'event:<id>:outcome:<n>')` 判定成败，并写入记录。

### 4.6 属性与财务

- 属性 0–100 整数；焦点每年固定增减，健康随年龄衰减（65 岁后加速），吸烟/慢性病叠加。
- 收入基准 = `max(100, gdpPpp)`；学历/职业/事件给倍率。
- 年度支出 = `base + 子女数 × 系数`，收入 15% 为税费，负净值计息，投资按 `rng(seed, 'market:<year>')` 派生收益率（整数百分比）。
- 所有金额四舍五入到整数；禁止 NaN/Infinity，测试覆盖。

### 4.7 存档

```ts
// key: life-game:save:v2
interface SaveSlot {
  version: 2;
  savedAt: number;
  dataVersion: string;   // 数据/模型版本，不匹配则提示重开
  state: GameState;
}
```

每年结算后与选择后写入；`home` 页检测存档显示「继续人生」。结果页生成后清除当前存档，保留最近 20 条人生摘要用于「我的人生记录」（可选）。

## 5. 小程序层设计

### 5.1 渲染

- 常规 UI：WXML/WXSS + rpx；不使用第三方 UI 库，减少包体。
- 地球点位：`<canvas type="2d">`，以 lat/lon 投影到等距圆柱，按 seed 派生点位漂移；每秒 1 帧即可。
- 像素小人：Canvas 用矩形拼，不引入图片资源；肤色/发型/服装由 quintile + seed 派生。
- 人生方格：Canvas 2D，90 年 × 52 周（4680 格），按年龄填色，里程碑高亮；点击某年可在下方显示当年记录（可选）。
- 时间线/记录流：WXML 列表，长列表用 `recycle-view` 或分页渲染，避免一次性渲染数百节点。

### 5.2 分享

- `onShareAppMessage`：`path=/pages/game/index?seed=<seed>&...`，标题带国家与寿命。
- `onShareTimeline`：需要 `app.json` 配置；同样带 seed。
- 海报：Canvas 2D 绘制 750×1200，`wx.canvasToTempFilePath` → `wx.saveImageToPhotosAlbum`；拒绝授权时引导 `wx.openSetting`。
- 首版海报不含动态小程序码；需要二维码时二期接云开发 `wxacode.getUnlimited` 并缓存。

### 5.3 性能与包体

- 国家数据约 215 条 × 15 指标，预计 120–200KB（TS 常量，经构建压缩）。
- 生命表按 `215 × 2 × 3 × 111` 整数存储约 143K 个数，太大。方案：按 5 岁一档存（24 档）约 31K 个数（~150KB gzip 前），运行时线性插值；或只存参数（e0、婴儿/五岁死亡率）运行时用整数近似公式。**首选参数化 + 构建期校验**，包体最小；若校准精度不足再退回 5 岁档表。
- 事件文案约 30 × 3 × 200 字 ≈ 20KB；名称库约 20 组 × 9 名。
- 主包只放首页 + 引擎 + 数据；`result`、`data`、`about` 可作为分包，主包控制在 700KB 内。
- 启动时只加载首页；游戏页按需加载引擎（`require` 动态分包或静态导入，实测后定）。

### 5.4 兼容与合规

- 基础库最低版本 2.30+；Canvas 2D 需要 2.9+，`onShareTimeline` 需要 2.11+。
- 隐私：不采集个人信息；如使用 `saveImageToPhotosAlbum`，在 `app.json` 声明隐私接口用途；提供隐私政策页。
- 内容：死亡、疾病、贫富差距等表述保持克制；所有人生为虚构，不预测真实命运；避免对任何国家/宗教的刻板描写。
- 类目：按「教育 / 生活服务 / 工具」申报，名称避免「游戏」「抽奖」「投胎」等敏感词（名称待定）。

## 6. 数据管线

1. 下载/缓存 UN WPP 2024 与 World Bank WDI CSV 到 `data-src/`（不入库）。
2. `scripts/build-data.mts`：
   - 解析国家、出生数（1986/2026/2066）、预期寿命、婴儿/五岁以下死亡率、性别比、城镇化、GDP PPP、教育、就业、生育率。
   - 缺失值用同 region + incomeGroup 中位数填充，写 `basis` 与 `donorYears`。
   - 生成中文国名（CLDR/ISO），合并 `name-pools`。
   - 校准生命表参数并写 `mortality.generated.ts`。
   - 输出 `meta.json`：数据版本、抓取日期、覆盖率、总出生数、来源 URL。
   - 校验：215 条、无负值、总出生数与 WPP 偏差 < 0.5%、前五国家与公开数据一致。
3. 版本号写入 `data/meta.ts`；存档带 `dataVersion`，避免模型变更后旧存档错乱。

## 7. 测试策略

- 单元测试（Vitest，Node 环境）：
  - RNG：同 seed 同序列；不同 domain 不相关；10 万次均匀性。
  - 抽取：10 万次分布与权重卡方检验；边界国家（权重 0）不被抽中。
  - 生命表：`e0` 与 WPP 误差 ≤ 0.1 岁；婴儿死亡率区间正确；生存曲线单调。
  - 事件：年龄窗口不重叠错乱、所有事件可达、结算无 NaN、选项成功率在 [0.05, 0.98]。
  - 财务：随机 1 万段人生无 NaN/Infinity，净值与流水自洽。
  - 整局：1 万个 seed 全部在 800 步内死亡；同 seed 两次结果深比较一致。
- 黄金快照：10 组 seed 的 `LifeSummary` 存 `tests/fixtures/golden-seeds.json`，跨平台手测对照。
- 小程序冒烟：`miniprogram-automator` 跑首页 → 抽签 → 选择 → 结果 → 分享 path；真机 iOS/Android 各一台。
- 性能：开发者工具 Performance 面板 + 真机冷启动计时；海报生成计时。

## 8. 关键取舍

| 取舍 | 选择 | 理由 |
|---|---|---|
| 原生 vs Taro | 原生 + TS | 包体小、Canvas/分享最稳；引擎纯 TS 已可复用，未来出 H5 可单独包一层 |
| 数据运行时计算 vs 构建期生成 | 构建期 | 跨端确定性与启动性能；数据可追溯 |
| SVG vs Canvas | Canvas | 小程序 SVG 支持有限；人生方格/地球点位用 Canvas 更稳 |
| 动态码海报 vs 无码海报 | 首版无码 | 避免后端与审核复杂度；分享卡片已能复现 |
| 30/60/90 分钟 | 保留 | 影响推进速度，不影响结果；默认 30 分钟 |

## 9. 风险与缓解

1. **类目审核**：玩法像游戏。缓解：名称与类目避开「游戏」，无充值/广告/抽奖，准备隐私政策与方法说明，必要时改为「互动叙事」定位。
2. **跨端浮点差异**：生命表与市场收益预计算/整数化；黄金 seed 真机对照。
3. **内容工作量**：事件先做 25–30 个，按年龄分层保证每段人生都有 2–3 个关键选择；文案走一次敏感度审校。
4. **包体**：主包只留核心，结果/数据/关于分包；图片零资源（Canvas 绘制）。
5. **长局存档**：每年写入，控制频率；存档体积 < 200KB。
6. **数据署名**：关于页固定展示 UN WPP 2024、World Bank WDI 版本与链接文本。

## 10. 开放问题

- 小程序名称与类目未定（影响审核与品牌）。
- 是否接受首版海报无动态小程序码。
- 事件文案由谁终审（产品/法务）。
