import type { Video } from '@/models';
import { config } from '@/app/config';
import { duration } from '@/styles/motion';

export type PreviewState = 'IDLE' | 'HOVER_PENDING' | 'EXPANDING' | 'PREVIEW_READY' | 'PLAYING' | 'COLLAPSING';
export type PreviewTrigger = 'pointer' | 'keyboard';
export type CloseReason = 'leave' | 'escape' | 'scroll' | 'navigate' | 'replaced' | 'hidden';
export interface PreviewSession { key: number; video: Video; source: HTMLElement; trigger: PreviewTrigger }
export interface PreviewSnapshot { state: PreviewState; session: PreviewSession | null; /** Autoplay was refused or is switched off, so the poster stays. */ playbackBlocked: boolean }
export interface HeroPlayback { suspend(): void; resume(): void }

/** Every legal move. Anything else is a bug and is ignored (and reported in development). */
const TRANSITIONS: Record<PreviewState, PreviewState[]> = {
  IDLE: ['HOVER_PENDING', 'EXPANDING'],
  HOVER_PENDING: ['IDLE', 'EXPANDING'],
  EXPANDING: ['PREVIEW_READY', 'COLLAPSING', 'IDLE'],
  PREVIEW_READY: ['PLAYING', 'COLLAPSING', 'IDLE'],
  PLAYING: ['PREVIEW_READY', 'COLLAPSING', 'IDLE'],
  COLLAPSING: ['IDLE', 'HOVER_PENDING'],
};

interface Options { openDelayMs?: number; closeDelayMs?: number; expandMs?: number; collapseMs?: number }

/**
 * Owns the one expanded preview and arbitrates video playback between it and the hero.
 * Framework-free: components subscribe to snapshots and report pointer, focus and media events.
 */
export class PreviewPlaybackManager {
  private snapshot: PreviewSnapshot = { state: 'IDLE', session: null, playbackBlocked: false };
  private listeners = new Set<() => void>();
  private pending: { video: Video; source: HTMLElement; trigger: PreviewTrigger } | null = null;
  private quietFocus: HTMLElement | null = null;
  private openTimer: ReturnType<typeof setTimeout> | undefined;
  private closeTimer: ReturnType<typeof setTimeout> | undefined;
  private phaseTimer: ReturnType<typeof setTimeout> | undefined;
  private media: HTMLVideoElement | null = null;
  private hero: HeroPlayback | null = null;
  private heroSuspended = false;
  private holds = new Set<string>();
  private nextKey = 1;
  /** Where the most recent preview got to. */
  private last: { id: string; seconds: number } | null = null;
  private readonly o: Required<Options>;
  /** Expansion is allowed at all (feature flag, hover-capable device). */
  enabled = true;
  /** Video may start on its own (preference, data saver, reduced motion). */
  autoplay = true;

  constructor(o: Options = {}) {
    this.o = { openDelayMs: config.preview.openDelayMs, closeDelayMs: config.preview.closeDelayMs, expandMs: duration.cardExpand, collapseMs: duration.cardCollapse, ...o };
  }

  getSnapshot = () => this.snapshot;
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };

  /** Attach document-level listeners. Returns the cleanup. */
  connect(doc: Document = document) {
    const onVisibility = () => { if (doc.hidden) this.closeNow('hidden'); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && this.isOpen) { e.stopPropagation(); this.close('escape'); } };
    // Cards sliding under a resting pointer are not a request. The wait starts once the page is still.
    const onScroll = () => {
      if (!this.pending || this.pending.trigger !== 'pointer') return;
      clearTimeout(this.openTimer);
      this.openTimer = setTimeout(() => this.commitPending(), this.o.openDelayMs);
    };
    doc.addEventListener('visibilitychange', onVisibility);
    doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
    doc.addEventListener('keydown', onKey, true);
    return () => {
      doc.removeEventListener('visibilitychange', onVisibility);
      doc.removeEventListener('scroll', onScroll, true);
      doc.removeEventListener('keydown', onKey, true);
      this.closeNow('navigate');
    };
  }

  get isOpen() { return ['EXPANDING', 'PREVIEW_READY', 'PLAYING'].includes(this.snapshot.state); }
  isSource(el: HTMLElement) { return this.isOpen && this.snapshot.session?.source === el; }

  // --- Source card ---------------------------------------------------------
  enterSource(video: Video, source: HTMLElement, trigger: PreviewTrigger = 'pointer') {
    if (trigger === 'keyboard' && this.quietFocus === source) { this.quietFocus = null; return; }
    if (!this.enabled) return;
    if (this.isSource(source)) return this.cancelClose();
    this.cancelPending();
    this.pending = { video, source, trigger };
    this.openTimer = setTimeout(() => this.commitPending(), this.o.openDelayMs);
    if (this.snapshot.state === 'IDLE') this.set({ state: 'HOVER_PENDING' });
  }
  leaveSource(source: HTMLElement) {
    if (this.pending?.source === source) {
      this.cancelPending();
      if (this.snapshot.state === 'HOVER_PENDING') this.set({ state: 'IDLE' });
    }
    if (this.isSource(source)) this.scheduleClose();
  }
  /** Skips the hover delay, for an explicit request. */
  openNow(video: Video, source: HTMLElement, trigger: PreviewTrigger) {
    if (!this.enabled) return;
    this.cancelPending();
    if (this.isSource(source)) return;
    this.open(video, source, trigger);
  }

  /** Returns focus to a card without that focus opening its preview again. */
  focusQuietly(el: HTMLElement) {
    this.quietFocus = el;
    el.focus({ preventScroll: true });
    this.quietFocus = null;
  }

  // --- Preview layer -------------------------------------------------------
  enterPreview() { this.cancelPending(); this.cancelClose(); }
  leavePreview() { if (this.isOpen && this.snapshot.session?.trigger === 'pointer') this.scheduleClose(); }

  /** The preview registers its <video>; the manager is the only thing that plays or releases it. */
  attachMedia(el: HTMLVideoElement | null) {
    if (this.media && this.media !== el) this.releaseMedia();
    this.media = el;
    if (!el) return;
    if (this.snapshot.state === 'EXPANDING') this.bufferMedia();
    else if (this.snapshot.state === 'PREVIEW_READY') this.startMedia();
  }
  mediaEnded() { if (this.snapshot.state === 'PLAYING') this.set({ state: 'PREVIEW_READY', playbackBlocked: true }); }
  mediaFailed() {
    if (this.snapshot.state === 'PLAYING') this.set({ state: 'PREVIEW_READY', playbackBlocked: true });
    else if (this.isOpen) this.set({ playbackBlocked: true });
  }

  close(reason: CloseReason = 'leave') {
    this.cancelPending();
    this.cancelClose();
    if (this.snapshot.state === 'HOVER_PENDING') return this.set({ state: 'IDLE' });
    if (!this.isOpen) return;
    const session = this.snapshot.session;
    clearTimeout(this.phaseTimer);
    this.releaseMedia();
    this.set({ state: 'COLLAPSING' });
    if (reason === 'escape' && session?.trigger === 'keyboard') this.focusQuietly(session.source);
    this.phaseTimer = setTimeout(() => this.finishClose(), this.o.collapseMs);
  }
  /** Removes the preview without animating, for navigation and hidden tabs. */
  closeNow(_reason: CloseReason = 'navigate') {
    this.cancelPending();
    this.cancelClose();
    clearTimeout(this.phaseTimer);
    this.releaseMedia();
    if (this.snapshot.state !== 'IDLE') this.set({ state: 'IDLE', session: null, playbackBlocked: false });
    this.updateHero();
  }

  // --- Carrying on from a preview --------------------------------------------
  /** Seconds into the clip that `id` was last previewed to, including one running now. */
  positionOf(id: string): number {
    if (this.media && this.snapshot.session?.video.id === id && this.media.currentTime > 0) return this.media.currentTime;
    return this.last?.id === id ? this.last.seconds : 0;
  }
  remember(id: string, seconds: number) { if (seconds > 0) this.last = { id, seconds }; }

  // --- Hero arbitration ----------------------------------------------------
  registerHero(hero: HeroPlayback) {
    this.hero = hero;
    this.heroSuspended = false;
    this.updateHero();
    return () => { if (this.hero === hero) this.hero = null; };
  }
  /** Something else needs the stage (details modal, player). Returns the release. */
  hold(owner: string) {
    this.holds.add(owner);
    this.closeNow('navigate');
    return () => { this.holds.delete(owner); this.updateHero(); };
  }

  // --- Internals -----------------------------------------------------------
  private commitPending() {
    const p = this.pending;
    this.pending = null;
    if (p?.source.isConnected) this.open(p.video, p.source, p.trigger);
    else if (this.snapshot.state === 'HOVER_PENDING') this.set({ state: 'IDLE' });
  }
  private open(video: Video, source: HTMLElement, trigger: PreviewTrigger) {
    // Replacing a preview drops the old one at once: two can never coexist.
    if (this.snapshot.session) this.closeNow('replaced');
    this.set({ state: 'EXPANDING', session: { key: this.nextKey++, video, source, trigger }, playbackBlocked: !this.autoplay || !video.previewUrl });
    this.updateHero();
    this.phaseTimer = setTimeout(() => {
      this.set({ state: 'PREVIEW_READY' });
      this.startMedia();
    }, this.o.expandMs);
  }
  /** Intent is confirmed once expansion begins, so the download can use that time. Playback still waits for the end. */
  private bufferMedia() {
    const el = this.media, src = this.snapshot.session?.video.previewUrl;
    if (!el || !src || this.snapshot.playbackBlocked || el.getAttribute('src')) return;
    el.preload = 'auto';
    el.src = src;
  }
  private startMedia() {
    const el = this.media, key = this.snapshot.session?.key;
    const src = this.snapshot.session?.video.previewUrl;
    if (!el || !src || this.snapshot.playbackBlocked) return;
    this.bufferMedia();
    const current = () => this.media === el && this.snapshot.session?.key === key;
    Promise.resolve(el.play()).then(
      () => { if (current() && this.snapshot.state === 'PREVIEW_READY') this.set({ state: 'PLAYING' }); },
      () => { if (current()) this.set({ playbackBlocked: true }); },
    );
  }
  private releaseMedia() {
    const el = this.media;
    this.media = null;
    if (!el) return;
    const id = this.snapshot.session?.video.id;
    if (id) this.remember(id, el.currentTime);
    el.pause();
    // Dropping src and calling load() frees the decoder and aborts the download.
    el.removeAttribute('src');
    el.load();
  }
  private finishClose() {
    this.set({ state: this.pending ? 'HOVER_PENDING' : 'IDLE', session: null, playbackBlocked: false });
    this.updateHero();
  }
  private scheduleClose() {
    this.cancelClose();
    this.closeTimer = setTimeout(() => {
      // Keep a pending neighbour alive: its own delay is already running.
      const pending = this.pending, timer = this.openTimer;
      this.pending = null; this.openTimer = undefined;
      this.close('leave');
      this.pending = pending; this.openTimer = timer;
    }, this.o.closeDelayMs);
  }
  private cancelClose() { clearTimeout(this.closeTimer); this.closeTimer = undefined; }
  private cancelPending() { clearTimeout(this.openTimer); this.openTimer = undefined; this.pending = null; }
  private updateHero() {
    const suspend = this.holds.size > 0 || this.snapshot.session !== null;
    if (!this.hero || suspend === this.heroSuspended) return;
    this.heroSuspended = suspend;
    if (suspend) this.hero.suspend(); else this.hero.resume();
  }
  private set(patch: Partial<PreviewSnapshot>) {
    const from = this.snapshot.state;
    if (patch.state && patch.state !== from && !TRANSITIONS[from].includes(patch.state)) {
      if (import.meta.env.DEV) console.warn(`[preview] illegal transition ${from} → ${patch.state}`);
      return;
    }
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((l) => l());
  }
}

export const previewManager = new PreviewPlaybackManager();
