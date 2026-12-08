import { describe, expect, it } from 'vitest';
import {
  MAX_POINTS,
  addPoint,
  decayTrail,
  hexToRgb,
  shouldEnableTrail,
  type TrailPoint,
} from '../../src/lib/aurora-trail';

describe('aurora trail', () => {
  it('runs only with a fine hover pointer and motion allowed', () => {
    expect(shouldEnableTrail({ finePointer: true, reducedMotion: false })).toBe(true);
    expect(shouldEnableTrail({ finePointer: false, reducedMotion: false })).toBe(false);
    expect(shouldEnableTrail({ finePointer: true, reducedMotion: true })).toBe(false);
    expect(shouldEnableTrail({ finePointer: false, reducedMotion: true })).toBe(false);
  });

  it('adds points at full life and keeps at most MAX_POINTS', () => {
    let trail: TrailPoint[] = [];
    for (let i = 0; i < MAX_POINTS + 10; i += 1) trail = addPoint(trail, i, i * 2);
    expect(trail).toHaveLength(MAX_POINTS);
    expect(trail.at(-1)).toEqual({ x: MAX_POINTS + 9, y: (MAX_POINTS + 9) * 2, life: 1 });
    expect(trail[0].x).toBe(10);
  });

  it('fades points and drops the faded ones', () => {
    const faded = decayTrail([
      { x: 0, y: 0, life: 1 },
      { x: 1, y: 1, life: 0.02 },
    ]);
    expect(faded).toHaveLength(1);
    expect(faded[0].life).toBeLessThan(1);
    expect(faded[0].life).toBeGreaterThan(0.9);
    let trail = [{ x: 0, y: 0, life: 1 }];
    for (let i = 0; i < 400 && trail.length > 0; i += 1) trail = decayTrail(trail);
    expect(trail).toEqual([]);
  });

  it('reads theme colours as rgb triplets and rejects anything else', () => {
    expect(hexToRgb('#2f2cfc')).toBe('47,44,252');
    expect(hexToRgb(' #37FED0 ')).toBe('55,254,208');
    expect(hexToRgb('')).toBeNull();
    expect(hexToRgb('red')).toBeNull();
  });
});
