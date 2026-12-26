import type { ProgressUpdate, UserPreferences, WatchHistory, WatchProgress } from '@/models';
import { seedHistory, seedWatchlist } from './data/paths';

interface Db { watchlist: string[]; history: WatchHistory; seen: Record<string, string>; preferences: UserPreferences; readNotifications: string[] }
const KEY = 'kinora.mock.db.v1';

export const defaultPreferences: UserPreferences = {
  autoplayPreviews: true, autoplayNext: true, dataSaver: false, captionsLanguage: null, playbackRate: 1, volume: 0.8, likedIds: [],
};

/** Stand-in for the server's database, kept in localStorage so state survives reloads. */
export function createDb(durationOf: (id: string) => number | undefined, now = () => Date.now()) {
  const seed = (): Db => ({
    watchlist: [...seedWatchlist],
    history: Object.fromEntries(Object.entries(seedHistory).flatMap(([id, f], i) => {
      const d = durationOf(id);
      return d ? [[id, { videoId: id, positionSeconds: Math.round(d * f), durationSeconds: d, completed: f >= 1, updatedAt: new Date(now() - (i + 1) * 7.3e6).toISOString() }]] : [];
    })),
    seen: {}, preferences: { ...defaultPreferences }, readNotifications: [],
  });
  const read = (): Db => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw) as Db;
    } catch { /* corrupted or blocked storage falls back to the seed */ }
    const db = seed();
    write(db);
    return db;
  };
  const write = (db: Db) => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* private mode: state lasts for the page only */ }
  };
  const mutate = <T,>(fn: (db: Db) => T): T => {
    const db = read();
    const r = fn(db);
    write(db);
    return r;
  };
  return {
    read, mutate,
    /** Idempotent, last-writer-wins on (clientUpdatedAt, sequence). */
    applyProgress: (u: ProgressUpdate): WatchProgress => mutate((db) => {
      const order = `${u.clientUpdatedAt}#${String(u.sequence).padStart(8, '0')}`;
      const current = db.history[u.videoId];
      if (current && (db.seen[u.videoId] ?? '') >= order) return current;
      db.seen[u.videoId] = order;
      return (db.history[u.videoId] = {
        videoId: u.videoId, positionSeconds: u.positionSeconds, durationSeconds: u.durationSeconds, completed: u.completed, updatedAt: u.clientUpdatedAt,
      });
    }),
  };
}
export type MockDb = ReturnType<typeof createDb>;
