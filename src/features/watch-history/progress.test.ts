import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProgressUpdate } from '@/models';
import { createDb } from '@/mocks/db';
import type { WatchHistoryService } from '@/services/contracts';
import { flushOutbox, isComplete, outbox, ProgressTracker, resumePosition } from './progress';

const saved = (u: ProgressUpdate) => ({ videoId: u.videoId, positionSeconds: u.positionSeconds, durationSeconds: u.durationSeconds, completed: u.completed, updatedAt: u.clientUpdatedAt });
const service = () => ({ getHistory: vi.fn(), remove: vi.fn(), saveProgress: vi.fn((u: ProgressUpdate) => Promise.resolve(saved(u))), saveProgressOnExit: vi.fn(() => true) }) satisfies WatchHistoryService;

describe('completion and resume rules', () => {
  it('completes at 95%, or with 45 seconds left on long titles', () => {
    expect(isComplete(94, 100)).toBe(false); expect(isComplete(95, 100)).toBe(true);
    expect(isComplete(1000, 1050)).toBe(true); expect(isComplete(700, 800)).toBe(false); expect(isComplete(10, 0)).toBe(false);
  });
  it('uses the configured rules', () => expect(isComplete(80, 100, { completionRatio: 0.8, completionRemainingSeconds: 0 })).toBe(true));
  it('resumes unfinished titles and restarts finished ones', () => {
    expect(resumePosition({ positionSeconds: 300, completed: false })).toBe(300);
    expect(resumePosition({ positionSeconds: 300, completed: true })).toBe(0);
    expect(resumePosition({ positionSeconds: 4, completed: false })).toBe(0);
    expect(resumePosition(undefined)).toBe(0);
  });
});

describe('ProgressTracker', () => {
  let now = 0, api: ReturnType<typeof service>, t: ProgressTracker;
  beforeEach(() => { now = 1_000_000; api = service(); t = new ProgressTracker({ videoId: 'v', service: api, intervalMs: 10_000, now: () => now }); });

  it('saves once per interval during playback', () => {
    for (let s = 1; s <= 30; s++) { now += 1000; t.tick(s, 600); }
    expect(api.saveProgress).toHaveBeenCalledTimes(3);
    expect(api.saveProgress.mock.calls.map(([u]) => u.sequence)).toEqual([1, 2, 3]);
  });
  it('skips writes that would change nothing', async () => {
    await t.save('pause', 50, 600); await t.save('pause', 50.5, 600);
    expect(api.saveProgress).toHaveBeenCalledTimes(1);
  });
  it('marks the end as complete', async () => {
    await t.save('ended', 600, 600);
    expect(api.saveProgress.mock.calls[0]![0]).toMatchObject({ completed: true, reason: 'ended' });
  });
  it('uses the unload-safe path when leaving', () => {
    t.saveOnExit('hidden', 120, 600);
    expect(api.saveProgressOnExit).toHaveBeenCalledWith(expect.objectContaining({ positionSeconds: 120, reason: 'hidden' }));
    expect(api.saveProgress).not.toHaveBeenCalled();
  });
  it('queues failed saves, keeps only the newest, and retries it later', async () => {
    api.saveProgress.mockRejectedValue(new Error('offline'));
    await t.save('pause', 60, 600); await t.save('pause', 90, 600);
    expect(Object.values(outbox.read())).toEqual([expect.objectContaining({ positionSeconds: 90 })]);
    api.saveProgress.mockImplementation((u) => Promise.resolve(saved(u)));
    await flushOutbox(api);
    expect(outbox.read()).toEqual({});
  });
});

describe('idempotent persistence', () => {
  const update = (sequence: number, positionSeconds: number, at = '2026-01-01T00:00:00.000Z'): ProgressUpdate => ({ updateId: `${sequence}`, sessionId: 's', sequence, videoId: 'v', positionSeconds, durationSeconds: 600, completed: false, clientUpdatedAt: at, reason: 'interval' });
  it('ignores repeats and late arrivals, including from another device', () => {
    const db = createDb(() => undefined);
    db.applyProgress(update(2, 200));
    db.applyProgress(update(2, 200)); db.applyProgress(update(1, 100));
    expect(db.read().history.v?.positionSeconds).toBe(200);
    db.applyProgress(update(9, 50, '2025-12-31T00:00:00.000Z'));
    expect(db.read().history.v?.positionSeconds).toBe(200);
    db.applyProgress(update(1, 20, '2026-01-02T00:00:00.000Z'));
    expect(db.read().history.v?.positionSeconds).toBe(20);
  });
});
