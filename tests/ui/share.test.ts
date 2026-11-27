import { describe, expect, it } from 'vitest';
import type { Settings } from '../../miniprogram/engine/types';
import { parseLaunch, resultPath, shareQuery, shareTimelineQuery } from '../../miniprogram/utils/query';

const settings: Settings = {
  era: 'future',
  weighting: 'population',
  minutes: 90,
  origin: 'JPN',
};

function paramsOf(query: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(query));
}

describe('share links', () => {
  it('preserves every setting and the choice sequence in a result path', () => {
    const path = resultPath('share-seed-01', settings, '0120');
    const params = paramsOf(path.split('?')[1] ?? '');
    const parsed = parseLaunch(params);

    expect(path).toContain('origin=JPN');
    expect(parsed.seed).toBe('share-seed-01');
    expect(parsed.settings).toEqual(settings);
    expect(parsed.choices).toBe('0120');
  });

  it('includes the seed in timeline queries so a friend sees the same life', () => {
    const query = shareTimelineQuery('share-seed-01', settings, '12');
    const parsed = parseLaunch(paramsOf(query));

    expect(parsed.seed).toBe('share-seed-01');
    expect(parsed.settings).toEqual(settings);
    expect(parsed.choices).toBe('12');
  });

  it('omits choices when a life is still in progress', () => {
    expect(shareQuery(settings)).not.toContain('c=');
  });
});
