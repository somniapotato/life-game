import { autoChoice, getEvent } from './events';
import { advance, choose, createGame, die, reflect } from './game';
import type { GameState, Settings } from './types';

/** 把玩家选过的选项按事件顺序编码成 0–2 的数字串，便于放进分享链接。 */
export function encodeChoices(state: GameState): string {
  return state.records
    .filter((record) => record.event)
    .slice()
    .reverse()
    .map((record) => String(record.option ?? 0))
    .join('');
}

/** 用 seed + 选择串重放同一段人生；缺少选择时退回自动选择。 */
export function replayLife(seed: string, settings: Settings, code: string): GameState {
  let state = createGame(seed, settings);
  let eventIndex = 0;
  for (let i = 0; i < 1000 && state.phase === 'alive'; i++) {
    if (state.pending) {
      const event = getEvent(state.pending);
      if (!event) {
        state = { ...state, pending: null };
        continue;
      }
      const digit = code[eventIndex];
      const option =
        digit !== undefined && /^[0-2]$/.test(digit) ? Number(digit) : autoChoice(state, event);
      eventIndex++;
      state = choose(state, option);
    } else if (state.reflection !== null) {
      state = reflect(state, '');
    } else {
      state = advance(state, 120);
    }
  }
  if (state.phase !== 'dead') state = die(state);
  return state;
}
