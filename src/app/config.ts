/** Build-time and product configuration. Tenant branding and feature flags arrive with the session. */
export const config = {
  apiMode: (import.meta.env.VITE_API_MODE ?? 'mock') as 'mock' | 'http',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  hero: {
    previewDelayMs: 1500,
  },
  preview: {
    openDelayMs: 400,
    closeDelayMs: 200,
    scale: 1.45,
    /** Narrow windows have small cards; below this the preview's controls no longer fit. */
    minWidth: 300,
  },
  search: { debounceMs: 300, minLength: 2, maxRecent: 6, maxResults: 48 },
  progress: {
    /** How often progress is saved during playback. */
    saveIntervalMs: 10_000,
    /** Movements smaller than this are not worth a write. */
    minDeltaSeconds: 2,
    /** Below this a title does not appear in Continue Watching. */
    minResumeSeconds: 10,
    /** Watched fraction that counts as complete. */
    completionRatio: 0.95,
    /** Or: this many seconds or fewer remain, for titles longer than ten minutes. */
    completionRemainingSeconds: 45,
  },
  player: {
    controlsHideMs: 3000,
    seekStepSeconds: 10,
    autoplayCountdownSeconds: 8,
    /** Playback authorisations are renewed this long before they expire. */
    renewLeadMs: 60_000,
    rates: [0.5, 0.75, 1, 1.25, 1.5, 2],
  },
  newBadgeDays: 7,
  expiringSoonDays: 14,
} as const;
