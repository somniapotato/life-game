import { hash32 } from './hash';

export type Random = () => number;

/**
 * mulberry32 + 域分隔。同一 seed 下不同 domain 互不影响。
 * 仅使用整数运算，iOS/Android 结果一致。
 */
export function rng(seed: string, domain: string): Random {
  let a = (hash32(`${seed}:${domain}`) || 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 从数组中按均匀随机取一个。 */
export function pick<T>(random: Random, items: readonly T[]): T {
  return items[Math.floor(random() * items.length)] as T;
}

/** 1–64 位字母、数字、下划线、连字符。 */
export function isValidSeed(seed: string): boolean {
  return /^[A-Za-z0-9_-]{1,64}$/.test(seed);
}

/** 生成新种子。只在「重开」时使用，不参与引擎确定性。 */
export function newSeed(): string {
  const time = Date.now().toString(36);
  const salt = Math.floor(Math.random() * 0xffffffff).toString(36);
  return `${time}-${salt}`;
}
