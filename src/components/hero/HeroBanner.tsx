import { useLayoutEffect, useRef, useState } from 'react';
import type { Video } from '@/models';
import { Skeleton } from '@/components/common/Skeleton';
import { TitleArt } from '@/components/catalog/TitleArt';
import { VideoMetadata } from '@/components/catalog/VideoMetadata';
import { usePreferences, useSession } from '@/features/session/useSession';
import { useInView } from '@/hooks/useInView';
import { useReducedMotion } from '@/hooks/useMedia';
import { useUi } from '@/store/ui';
import { cx } from '@/utils';
import { HeroActions, HeroPlaybackControls } from './HeroActions';
import { HeroVideo } from './HeroVideo';
import { useHeroPreview } from './useHeroPreview';
import s from './HeroBanner.module.css';

export function HeroBanner({ videos }: { videos: Video[] }) {
  const [index, setIndex] = useState(0);
  const video = videos[Math.min(index, videos.length - 1)]!;
  const [root, visible] = useInView<HTMLElement>({ threshold: 0.35 });
  const media = useRef<HTMLVideoElement>(null);
  const description = useRef<HTMLParagraphElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const prefs = usePreferences();
  const allowed = useSession().data?.features.heroAutoplay !== false;
  const reduced = useReducedMotion();
  const muted = useUi((u) => u.previewMuted);
  const setMuted = useUi((u) => u.setPreviewMuted);
  const preview = useHeroPreview(media, { src: video.heroPreviewUrl ?? video.previewUrl, visible, autoplay: allowed && prefs.autoplayPreviews && !prefs.dataSaver && !reduced });
  const immersed = preview.phase === 'playing';

  // While the preview runs the title slides down into the space the description leaves. Transform only: no reflow.
  useLayoutEffect(() => {
    const p = description.current;
    if (!p) return;
    const measure = () => title.current?.style.setProperty('--drop', `${p.offsetHeight + parseFloat(getComputedStyle(p).marginTop)}px`);
    const ro = new ResizeObserver(measure);
    ro.observe(p);
    return () => ro.disconnect();
    // Each title brings its own elements.
  }, [video.id]);

  return (
    <section ref={root} className={s.hero} aria-label="Featured" data-phase={preview.phase}>
      <HeroVideo ref={media} video={video} showing={immersed} muted={muted} onEnded={preview.onEnded} onError={preview.onError} />
      <div className={s.scrim} aria-hidden />
      <div className={cx(s.content, immersed && s.immersed)} key={video.id}>
        <div ref={title} className={s.lead}>
          <h1 className={s.heading}><TitleArt id={video.id} title={video.title} size="hero" /></h1>
          <VideoMetadata video={video} className={s.meta} />
        </div>
        <p ref={description} className={s.description}>{video.description}</p>
        <HeroActions video={video} />
      </div>
      <div className={s.side}>
        <HeroPlaybackControls phase={preview.phase} muted={muted} onToggle={preview.toggle} onMute={() => setMuted(!muted)} />
        <div className={s.dots} role="group" aria-label="Featured titles">
          {videos.map((v, i) => <button key={v.id} type="button" aria-label={v.title} aria-current={i === index} onClick={() => setIndex(i)}><span /></button>)}
        </div>
      </div>
    </section>
  );
}

export function HeroSkeleton() {
  return (
    <div className={s.hero} aria-hidden>
      <Skeleton className={s.skeletonMedia} /><div className={s.scrim} />
      <div className={s.content}>
        <Skeleton style={{ width: '62%', height: 'var(--fs-hero)' }} />
        <Skeleton className={s.skeletonLine} style={{ width: '28%', marginTop: 20 }} />
        <Skeleton className={s.skeletonLine} style={{ width: '88%', marginTop: 24 }} />
        <Skeleton className={s.skeletonLine} style={{ width: '71%', marginTop: 10 }} />
        <div className={s.actions}><Skeleton style={{ width: 122, height: 46 }} /><Skeleton style={{ width: 166, height: 46 }} /></div>
      </div>
    </div>
  );
}
