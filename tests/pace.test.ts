import { describe, expect, it } from 'vitest';
import { pace, STEPS } from '@/lib/three/pace.js';

/** Прогоняет секунды сцены, где время кадра зависит от ступени качества. */
function play(cost: (level: number) => number, frames = 1500, from = 0) {
  const gear = pace(from);
  for (let i = 0; i < frames; i++) gear.tick(cost(gear.level));
  return gear.level;
}

describe('ступени качества', () => {
  it('не трогает качество, если кадры и так успевают', () => {
    expect(play(() => 1 / 60)).toBe(0);
    expect(play(() => 1 / 144)).toBe(0);
  });

  it('опускается ровно до той ступени, где выходит 60 кадров', () => {
    expect(play((level) => [0.03, 0.022, 0.0167][level] ?? 0.0167)).toBe(2);
  });

  it('доходит до последней ступени и остаётся на ней', () => {
    expect(play((level) => 0.09 * 0.8 ** level)).toBe(STEPS.length - 1);
  });

  it('возвращает качество, если снижение ничего не даёт', () => {
    expect(play(() => 1 / 30)).toBe(0);
    expect(play(() => 1 / 30, 1500, 1)).toBe(1);
  });

  it('не считает разовую паузу медленным кадром', () => {
    const gear = pace();
    for (let i = 0; i < 600; i++) gear.tick(i % 40 === 0 ? 0.5 : 1 / 60);
    expect(gear.level).toBe(0);
  });
});
