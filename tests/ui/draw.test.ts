import { describe, expect, it } from 'vitest';
import { createGame, finish, summarize } from '../../miniprogram/engine/game';
import type { LifeSummary, Settings } from '../../miniprogram/engine/types';
import { drawGlobe, drawLifeGrid, drawPoster, drawScene } from '../../miniprogram/utils/draw';

class MockContext {
  fillStyle = '';
  strokeStyle = '';
  lineWidth = 1;
  font = '';
  calls: string[] = [];

  createLinearGradient() {
    return { addColorStop: () => {} };
  }
  createRadialGradient() {
    return { addColorStop: () => {} };
  }
  clearRect() {}
  fillRect() {}
  strokeRect() {}
  beginPath() {}
  moveTo() {}
  lineTo() {}
  arc() {}
  arcTo() {}
  closePath() {}
  stroke() {}
  fill() {}
  save() {}
  restore() {}
  translate() {}
  scale() {}
  fillText(text: string) {
    this.calls.push(text);
  }
  measureText(text: string) {
    return { width: text.length * 9 };
  }
}

const settings: Settings = { era: 'today', weighting: 'births', minutes: 60 };

function summary(): LifeSummary {
  return summarize(finish(createGame('poster-seed', settings)));
}

describe('canvas drawing', () => {
  it('draws the globe without throwing', () => {
    const ctx = new MockContext();
    drawGlobe(ctx as unknown as CanvasRenderingContext2D, 320, 180, [
      { lat: 35, lon: 105 },
      { lat: -10, lon: 20 },
    ], 1.2);
    expect(ctx.calls.length).toBe(0);
  });

  it('draws a scene with family members', () => {
    const ctx = new MockContext();
    drawScene(ctx as unknown as CanvasRenderingContext2D, 340, 340, {
      age: 30,
      urban: true,
      weather: 'rain',
      quintile: 3,
      family: [
        { role: 'partner', born: -2 },
        { role: 'child', born: 3 },
        { role: 'pet', born: 1 },
      ],
    });
  });

  it('draws the life grid', () => {
    const ctx = new MockContext();
    drawLifeGrid(ctx as unknown as CanvasRenderingContext2D, 340, 600, 72.5, [
      { age: 0, kind: 'milestone' },
      { age: 30, kind: 'event' },
    ]);
  });

  it('draws a poster with the key facts', () => {
    const ctx = new MockContext();
    const s = summary();
    drawPoster(ctx as unknown as CanvasRenderingContext2D, 750, 1334, {
      summary: s,
      dataVersion: 'test',
    });
    const text = ctx.calls.join('\n');
    expect(text).toContain(s.country.nameZh);
    expect(text).toContain(String(Math.round(s.lifespan)));
    expect(text).toContain('一段虚构的人生');
  });
});
