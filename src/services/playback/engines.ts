import type { StreamFormat } from '@/models';

export interface QualityLevel { id: number; height: number; bitrate: number }
export type EngineErrorKind = 'network' | 'media' | 'unsupported';
export interface EngineEvents {
  onLevels(levels: QualityLevel[]): void;
  onActiveLevel(id: number): void;
  /** Reported only once the engine has run out of its own recovery options. */
  onFatal(kind: EngineErrorKind): void;
}
export interface StreamEngine {
  load(url: string, startAt: number): void;
  /** null means automatic. */
  setQuality(id: number | null): void;
  destroy(): void;
}
export interface EngineOptions { dataSaver?: boolean }

/** Each streaming library is its own chunk, fetched the first time its format is played. */
export async function createEngine(format: StreamFormat, video: HTMLVideoElement, events: EngineEvents, options: EngineOptions = {}): Promise<StreamEngine> {
  if (format === 'dash') return (await import('./dashEngine')).createDashEngine(video, events, options);
  if (format === 'hls') {
    const engine = await (await import('./hlsEngine')).createHlsEngine(video, events, options);
    if (engine) return engine;
    if (!video.canPlayType('application/vnd.apple.mpegurl')) { events.onFatal('unsupported'); }
  }
  return createNativeEngine(video, events);
}

/** Progressive files, and Safari's built-in HLS. The browser fetches by range, never the whole file up front. */
export function createNativeEngine(video: HTMLVideoElement, events: EngineEvents): StreamEngine {
  const onError = () => { if (video.getAttribute('src')) events.onFatal(video.error?.code === MediaError.MEDIA_ERR_NETWORK ? 'network' : 'media'); };
  video.addEventListener('error', onError);
  return {
    load(url, startAt) {
      video.src = url;
      if (startAt > 0) video.addEventListener('loadedmetadata', () => { video.currentTime = startAt; }, { once: true });
    },
    setQuality() { /* the browser decides */ },
    destroy() { video.removeEventListener('error', onError); video.removeAttribute('src'); video.load(); },
  };
}
