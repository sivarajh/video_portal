import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { testServices, video, wrapper } from '@/tests/fixtures';
import { useSearch } from './useSearch';

describe('useSearch', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => vi.useRealTimers());
  const setup = (search: (q: string, o?: { signal?: AbortSignal }) => Promise<ReturnType<typeof video>[]>) =>
    renderHook(({ q }) => useSearch(q), { wrapper: wrapper(testServices({ search: { search } })).Wrapper, initialProps: { q: '' } });
  const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it('sends one request, 300ms after typing stops', async () => {
    const search = vi.fn(() => Promise.resolve([video('a')]));
    const h = setup(search);
    for (const q of ['r', 'ri', 'ris', 'risk']) { h.rerender({ q }); await tick(100); }
    expect(search).not.toHaveBeenCalled();
    expect(h.result.current.isSearching).toBe(true);
    await tick(250);
    expect(search).toHaveBeenCalledExactlyOnceWith('risk', expect.anything());
    await tick(10);
    expect(h.result.current.data).toHaveLength(1);
  });
  it('aborts an outdated request', async () => {
    const signals: AbortSignal[] = [];
    const h = setup((_q, o) => { signals.push(o!.signal!); return new Promise(() => {}); });
    h.rerender({ q: 'risk' }); await tick(350);
    h.rerender({ q: 'cloud' }); await tick(350);
    expect(signals).toHaveLength(2);
    expect(signals[0]!.aborted).toBe(true); expect(signals[1]!.aborted).toBe(false);
  });
  it('does not search for a single character', async () => {
    const search = vi.fn(() => Promise.resolve([]));
    setup(search).rerender({ q: 'a' });
    await tick(1000);
    expect(search).not.toHaveBeenCalled();
  });
});
