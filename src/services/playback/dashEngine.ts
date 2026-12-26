import { MediaPlayer, type MediaPlayerClass } from 'dashjs';
import type { EngineEvents, EngineOptions, StreamEngine } from './engines';

export function createDashEngine(video: HTMLVideoElement, events: EngineEvents, options: EngineOptions): StreamEngine {
  let player: MediaPlayerClass | null = null;
  const start = (url: string, startAt: number) => {
    player?.destroy();
    const p = (player = MediaPlayer().create());
    p.updateSettings({
      streaming: {
        buffer: { bufferTimeAtTopQuality: 30, bufferTimeAtTopQualityLongForm: 45, bufferToKeep: 30 },
        abr: { limitBitrateByPortal: true, autoSwitchBitrate: { video: !options.dataSaver }, initialBitrate: { video: options.dataSaver ? 0 : 900 } },
      },
    });
    const ev = MediaPlayer.events;
    const levels = () => p.getRepresentationsByType('video').map((r, id) => ({ id, height: r.height, bitrate: r.bandwidth }));
    p.on(ev.STREAM_INITIALIZED, () => events.onLevels(levels()));
    p.on(ev.QUALITY_CHANGE_RENDERED, (e: { mediaType?: string; newRepresentation?: { index?: number } }) => { if (e.mediaType === 'video') events.onActiveLevel(e.newRepresentation?.index ?? 0); });
    p.on(ev.ERROR, (e: { error?: unknown }) => {
      const code = typeof e.error === 'object' && e.error ? (e.error as { code?: number }).code : undefined;
      // 23 and below are capability or parsing failures; 25+ are failed downloads.
      events.onFatal(code !== undefined && code >= 25 ? 'network' : 'media');
    });
    p.initialize(video, url, false, startAt > 0 ? startAt : undefined);
  };
  return {
    load: start,
    setQuality(id) {
      player?.updateSettings({ streaming: { abr: { autoSwitchBitrate: { video: id === null } } } });
      if (id !== null) player?.setRepresentationForTypeByIndex('video', id);
    },
    destroy() { player?.destroy(); player = null; },
  };
}
