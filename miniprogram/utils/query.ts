import { isValidSeed, newSeed } from '../engine/rng';
import type { EraSetting, Minutes, Settings, Weighting } from '../engine/types';

export interface LaunchParams {
  seed: string;
  settings: Settings;
  choices: string;
}

type QueryOptions = Record<string, string | undefined>;

export function parseLaunch(options: QueryOptions): LaunchParams {
  const seed = typeof options.seed === 'string' && isValidSeed(options.seed) ? options.seed : newSeed();
  const era = (['past', 'today', 'future', 'any'] as const).includes(options.era as EraSetting)
    ? (options.era as EraSetting)
    : 'today';
  const weighting: Weighting = options.by === 'population' ? 'population' : 'births';
  const minutes: Minutes = options.minutes === '60' ? 60 : options.minutes === '90' ? 90 : 30;
  const origin = typeof options.origin === 'string' && /^[A-Z]{3}$/.test(options.origin) ? options.origin : undefined;
  return {
    seed,
    settings: { era, weighting, minutes, ...(origin ? { origin } : {}) },
    choices: typeof options.c === 'string' ? options.c.slice(0, 200) : '',
  };
}

export function settingsQuery(settings: Settings): string {
  const parts = [
    `era=${settings.era}`,
    `by=${settings.weighting}`,
    `minutes=${settings.minutes}`,
  ];
  if (settings.origin) parts.push(`origin=${settings.origin}`);
  return parts.join('&');
}

export function lifePath(seed: string, settings: Settings): string {
  return `/pages/game/index?seed=${encodeURIComponent(seed)}&${settingsQuery(settings)}`;
}

/** 分享链接/朋友圈 query 的统一拼装入口，确保设置项不会在任一条分享路径上丢失。 */
export function shareQuery(settings: Settings, choices?: string): string {
  const base = settingsQuery(settings);
  return choices ? `${base}&c=${encodeURIComponent(choices)}` : base;
}

export function resultPath(seed: string, settings: Settings, choices: string): string {
  return `/pages/result/index?seed=${encodeURIComponent(seed)}&${shareQuery(settings, choices)}`;
}

/** 朋友圈分享的 query：必须带 seed，否则朋友打开后无法重放同一段人生。 */
export function shareTimelineQuery(seed: string, settings: Settings, choices?: string): string {
  return `seed=${encodeURIComponent(seed)}&${shareQuery(settings, choices)}`;
}

export function drawPath(seed: string, settings: Settings): string {
  return `/pages/draw/index?seed=${encodeURIComponent(seed)}&${settingsQuery(settings)}`;
}

export function sameSettings(a: Settings, b: Settings): boolean {
  return (
    a.era === b.era &&
    a.weighting === b.weighting &&
    a.minutes === b.minutes &&
    (a.origin ?? '') === (b.origin ?? '')
  );
}
