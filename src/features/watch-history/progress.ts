import type { ProgressUpdate, WatchProgress } from '@/models';
import type { WatchHistoryService } from '@/services/contracts';
import { config } from '@/app/config';
import { uid } from '@/utils';

export interface CompletionRules { completionRatio: number; completionRemainingSeconds: number }
export function isComplete(position: number, duration: number, rules: CompletionRules = config.progress): boolean {
  if (!(duration > 0)) return false;
  return position / duration >= rules.completionRatio || (duration > 600 && duration - position <= rules.completionRemainingSeconds);
}
/** Where playback should start. Finished titles start over. */
export function resumePosition(p: Pick<WatchProgress, 'positionSeconds' | 'completed'> | undefined): number {
  return p && !p.completed && p.positionSeconds >= config.progress.minResumeSeconds ? p.positionSeconds : 0;
}

const OUTBOX = 'kinora.progress.outbox';
/** Latest unsent update per video. Superseded updates are dropped, which idempotent saves allow. */
export const outbox = {
  read(): Record<string, ProgressUpdate> { try { return JSON.parse(localStorage.getItem(OUTBOX) ?? '{}') as Record<string, ProgressUpdate>; } catch { return {}; } },
  write(v: Record<string, ProgressUpdate>) { try { localStorage.setItem(OUTBOX, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  put(u: ProgressUpdate) { this.write({ ...this.read(), [u.videoId]: u }); },
  settle(u: ProgressUpdate) {
    const all = this.read();
    if (all[u.videoId]?.updateId === u.updateId) { delete all[u.videoId]; this.write(all); }
  },
};
/** Retries updates that failed earlier. Call on startup and when the network returns. */
export async function flushOutbox(service: WatchHistoryService) {
  await Promise.all(Object.values(outbox.read()).map((u) => service.saveProgress(u).then(() => outbox.settle(u), () => undefined)));
}

interface TrackerOptions { videoId: string; service: WatchHistoryService; onSaved?: (p: WatchProgress) => void; intervalMs?: number; minDeltaSeconds?: number; now?: () => number }

/** Decides when playback position is worth saving, and makes each save safe to repeat. */
export class ProgressTracker {
  private readonly sessionId = uid();
  private sequence = 0;
  private lastSavedAt: number;
  private lastPosition = -Infinity;
  private lastCompleted = false;
  private readonly o: Required<Omit<TrackerOptions, 'onSaved'>> & Pick<TrackerOptions, 'onSaved'>;

  constructor(o: TrackerOptions) {
    this.o = { intervalMs: config.progress.saveIntervalMs, minDeltaSeconds: config.progress.minDeltaSeconds, now: Date.now, ...o };
    this.lastSavedAt = this.o.now();
  }
  /** Called on every timeupdate; saves at most once per interval. */
  tick(position: number, duration: number) {
    if (this.o.now() - this.lastSavedAt >= this.o.intervalMs) void this.save('interval', position, duration);
  }
  async save(reason: ProgressUpdate['reason'], position: number, duration: number): Promise<void> {
    const u = this.next(reason, position, duration);
    if (!u) return;
    try {
      const saved = await this.o.service.saveProgress(u);
      outbox.settle(u);
      this.o.onSaved?.(saved);
    } catch { outbox.put(u); }
  }
  /** Synchronous save for pagehide and visibilitychange. */
  saveOnExit(reason: 'hidden' | 'exit', position: number, duration: number) {
    const u = this.next(reason, position, duration);
    if (!u) return;
    if (this.o.service.saveProgressOnExit(u)) {
      this.o.onSaved?.({ videoId: u.videoId, positionSeconds: u.positionSeconds, durationSeconds: u.durationSeconds, completed: u.completed, updatedAt: u.clientUpdatedAt });
    } else outbox.put(u);
  }
  private next(reason: ProgressUpdate['reason'], position: number, duration: number): ProgressUpdate | null {
    if (!(duration > 0) || !Number.isFinite(position)) return null;
    const completed = reason === 'ended' || isComplete(position, duration);
    if (Math.abs(position - this.lastPosition) < this.o.minDeltaSeconds && completed === this.lastCompleted) return null;
    this.lastSavedAt = this.o.now();
    this.lastPosition = position;
    this.lastCompleted = completed;
    return {
      updateId: uid(), sessionId: this.sessionId, sequence: ++this.sequence, videoId: this.o.videoId, completed, reason,
      positionSeconds: Math.round(position * 10) / 10, durationSeconds: Math.round(duration * 10) / 10, clientUpdatedAt: new Date(this.o.now()).toISOString(),
    };
  }
}
