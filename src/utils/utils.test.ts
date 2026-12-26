import { describe, expect, it } from 'vitest';
import { duration, ease, motionCssVariables } from '@/styles/motion';
import { bezier, formatDuration, formatTimecode, spokenTime } from '.';

describe('utils', () => {
  it('formats time', () => {
    expect([formatDuration(20), formatDuration(2520), formatDuration(3600), formatDuration(3900)]).toEqual(['1m', '42m', '1h', '1h 5m']);
    expect([formatTimecode(65), formatTimecode(3725), formatTimecode(NaN)]).toEqual(['1:05', '1:02:05', '0:00']);
    expect(spokenTime(61)).toBe('1 minute 1 second');
  });
  it('eases from 0 to 1 without overshoot', () => {
    const f = bezier(ease.standard), v = Array.from({ length: 21 }, (_, i) => f(i / 20));
    expect(v[0]).toBe(0); expect(v[20]).toBe(1);
    expect(v.every((x, i) => i === 0 || x >= v[i - 1]!)).toBe(true);
  });
  it('publishes every motion token to CSS', () => {
    const css = motionCssVariables();
    expect(css['--dur-hero-crossfade']).toBe('700ms');
    expect(Object.keys(css)).toHaveLength(Object.keys(duration).length + Object.keys(ease).length);
  });
});
