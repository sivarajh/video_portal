import Hls from 'hls.js';
import type { EngineEvents, EngineOptions, StreamEngine } from './engines';

export async function createHlsEngine(video: HTMLVideoElement, events: EngineEvents, options: EngineOptions): Promise<StreamEngine | null> {
  if (!Hls.isSupported()) return null;
  let hls: Hls | null = null;
  let quality: number | null = null;

  const start = (url: string, startAt: number) => {
    hls?.destroy();
    // maxBufferLength bounds how far ahead we download; back buffer is released behind the playhead.
    const h = (hls = new Hls({ startPosition: startAt > 0 ? startAt : -1, maxBufferLength: 30, maxMaxBufferLength: 60, backBufferLength: 30, capLevelToPlayerSize: true, enableWorker: true }));
    let mediaRecoveries = 0;
    h.on(Hls.Events.MANIFEST_PARSED, () => {
      events.onLevels(h.levels.map((l, id) => ({ id, height: l.height, bitrate: l.bitrate })));
      if (options.dataSaver) h.autoLevelCapping = 0;
      if (quality !== null) h.currentLevel = quality;
    });
    h.on(Hls.Events.LEVEL_SWITCHED, (_e, d) => events.onActiveLevel(d.level));
    h.on(Hls.Events.ERROR, (_e, d) => {
      if (!d.fatal) return;
      if (d.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRecoveries++ < 2) return h.recoverMediaError();
      events.onFatal(d.type === Hls.ErrorTypes.NETWORK_ERROR ? 'network' : 'media');
    });
    h.attachMedia(video);
    h.loadSource(url);
  };
  return {
    load: start,
    setQuality(id) { quality = id; if (hls) hls.nextLevel = id ?? -1; },
    destroy() { hls?.destroy(); hls = null; },
  };
}
