import { EVENTS, EVENT_COPY } from '../data/events.zh';
import type { EventCopy, GameEvent, GameState, LifeRecord } from './types';

const BY_ID = new Map<string, GameEvent>(EVENTS.map((e) => [e.id, e]));
export const EVENT_ORDER: GameEvent[] = [...EVENTS].sort((a, b) => a.min - b.min || a.max - b.max);

export function getEvent(id: string | null | undefined): GameEvent | undefined {
  return id ? BY_ID.get(id) : undefined;
}

export function getCopy(id: string | null | undefined): EventCopy {
  const copy = id ? EVENT_COPY[id] : undefined;
  return copy ?? { title: '', story: '', after: '' };
}

export function isEligible(state: GameState, event: GameEvent): boolean {
  if (state.phase !== 'alive') return false;
  if (state.events.includes(event.id)) return false;
  if (state.age < event.min || state.age > event.max + 0.999) return false;
  if (event.requires && !event.requires.every((flag) => state.flags.includes(flag))) return false;
  if (event.excludes && event.excludes.some((flag) => state.flags.includes(flag))) return false;
  return true;
}

export function nextEvent(state: GameState): GameEvent | null {
  for (const event of EVENT_ORDER) {
    if (isEligible(state, event)) return event;
  }
  return null;
}

export function optionOdds(state: GameState, event: GameEvent, index: number): number {
  const choice = event.choices[index];
  if (!choice) return 0;
  if (choice.odds >= 1) return 1;
  let bonus = 0;
  if (['field', 'firstJob', 'exam', 'path'].includes(event.id)) {
    bonus += (state.stats.knowledge - 35) / 400;
  }
  if (event.id === 'firstJob') {
    if (index === 0) {
      bonus += state.flags.includes('tech')
        ? 0.18
        : state.education === 'tertiary'
          ? 0
          : -0.18;
    } else if (index === 1) {
      bonus += state.flags.includes('careField') ? 0.15 : 0;
    } else if (state.flags.includes('tradeTraining')) {
      bonus += 0.12;
    }
  }
  return Math.max(0.05, Math.min(0.98, choice.odds + bonus));
}

export function autoChoice(state: GameState, event: GameEvent): number {
  // 自动选择不是「永远选最稳」：按成功率 × 个人偏好做加权随机，
  // 让自动人生也能走到升学、创业、恋爱等不同分支。
  const weights = event.choices.map((_, index) => {
    const preference = 0.6 + preferenceRoll(state.seed, event.id, index) * 0.8;
    return Math.max(0.001, optionOdds(state, event, index) * preference);
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let ticket = autoRoll(state.seed, event.id) * total;
  for (let i = 0; i < weights.length; i++) {
    ticket -= weights[i]!;
    if (ticket < 0) return i;
  }
  return weights.length - 1;
}

function autoRoll(seed: string, eventId: string): number {
  let h = 0x811c9dc5;
  const s = `${seed}:${eventId}:auto`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) / 4294967296;
}

function preferenceRoll(seed: string, eventId: string, index: number): number {
  // 用整数哈希派生，避免引入新的随机流影响主序列。
  let h = 0x811c9dc5;
  const s = `${seed}:${eventId}:preference:${index}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) / 4294967296;
}

export function recordText(state: GameState, record: LifeRecord): string {
  if (record.event) {
    const event = getEvent(record.event);
    const copy = getCopy(record.event);
    const label = event?.choices[record.option ?? 0]?.label ?? '';
    const outcome = record.success ? '这一步走成了' : '这一步没能如愿';
    return `${copy.title} · ${label}。${outcome}。${copy.after}`;
  }
  switch (record.key) {
    case 'bornRecord':
      return `出生在${state.country.nameZh}。`;
    case 'endRecord':
      return '人生结束。';
    case 'graduated':
      return '大学毕业。';
    case 'familyLoss':
      return '一位家人离开了。';
    case 'petLoss':
      return '宠物离开了。';
    case 'quiet0':
    case 'quiet1':
    case 'quiet2':
    case 'quiet3':
      return '平静的一年。';
    default:
      return record.key;
  }
}

export function choiceLabel(eventId: string, option: number): string {
  return getEvent(eventId)?.choices[option]?.label ?? '';
}
