import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pageTarget, useRailPaging } from './useRailPaging';

describe('pageTarget', () => {
  it('advances by a page and stops at the ends', () => {
    expect(pageTarget(0, 5, 18, 1)).toBe(5);
    expect(pageTarget(10, 5, 18, 1)).toBe(13);
    expect(pageTarget(3, 5, 18, -1)).toBe(0);
    expect(pageTarget(0, 5, 3, 1)).toBe(0);
  });
});

describe('useRailPaging', () => {
  let el: HTMLElement;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    el = document.createElement('ul');
    const card = document.createElement('li');
    card.getBoundingClientRect = () => ({ width: 208 }) as DOMRect;
    el.append(card);
    Object.defineProperties(el, { clientWidth: { value: 1040 }, scrollWidth: { value: 18 * 208 - 8 } });
  });
  afterEach(() => vi.useRealTimers());
  const setup = () => { const ref = { current: el }; return renderHook(() => useRailPaging(ref, 18)); };
  const run = (ms: number) => act(() => { vi.advanceTimersByTime(ms); el.dispatchEvent(new Event('scroll')); vi.advanceTimersByTime(32); });

  it('moves one page with a tween and updates availability', () => {
    const { result } = setup();
    expect(result.current).toMatchObject({ canPrev: false, canNext: true, perPage: 5, pages: 4 });
    act(() => result.current.goNext());
    run(250);
    expect(el.scrollLeft).toBeGreaterThan(0); expect(el.scrollLeft).toBeLessThan(1040);
    run(400);
    expect(el.scrollLeft).toBeCloseTo(1040); expect(result.current).toMatchObject({ canPrev: true, page: 1 });
  });
  it('retargets one animation on rapid presses instead of stacking them', () => {
    const { result } = setup();
    act(() => { result.current.goNext(); result.current.goNext(); });
    run(700);
    expect(el.scrollLeft).toBeCloseTo(2080);
    act(() => { for (let i = 0; i < 9; i++) result.current.goNext(); });
    run(700);
    expect(el.scrollLeft).toBeCloseTo(18 * 208 - 8 - 1040); expect(result.current.canNext).toBe(false);
  });
  it('keeps its speed when pressed again mid-flight', () => {
    const { result } = setup();
    act(() => result.current.goNext());
    const steps: number[] = [];
    const step = () => { const x = el.scrollLeft; act(() => { vi.advanceTimersByTime(16); }); steps.push(el.scrollLeft - x); };
    for (let i = 0; i < 14; i++) step();
    act(() => result.current.goNext());
    step(); step();
    const [before, , after] = steps.slice(-3);
    expect(after! / before!).toBeGreaterThan(0.8);
    run(700);
    expect(el.scrollLeft).toBeCloseTo(2080);
  });
  it('gives way to touch at once', () => {
    const { result } = setup();
    act(() => result.current.goNext());
    run(200);
    el.dispatchEvent(new Event('touchstart'));
    const x = el.scrollLeft;
    run(600);
    expect(el.scrollLeft).toBe(x);
  });
});
