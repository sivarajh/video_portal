import type { PlaybackGrant } from '@/models';
import { config } from '@/app/config';
import { isRetryable, ServiceError, type PlaybackAuthorizationService } from '@/services/contracts';
import { createEngine, type EngineErrorKind, type EngineOptions, type QualityLevel, type StreamEngine } from '@/services/playback/engines';
import { clamp } from '@/utils';

export type PlayerStatus = 'loading' | 'ready' | 'ended' | 'error';
export interface PlayerError { title: string; message: string; retryable: boolean }
export interface PlayerState {
  status: PlayerStatus; playing: boolean; buffering: boolean; duration: number; volume: number; muted: boolean; rate: number;
  levels: QualityLevel[]; quality: number | null; activeLevel: number | null; grant: PlaybackGrant | null; error: PlayerError | null;
  /** The browser refused sound, so playback began muted. */
  forcedMute: boolean;
}
export interface PlayerTime { current: number; buffered: number }
type EngineFactory = typeof createEngine;
interface Options { videoId: string; authorization: PlaybackAuthorizationService; startAt?: number; volume?: number; rate?: number; engine?: EngineOptions; createEngine?: EngineFactory; onDenied?: (code: string) => void }

const initial: PlayerState = {
  status: 'loading', playing: false, buffering: true, duration: 0, volume: 1, muted: false, rate: 1, levels: [], quality: null, activeLevel: null, grant: null, error: null, forcedMute: false,
};
const MAX_AUTO_RETRIES = 2;

/**
 * Playback without UI. Owns the media element, the streaming engine, authorisation and recovery.
 * State and time are separate stores, so four time updates a second do not re-render the controls.
 */
export class PlayerController {
  private state: PlayerState;
  private time: PlayerTime = { current: 0, buffered: 0 };
  private stateListeners = new Set<() => void>();
  private timeListeners = new Set<() => void>();
  private video: HTMLVideoElement | null = null;
  private engine: StreamEngine | null = null;
  private engineFormat: string | null = null;
  private renewTimer: ReturnType<typeof setTimeout> | undefined;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private retries = 0;
  private run = 0;
  private wantsPlay = true;
  private abort: AbortController | null = null;
  private detach: () => void = () => {};
  private readonly o: Options;

  constructor(o: Options) {
    this.o = o;
    this.state = { ...initial, volume: o.volume ?? 1, rate: o.rate ?? 1 };
    this.time = { current: o.startAt ?? 0, buffered: 0 };
  }

  getState = () => this.state;
  getTime = () => this.time;
  subscribe = (fn: () => void) => { this.stateListeners.add(fn); return () => { this.stateListeners.delete(fn); }; };
  subscribeTime = (fn: () => void) => { this.timeListeners.add(fn); return () => { this.timeListeners.delete(fn); }; };

  attach(video: HTMLVideoElement) {
    this.video = video;
    video.volume = this.state.volume;
    const on = (type: string, fn: () => void) => { video.addEventListener(type, fn); return () => video.removeEventListener(type, fn); };
    const offs = [
      on('timeupdate', this.onTime), on('progress', this.onTime), on('seeking', this.onTime), on('seeked', this.onTime),
      on('durationchange', () => { if (Number.isFinite(video.duration)) this.set({ duration: video.duration }); }),
      on('play', () => this.set({ playing: true, status: 'ready' })),
      on('playing', () => { this.retries = 0; this.set({ playing: true, buffering: false, status: 'ready' }); }),
      on('pause', () => this.set({ playing: false })),
      on('waiting', () => this.set({ buffering: true })),
      on('canplay', () => this.set({ buffering: false, ...(this.state.status === 'loading' ? { status: 'ready' as const } : {}) })),
      on('ended', () => this.set({ status: 'ended', playing: false, buffering: false })),
      on('volumechange', () => this.set({ volume: video.volume, muted: video.muted, ...(video.muted ? {} : { forcedMute: false }) })),
      on('ratechange', () => this.set({ rate: video.playbackRate })),
    ];
    this.detach = () => offs.forEach((f) => f());
    void this.load(this.time.current);
  }
  destroy() {
    this.run++;
    this.abort?.abort();
    clearTimeout(this.renewTimer);
    clearTimeout(this.retryTimer);
    this.detach();
    this.engine?.destroy();
    this.engine = null;
    this.video = null;
  }

  // --- Commands ------------------------------------------------------------
  async play() {
    const v = this.video;
    if (!v) return;
    this.wantsPlay = true;
    try { await v.play(); }
    catch (e) {
      if ((e as Error).name !== 'NotAllowedError' || v.muted) return;
      v.muted = true;
      await v.play().then(() => this.set({ forcedMute: true }), () => this.set({ playing: false, buffering: false }));
    }
  }
  pause() { this.wantsPlay = false; this.video?.pause(); }
  toggle() { if (this.video?.paused) void this.play(); else this.pause(); }
  seek(to: number) {
    const v = this.video;
    if (!v || !this.state.duration) return;
    v.currentTime = clamp(to, 0, this.state.duration - 0.1);
    if (this.state.status === 'ended') { this.set({ status: 'ready' }); void this.play(); }
    this.onTime();
  }
  seekBy(delta: number) { this.seek((this.video?.currentTime ?? 0) + delta); }
  setVolume(volume: number) { if (this.video) { this.video.volume = clamp(volume, 0, 1); this.video.muted = volume <= 0; } }
  toggleMute() { const v = this.video; if (v) { v.muted = !v.muted; if (!v.muted && v.volume === 0) v.volume = 0.5; } }
  setRate(rate: number) { if (this.video) { this.video.defaultPlaybackRate = rate; this.video.playbackRate = rate; } }
  setQuality(id: number | null) { this.engine?.setQuality(id); this.set({ quality: id }); }
  retry() { this.retries = 0; void this.load(this.time.current); }

  // --- Loading, renewal, recovery ------------------------------------------
  private async load(startAt: number, { renewal = false } = {}) {
    const run = ++this.run;
    this.abort?.abort();
    this.abort = new AbortController();
    if (!renewal) this.set({ status: 'loading', buffering: true, error: null });
    try {
      const grant = await this.o.authorization.authorize(this.o.videoId, { signal: this.abort.signal });
      if (run !== this.run || !this.video) return;
      if (!this.engine || this.engineFormat !== grant.format) {
        this.engine?.destroy();
        const engine = await (this.o.createEngine ?? createEngine)(grant.format, this.video, {
          onLevels: (levels) => this.set({ levels }),
          onActiveLevel: (activeLevel) => this.set({ activeLevel }),
          onFatal: (kind) => this.onFatal(kind),
        }, this.o.engine);
        if (run !== this.run || !this.video) return engine.destroy();
        this.engine = engine;
        this.engineFormat = grant.format;
      }
      // A renewal may resolve seconds later: resume from where playback is now, not where it was.
      const at = renewal ? this.video.currentTime : startAt;
      this.engine.load(grant.manifestUrl, at);
      this.video.defaultPlaybackRate = this.state.rate;
      this.video.playbackRate = this.state.rate;
      this.set({ grant });
      this.scheduleRenewal(grant);
      if (this.wantsPlay) await this.play();
    } catch (e) {
      if (run !== this.run || (e as Error).name === 'AbortError') return;
      if (renewal && isRetryable(e)) { this.renewTimer = setTimeout(() => void this.load(0, { renewal: true }), 5000); return; }
      this.fail(e);
    }
  }
  private scheduleRenewal(grant: PlaybackGrant) {
    clearTimeout(this.renewTimer);
    const left = Date.parse(grant.expiresAt) - Date.now();
    const wait = left - Math.min(config.player.renewLeadMs, left / 3);
    if (wait > 0) this.renewTimer = setTimeout(() => void this.load(0, { renewal: true }), Math.min(wait, 2 ** 31 - 1));
  }
  private onFatal(kind: EngineErrorKind) {
    // Network failures are often an expired URL or a short drop, so a fresh grant is worth trying first.
    if (kind === 'network' && this.retries < MAX_AUTO_RETRIES) {
      const wait = 1000 * 2 ** this.retries++;
      this.set({ buffering: true });
      clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(() => void this.load(this.time.current), wait);
      return;
    }
    this.fail(kind);
  }
  private fail(e: unknown) {
    this.video?.pause();
    if (e instanceof ServiceError && !isRetryable(e)) {
      this.o.onDenied?.(e.code);
      const title = e.code === 'forbidden' ? 'You do not have access to this title' : e.code === 'expired' ? 'This title has left the catalogue' : 'This title could not be found';
      return this.set({ status: 'error', buffering: false, error: { title, message: e.message, retryable: false } });
    }
    const message = e === 'unsupported' ? 'This browser cannot play the stream. Try a current version of Chrome, Edge, Firefox or Safari.' : 'Check your connection. Your place is saved.';
    this.set({ status: 'error', buffering: false, error: { title: 'Playback stopped', message, retryable: e !== 'unsupported' } });
  }

  private onTime = () => {
    const v = this.video;
    // While a new source loads the element reads 0; keep the last real position.
    if (!v || !v.readyState) return;
    let buffered = v.currentTime;
    for (let i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= v.currentTime + 0.5) buffered = Math.max(buffered, v.buffered.end(i));
    this.time = { current: v.currentTime, buffered };
    this.timeListeners.forEach((l) => l());
  };
  private set(patch: Partial<PlayerState>) {
    const next = { ...this.state, ...patch };
    if ((Object.keys(patch) as Array<keyof PlayerState>).every((k) => this.state[k] === next[k])) return;
    this.state = next;
    this.stateListeners.forEach((l) => l());
  }
}
