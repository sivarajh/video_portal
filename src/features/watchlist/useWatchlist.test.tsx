import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ServiceError } from '@/services';
import { useUi } from '@/store/ui';
import { testServices, video, wrapper } from '@/tests/fixtures';
import { useInWatchlist, useToggleWatchlist } from './useWatchlist';

const setup = (services = testServices()) => {
  const { Wrapper } = wrapper(services);
  return renderHook(() => ({ rail: useInWatchlist('silicon'), modal: useInWatchlist('silicon'), other: useInWatchlist('edge'), toggle: useToggleWatchlist() }), { wrapper: Wrapper });
};
const v = video('silicon', { title: 'Silicon' });

describe('watchlist', () => {
  beforeEach(() => useUi.setState({ toasts: [] }));
  it('updates every surface before the server answers, then confirms', async () => {
    let finish = () => {};
    const services = testServices();
    const add = services.watchlist.add;
    services.watchlist.add = vi.fn((id) => new Promise<void>((r) => { finish = () => void add(id).then(r); }));
    const { result } = setup(services);
    await waitFor(() => expect(result.current.other).toBe(true));
    act(() => result.current.toggle.mutate({ video: v, add: true }));
    await waitFor(() => expect(result.current).toMatchObject({ rail: true, modal: true }));
    expect(useUi.getState().toasts).toHaveLength(0);
    act(() => finish());
    await waitFor(() => expect(useUi.getState().toasts[0]?.message).toBe('Added to My List'));
    expect(await services.watchlist.getWatchlist()).toContain('silicon');
  });
  it('rolls back and explains when the server refuses', async () => {
    const { result } = setup(testServices({ watchlist: { add: () => Promise.reject(new ServiceError('unavailable', 'down')) } }));
    await waitFor(() => expect(result.current.other).toBe(true));
    act(() => result.current.toggle.mutate({ video: v, add: true }));
    await waitFor(() => expect(useUi.getState().toasts[0]).toMatchObject({ tone: 'error' }));
    expect(result.current).toMatchObject({ rail: false, other: true });
  });
  it('removes and persists', async () => {
    const services = testServices();
    const { result } = setup(services);
    await waitFor(() => expect(result.current.other).toBe(true));
    act(() => result.current.toggle.mutate({ video: video('edge'), add: false }));
    await waitFor(() => expect(result.current.other).toBe(false));
    await waitFor(async () => expect(await testServices().watchlist.getWatchlist()).not.toContain('edge'));
  });
});
