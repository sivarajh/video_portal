import { useEffect, useState, type RefObject } from 'react';
import { cx } from '@/utils';
import s from './VideoPlayer.module.css';

/** Draws the active cue ourselves, so captions rise above the controls instead of hiding behind them. */
export function CaptionLayer({ video, language, ready, raised }: { video: RefObject<HTMLVideoElement | null>; language: string | null; ready: boolean; raised: boolean }) {
  const [lines, setLines] = useState<string[]>([]);
  useEffect(() => {
    const tracks = [...(video.current?.textTracks ?? [])];
    for (const t of tracks) t.mode = t.language === language ? 'hidden' : 'disabled';
    const track = tracks.find((t) => t.language === language);
    if (!track) { setLines([]); return; }
    const update = () => setLines([...(track.activeCues ?? [])].map((c) => (c as VTTCue).getCueAsHTML().textContent ?? ''));
    update();
    track.addEventListener('cuechange', update);
    return () => track.removeEventListener('cuechange', update);
  }, [video, language, ready]);
  return lines.length ? <div className={cx(s.captions, raised && s.captionsRaised)} data-captions>{lines.map((l) => <span key={l}>{l}</span>)}</div> : null;
}
