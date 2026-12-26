import type { Ref } from 'react';
import type { Video } from '@/models';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { cx } from '@/utils';
import s from './HeroBanner.module.css';

interface Props { video: Video; showing: boolean; muted: boolean; onEnded: () => void; onError: () => void; ref: Ref<HTMLVideoElement> }
/** Poster with the preview stacked above it. Only opacity changes, and the poster never unmounts, so nothing flickers. */
export function HeroVideo({ video, showing, muted, onEnded, onError, ref }: Props) {
  return (
    <div className={s.media}>
      <ProgressiveImage key={video.id} src={video.heroImageUrl ?? video.thumbnailUrl} sources={video.heroImageSources} sizes="100vw" focus={video.heroFocus} placeholder={video.placeholder} eager />
      <video ref={ref} className={cx(s.video, showing && s.showing)} style={{ objectPosition: video.heroFocus }} muted={muted} playsInline preload="none" disableRemotePlayback aria-hidden tabIndex={-1} onEnded={onEnded} onError={onError} />
    </div>
  );
}
