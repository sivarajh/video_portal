import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlaybackGrant } from '@/models';
import { ServiceError } from '@/services/contracts';
import type { EngineEvents } from '@/services/playback/engines';
import { PlayerController } from './PlayerController';

const grant = (n = 1, ttl = 600_000): PlaybackGrant => ({ videoId: 'v', format: 'hls', manifestUrl: `/m${n}`, expiresAt: new Date(Date.now() + ttl).toISOString(), captions: [], thumbnails: [] });

function setup(authorize = vi.fn(() => Promise.resolve(grant())), startAt = 0) {
  const el = document.createElement('video');
  let time = 0, paused = true;
  Object.defineProperties(el, { currentTime: { get: () => time, set: (t: number) => { time = t; el.dispatchEvent(new Event('timeupdate')); } }, duration: { get: () => 600 }, readyState: { get: () => 4 }, paused: { get: () => paused }, buffered: { get: () => ({ length: 1, start: () => 0, end: () => time + 30 }) } });
  el.play = vi.fn(() => { paused = false; el.dispatchEvent(new Event('play')); el.dispatchEvent(new Event('playing')); return Promise.resolve(); });
  el.pause = vi.fn(() => { paused = true; el.dispatchEvent(new Event('pause')); });
  const engine = { load: vi.fn((_u: string, at: number) => { if (at) el.currentTime = at; el.dispatchEvent(new Event('durationchange')); }), setQuality: vi.fn(), destroy: vi.fn() };
  let events!: EngineEvents;
  const onDenied = vi.fn();
  const c = new PlayerController({ videoId: 'v', authorization: { authorize }, startAt, onDenied, createEngine: vi.fn((_f, _v, e) => { events = e; return Promise.resolve(engine); }) });
  return { c, el, engine, authorize, onDenied, events: () => events, start: async () => { c.attach(el); await vi.advanceTimersByTimeAsync(0); } };
}

describe('PlayerController', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => vi.useRealTimers());

  it('authorises, resumes at the saved position and plays', async () => {
    const p = setup(undefined, 240);
    await p.start();
    expect(p.engine.load).toHaveBeenCalledWith('/m1', 240);
    expect(p.c.getState()).toMatchObject({ status: 'ready', playing: true, duration: 600 });
    expect(p.c.getTime()).toEqual({ current: 240, buffered: 270 });
  });
  it('toggles, seeks within bounds and changes speed', async () => {
    const p = setup(); await p.start();
    p.c.toggle(); expect(p.c.getState().playing).toBe(false);
    p.c.toggle(); expect(p.c.getState().playing).toBe(true);
    p.c.seek(9999); expect(p.c.getTime().current).toBeCloseTo(599.9);
    p.c.seekBy(-10000); expect(p.c.getTime().current).toBe(0);
    p.c.setRate(1.5); expect(p.el.playbackRate).toBe(1.5);
  });
  it('does not re-render state subscribers on time updates', async () => {
    const p = setup(); await p.start();
    const state = vi.fn(), time = vi.fn();
    p.c.subscribe(state); p.c.subscribeTime(time);
    p.el.currentTime = 5; p.el.currentTime = 6;
    expect(time).toHaveBeenCalledTimes(2); expect(state).not.toHaveBeenCalled();
  });
  it('renews an expiring grant from the live position', async () => {
    let n = 0;
    const p = setup(vi.fn(() => Promise.resolve(grant(++n))));
    await p.start();
    p.el.currentTime = 77;
    await vi.advanceTimersByTimeAsync(540_000);
    expect(p.authorize).toHaveBeenCalledTimes(2);
    expect(p.engine.load).toHaveBeenLastCalledWith('/m2', 77);
  });
  it('retries network failures with a new grant, then offers a manual retry', async () => {
    const p = setup(); await p.start();
    p.el.currentTime = 50;
    // Loading again counts as recovered only when frames play, so keep it from "playing".
    p.el.play = vi.fn(() => Promise.resolve());
    p.events().onFatal('network'); await vi.advanceTimersByTimeAsync(1000);
    p.events().onFatal('network'); await vi.advanceTimersByTimeAsync(2000);
    expect(p.authorize).toHaveBeenCalledTimes(3);
    p.events().onFatal('network');
    expect(p.c.getState()).toMatchObject({ status: 'error', error: { retryable: true } });
    p.c.retry(); await vi.advanceTimersByTimeAsync(0);
    expect(p.engine.load).toHaveBeenLastCalledWith('/m1', 50);
  });
  it('reports a denied title without retrying', async () => {
    const p = setup(vi.fn(() => Promise.reject(new ServiceError('forbidden', 'No access'))));
    await p.start(); await vi.advanceTimersByTimeAsync(60_000);
    expect(p.authorize).toHaveBeenCalledOnce();
    expect(p.onDenied).toHaveBeenCalledWith('forbidden');
    expect(p.c.getState().error).toMatchObject({ retryable: false });
  });
  it('starts muted when the browser refuses sound', async () => {
    const p = setup();
    const play = p.el.play;
    p.el.play = vi.fn(() => (p.el.muted ? play.call(p.el) : Promise.reject(new DOMException('', 'NotAllowedError'))));
    await p.start();
    expect(p.c.getState()).toMatchObject({ playing: true, forcedMute: true });
  });
  it('releases everything on destroy', async () => {
    const p = setup(); await p.start();
    p.c.destroy();
    expect(p.engine.destroy).toHaveBeenCalled(); expect(vi.getTimerCount()).toBe(0);
  });
});
