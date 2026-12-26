import { useState, type Ref } from 'react';
import type { Video } from '@/models';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { cx } from '@/utils';
import s from './HeroBanner.module.css';

interface Props { video: Video; showing: boolean; muted: boolean; onEnded: () => void; onError: () => void; ref: Ref<HTMLVideoElement> }
/** Poster with the preview stacked above it. Only opacity changes, and the poster never unmounts, so nothing flickers. */
export function HeroVideo({ video, showing, muted, onEnded, onError, ref }: Props) {
  // The outgoing picture stays underneath while the new one fades over it, so changing title never cuts.
  const [layers, setLayers] = useState([video]);
  if (layers.at(-1)!.id !== video.id) setLayers([layers.at(-1)!, video]);
  return (
    <div className={s.media}>
      {layers.map((l) => (
        <div key={l.id} className={cx(s.poster, layers.length > 1 && l === video && s.arriving)}>
          <ProgressiveImage src={l.heroImageUrl ?? l.thumbnailUrl} sources={l.heroImageSources} sizes="100vw" focus={l.heroFocus} placeholder={l.placeholder} eager />
        </div>
      ))}
      <video ref={ref} className={cx(s.video, showing && s.showing)} style={{ objectPosition: video.heroFocus }} muted={muted} playsInline preload="none" disableRemotePlayback aria-hidden tabIndex={-1} onEnded={onEnded} onError={onError} />
    </div>
  );
}
