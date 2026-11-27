# WeChat Mini Program Guidelines

## Stack

- Native WeChat mini program (WXML/WXSS) + TypeScript.
- `project.config.json` compiles `.ts` with the built-in TypeScript plugin.
- Engine and data live in `miniprogram/engine` and `miniprogram/data`; they must not import `wx.*`.
- Tests run in Node with Vitest; UI pages are smoke-tested with mocked `wx` in `scripts/smoke-pages.mts`.

## Engine Rules

- The engine is pure functions over serializable state. No `wx.*`, no timers, no DOM.
- All randomness comes from `rng(seed, domain)` in `engine/rng.ts`. Never call `Math.random()` inside the engine.
- Decision paths avoid transcendental `Math.exp/log/sin/cos`; mortality hazards are generated at build time and stored as integers. This keeps iOS (JavaScriptCore) and Android (V8) results identical.
- Every engine change must keep `tests/fixtures/golden-seeds.json` green. If behavior changes intentionally, regenerate with `npm run gen:golden`.
- A full life must terminate within 800 `advance` steps and never produce `NaN`/`Infinity`.

## Data Pipeline

- Sources: UN WPP 2024 and World Bank WDI.
- `scripts/build-data.mts` writes `miniprogram/data/countries.generated.ts` and `mortality.generated.ts`. Never edit generated files by hand.
- After changing the pipeline, run:

```bash
npm run build:data
npm run gen:golden
npm run check
```

- Bump `DATA_META.version` whenever the generated data changes; saves are rejected when the version differs.

## Pages And Components

- Pages are in `miniprogram/pages/<name>/index.{ts,json,wxml,wxss}`.
- Components are in `miniprogram/components/<name>/`.
- A component that relies on shared classes from `app.wxss` (`.sheet`, `.btn`, `.fine`, `.numeric`, CSS variables) must set `options: { styleIsolation: 'apply-shared' }`.
- Canvas components must set `:host { display:block; width:100%; height:100%; }` and be wrapped in a fixed-height container.
- Canvas 2D setup lives in `utils/canvas.ts`; it handles DPR, hidden canvas fallback, and selector scoping.
- WXML lists need stable `wx:key` values. Do not use array index for lists that can reorder.
- Share paths must include `seed`, `era`, `by`, `minutes`, and the choices string `c` when sharing a finished life.

## Storage And Sharing

- Storage keys are namespaced `another-life:*` and versioned (`v2`).
- `utils/storage.ts` rejects slots whose `dataVersion` differs from `DATA_META.version`.
- The choices string is the chronological sequence of option indices (`0`–`2`) encoded by `engine/replay.ts`. `replayLife` uses it to reproduce a shared life.
- Saving a poster uses `wx.canvasToTempFilePath` then `wx.saveImageToPhotosAlbum`; always handle permission denial and route to `wx.openSetting`.

## Content

- All Chinese copy is original. Do not copy text, art, fonts, or branding from the reference product.
- Keep death, inequality, religion, and country descriptions factual and non-stereotyped.
- Every result page includes the disclaimer: this is a fictional life, not a prediction.

## Validation

```bash
npm run check   # typecheck + 49 tests + WXML/JSON/package static check + page smoke
```

Real-device checks still required before release: iOS/Android golden-seed parity, share round-trip, album permission, kill-and-resume, cold start, and poster rendering.
