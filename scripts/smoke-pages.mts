/**
 * 页面冒烟：在 Node 里用 mock 的 wx / Page / Component 跑一遍页面 onLoad 与主要交互。
 * 不验证 UI 视觉，只抓运行期异常。
 */
import { advance, choose, createGame, finish } from '../miniprogram/engine/game';
import { encodeChoices } from '../miniprogram/engine/replay';
import { getEvent } from '../miniprogram/engine/events';

const storage = new Map<string, unknown>();
const calls: string[] = [];

const wxMock = {
  getStorageSync: (key: string) => storage.get(key),
  setStorageSync: (key: string, value: unknown) => storage.set(key, value),
  removeStorageSync: (key: string) => storage.delete(key),
  navigateTo: (opts: any) => calls.push(`navigateTo:${opts?.url ?? ''}`),
  redirectTo: (opts: any) => calls.push(`redirectTo:${opts?.url ?? ''}`),
  reLaunch: (opts: any) => calls.push(`reLaunch:${opts?.url ?? ''}`),
  navigateBack: () => calls.push('navigateBack'),
  showToast: (opts: any) => calls.push(`toast:${opts?.title ?? ''}`),
  showModal: (opts: any) => calls.push(`modal:${opts?.title ?? ''}`),
  openSetting: () => calls.push('openSetting'),
  setKeepScreenOn: () => {},
  vibrateShort: () => {},
  getWindowInfo: () => ({ pixelRatio: 2 }),
  getSystemInfoSync: () => ({ pixelRatio: 2 }),
  createSelectorQuery: () => {
    const query: any = {
      in: () => query,
      select: () => query,
      fields: () => query,
      exec: (cb: (res: unknown[]) => void) => cb([]),
    };
    return query;
  },
  createOffscreenCanvas: undefined,
  canvasToTempFilePath: () => {},
  saveImageToPhotosAlbum: (opts: any) => opts?.fail?.({ errMsg: 'mock' }),
};

(globalThis as any).wx = wxMock;
(globalThis as any).App = () => {};
(globalThis as any).getApp = () => ({ globalData: {} });

let registeredPage: any = null;
let registeredComponent: any = null;
(globalThis as any).Page = (options: any) => {
  registeredPage = options;
};
(globalThis as any).Component = (options: any) => {
  registeredComponent = options;
};

function setNested(target: any, path: string, value: unknown): void {
  const parts = path.split('.');
  let current = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]!;
    if (current[part] === undefined || current[part] === null) current[part] = {};
    current = current[part];
  }
  current[parts[parts.length - 1]!] = value;
}

function instantiate(options: any): any {
  const page = { ...options, data: JSON.parse(JSON.stringify(options.data ?? {})) };
  page.setData = (patch: Record<string, unknown>) => {
    for (const [key, value] of Object.entries(patch)) {
      if (key.includes('.')) setNested(page.data, key, value);
      else page.data[key] = value;
    }
  };
  return page;
}

const realSetTimeout = globalThis.setTimeout;
const realSetInterval = globalThis.setInterval;
(globalThis as any).setTimeout = () => 0;
(globalThis as any).setInterval = () => 0;
(globalThis as any).clearInterval = () => {};

const pageCache = new Map<string, any>();
const useCompiled = process.env.SMOKE_COMPILED === '1';

function actualPath(path: string): string {
  return useCompiled ? path.replace(/\.ts$/, '.js') : path;
}

async function loadPage(path: string, options: Record<string, string> = {}): Promise<any> {
  const target = actualPath(path);
  let definition = pageCache.get(target);
  if (!definition) {
    registeredPage = null;
    await import(target);
    if (!registeredPage) throw new Error(`Page not registered: ${path}`);
    definition = registeredPage;
    pageCache.set(target, definition);
  }
  const page = instantiate(definition);
  if (typeof page.onLoad === 'function') page.onLoad.call(page, options);
  if (typeof page.onShow === 'function') page.onShow.call(page);
  return page;
}

async function main(): Promise<void> {
  const home = await loadPage('../miniprogram/pages/home/index.ts');
  if (!home.data.top || home.data.top.length !== 5) throw new Error('home top 5 missing');
  home.onEra({ currentTarget: { dataset: { key: 'past' } } });
  home.onWeighting({ currentTarget: { dataset: { key: 'population' } } });
  home.onMinutes({ currentTarget: { dataset: { value: 30 } } });
  home.start();
  home.resume();
  home.goData();
  home.goAbout();

  const draw = await loadPage('../miniprogram/pages/draw/index.ts', {
    seed: 'smoke-seed',
    era: 'today',
    by: 'births',
    minutes: '60',
  });
  if (typeof draw.startLife === 'function') draw.startLife();
  draw.again();
  draw.backHome();

  const game = await loadPage('../miniprogram/pages/game/index.ts', {
    seed: 'smoke-seed',
    era: 'today',
    by: 'births',
    minutes: '60',
  });
  if (!game.game) throw new Error('game state missing');
  game.togglePause();
  game.togglePause();
  game.cycleSpeed();
  game.onFocus({ currentTarget: { dataset: { key: 'health' } } });

  let state = game.game;
  for (let i = 0; i < 40 && !state.pending && state.phase === 'alive'; i++) {
    state = advance(state, 0.25);
  }
  game.game = state;
  game.sync();
  if (game.data.pending) {
    game.onToggleAuto();
    game.onToggleAuto();
    game.lastChooseAt = 0;
    game.onChoose({ detail: { index: 0 } });
  }

  let guard = 0;
  while (game.game.phase === 'alive' && guard++ < 500) {
    game.game = advance(game.game, 5);
    game.sync();
    if (game.data.pending) {
      game.lastChooseAt = 0;
      game.onChoose({ detail: { index: 0 } });
    }
    if (game.data.reflection) game.onReflectionSubmit({ detail: { text: '记下' } });
  }
  if (game.game.phase !== 'dead') throw new Error('game did not terminate in smoke');
  game.goResult();
  game.goHome();

  const ghost = await loadPage('../miniprogram/pages/game/index.ts', {
    seed: 'ghost-seed',
    era: 'today',
    by: 'births',
    minutes: '60',
  });
  ghost.game = { ...ghost.game, pending: 'removed-event' };
  ghost.sync();
  if (ghost.data.pending) throw new Error('ghost pending event was not cleared');

  const sharedGame = await loadPage('../miniprogram/pages/game/index.ts', {
    seed: 'shared-seed',
    era: 'today',
    by: 'births',
    minutes: '60',
    c: '000',
  });
  if (sharedGame.game) throw new Error('shared game should redirect to result');

  const life = finish(createGame('result-seed', { era: 'today', weighting: 'births', minutes: 60 }));
  const result = await loadPage('../miniprogram/pages/result/index.ts', {
    seed: life.seed,
    era: 'today',
    by: 'births',
    minutes: '60',
    c: encodeChoices(life),
  });
  if (!result.data.ready) throw new Error('result not ready');
  if (!result.data.timeline.length) throw new Error('result timeline empty');
  if (!result.data.deathCause) throw new Error('result death cause missing');
  result.toggleAll();
  result.toggleLedger();
  if (!result.data.ledger.length) throw new Error('result ledger empty');
  result.goHome();

  const data = await loadPage('../miniprogram/pages/data/index.ts');
  if (!data.data.top.length) throw new Error('data top missing');
  data.onSearch({ detail: { value: '中国' } });
  data.onYear({ currentTarget: { dataset: { year: '1986' } } });
  if (!data.data.filtered.every((item: any) => item.name.includes('中国'))) {
    throw new Error('search filter lost after year switch');
  }
  data.onSelect({ currentTarget: { dataset: { iso: 'CHN' } } });
  if (!data.data.selected) throw new Error('country detail missing');
  data.closeDetail();

  const about = await loadPage('../miniprogram/pages/about/index.ts');
  if (!about.data.version) throw new Error('about version missing');
  about.goPrivacy();
  about.goHome();

  const privacy = await loadPage('../miniprogram/pages/privacy/index.ts');
  privacy.goHome();

  // components should register without throwing
  for (const path of [
    '../miniprogram/components/globe/index.ts',
    '../miniprogram/components/scene/index.ts',
    '../miniprogram/components/life-grid/index.ts',
    '../miniprogram/components/stat-bars/index.ts',
    '../miniprogram/components/choice-sheet/index.ts',
    '../miniprogram/components/reflection-sheet/index.ts',
  ]) {
    registeredComponent = null;
    await import(actualPath(path));
    if (!registeredComponent) throw new Error(`Component not registered: ${path}`);
  }

  console.log(`✓ 页面冒烟通过（${calls.length} 次 wx 调用）`);
  for (const call of calls.slice(0, 12)) console.log(`  · ${call}`);
}

main()
  .catch((err) => {
    console.error('✗ 页面冒烟失败');
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => {
    globalThis.setTimeout = realSetTimeout;
    globalThis.setInterval = realSetInterval;
  });
