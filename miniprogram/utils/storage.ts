import { DATA_META } from '../data/countries.generated';
import type { GameState, Settings } from '../engine/types';

const SAVE_KEY = 'another-life:save:v2';
const RESULT_KEY = 'another-life:last-result:v2';
const PREFS_KEY = 'another-life:prefs:v2';

export interface SaveSlot {
  version: 2;
  savedAt: number;
  dataVersion: string;
  state: GameState;
}

function safeGet<T>(key: string): T | null {
  try {
    const value = wx.getStorageSync(key) as T | undefined;
    return value ?? null;
  } catch {
    return null;
  }
}

function safeSet(key: string, value: unknown): void {
  try {
    wx.setStorageSync(key, value);
  } catch {
    // 存档失败不应打断游戏。
  }
}

function safeRemove(key: string): void {
  try {
    wx.removeStorageSync(key);
  } catch {
    // ignore
  }
}

export function saveGame(state: GameState): void {
  if (state.phase !== 'alive') {
    safeRemove(SAVE_KEY);
    return;
  }
  const slot: SaveSlot = {
    version: 2,
    savedAt: Date.now(),
    dataVersion: DATA_META.version,
    state,
  };
  safeSet(SAVE_KEY, slot);
}

export function loadSave(): SaveSlot | null {
  const slot = safeGet<SaveSlot>(SAVE_KEY);
  if (!slot || slot.version !== 2 || slot.dataVersion !== DATA_META.version) return null;
  if (!slot.state || slot.state.version !== 2) return null;
  return slot;
}

export function clearSave(): void {
  safeRemove(SAVE_KEY);
}

export function saveLastResult(state: GameState): void {
  const slot: SaveSlot = {
    version: 2,
    savedAt: Date.now(),
    dataVersion: DATA_META.version,
    state,
  };
  safeSet(RESULT_KEY, slot);
}

export function loadLastResult(): GameState | null {
  const slot = safeGet<SaveSlot>(RESULT_KEY);
  if (!slot || slot.version !== 2 || slot.dataVersion !== DATA_META.version) return null;
  return slot.state ?? null;
}

export interface Preferences {
  era: Settings['era'];
  weighting: Settings['weighting'];
  minutes: Settings['minutes'];
  origin?: string;
}

export function loadPreferences(): Preferences | null {
  return safeGet<Preferences>(PREFS_KEY);
}

export function savePreferences(prefs: Preferences): void {
  safeSet(PREFS_KEY, prefs);
}
