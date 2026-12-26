import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Video } from '@/models';
import { Button } from '@/components/common/Button';
import { IconButton } from '@/components/common/IconButton';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { Skeleton } from '@/components/common/Skeleton';
import { LikeButton, WatchlistButton } from '@/components/common/TitleActions';
import { ProgressBar } from '@/components/catalog/ProgressBar';
import { TitleArt } from '@/components/catalog/TitleArt';
import { previewManager } from '@/features/preview/PreviewPlaybackManager';
import { usePreferences } from '@/features/session/useSession';
import { useProgress } from '@/features/watch-history/useHistory';
import { usePlay } from '@/hooks/useNavigation';
import { useReducedMotion } from '@/hooks/useMedia';
import { useUi } from '@/store/ui';
import { duration } from '@/styles/motion';
import { cx, formatDuration } from '@/utils';
import s from './VideoDetailsModal.module.css';

export function DetailsHero({ video, active }: { video: Video; active: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const muted = useUi((u) => u.previewMuted);
  const setMuted = useUi((u) => u.setPreviewMuted);
  const prefs = usePreferences();
  const reduced = useReducedMotion();
  const autoplay = prefs.autoplayPreviews && !prefs.dataSaver && !reduced;
  const play = usePlay();
  const progress = useProgress(video.id);
  const watching = progress && !progress.completed && progress.positionSeconds > 0;
  // Opened from a running preview: keep its picture up and carry on from its position.
  const [handoff] = useState(() => { const { modalFrame, modalSeed } = useUi.getState(); return { frame: modalSeed?.id === video.id ? modalFrame : null, at: previewManager.positionOf(video.id) }; });
  const src = (handoff.frame && video.previewUrl) || video.heroPreviewUrl || video.previewUrl;
  const frameHost = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  useLayoutEffect(() => { const c = handoff.frame; if (c) { frameHost.current?.append(c); return () => c.remove(); } }, [handoff]);

  const start = () => {
    const el = ref.current;
    if (!el || !src) return;
    if (!el.getAttribute('src')) {
      el.src = src;
      if (handoff.at) el.addEventListener('loadedmetadata', () => { if (handoff.at < el.duration - 0.5) el.currentTime = handoff.at; }, { once: true });
    }
    void el.play().catch(() => setPlaying(false));
  };
  useEffect(() => {
    const el = ref.current;
    if (!active || !autoplay) return;
    // Wait for the opening transition, then a beat for the poster. A running preview just continues.
    const t = setTimeout(start, handoff.frame ? 0 : duration.modalOpen + 350);
    const onHide = () => { if (document.hidden) el?.pause(); };
    document.addEventListener('visibilitychange', onHide);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', onHide); };
    // `start` reads refs and `src`, which is fixed for this mounted title.
  }, [active, autoplay]);
  useEffect(() => { const el = ref.current; return () => { if (el) { el.pause(); el.removeAttribute('src'); el.load(); } }; }, []);

  return (
    <>
      <ProgressiveImage src={video.heroImageUrl ?? video.thumbnailUrl} sources={video.heroImageSources ?? video.thumbnailSources} sizes="(min-width: 1000px) 960px, 100vw" placeholder={video.placeholder} fallbackText={video.title} eager />
      {handoff.frame && <div ref={frameHost} className={cx(s.frame, started && s.frameDone)} aria-hidden />}
      <video ref={ref} className={cx(s.video, playing && s.showing)} muted={muted} playsInline preload="none" disableRemotePlayback aria-hidden tabIndex={-1} onPlaying={() => { setPlaying(true); setStarted(true); }} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      <div className={s.scrim} aria-hidden />
      <div className={s.lead}>
        <h2><TitleArt id={video.id} title={video.title} size="modal" /></h2>
        {watching && <div className={s.progress}><ProgressBar value={progress.positionSeconds / progress.durationSeconds} label="Watched" /><span>{formatDuration(progress.durationSeconds - progress.positionSeconds)} left</span></div>}
        <div className={s.actions}>
          <Button icon={<Play fill="currentColor" aria-hidden />} onClick={(e) => { if (ref.current) previewManager.remember(video.id, ref.current.currentTime); play(video, undefined, e.currentTarget.closest('[data-details-media]')); }}>{watching ? 'Resume' : 'Play'}</Button>
          <WatchlistButton video={video} /><LikeButton video={video} />
          {src && <span className={s.mediaControls}>
            {playing && <IconButton label={muted ? 'Unmute preview' : 'Mute preview'} onClick={() => setMuted(!muted)}>{muted ? <VolumeX /> : <Volume2 />}</IconButton>}
            <IconButton label={playing ? 'Pause preview' : 'Play preview'} onClick={() => (playing ? ref.current?.pause() : start())}>{playing ? <Pause /> : <Play />}</IconButton>
          </span>}
        </div>
      </div>
    </>
  );
}
export function DetailsHeroSkeleton() {
  return <><Skeleton className={s.fill} /><div className={s.lead}><Skeleton style={{ width: '60%', height: 56 }} /><Skeleton style={{ width: 220, height: 40, marginTop: 18 }} /></div></>;
}
