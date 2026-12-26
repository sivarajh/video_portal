import { ChevronDown, Play, Volume2, VolumeX, X } from 'lucide-react';
import { animate } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { config } from '@/app/config';
import { IconButton } from '@/components/common/IconButton';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { LikeButton, WatchlistButton } from '@/components/common/TitleActions';
import { captureFrame } from '@/features/preview/bridge';
import { computePreviewGeometry, type PreviewGeometry } from '@/features/preview/geometry';
import { previewManager, type PreviewSession, type PreviewState } from '@/features/preview/PreviewPlaybackManager';
import { useWarmPlayer } from '@/features/playback/useWarmPlayer';
import { usePreviewSnapshot } from '@/features/preview/usePreview';
import { useProgress, useRemoveFromHistory } from '@/features/watch-history/useHistory';
import { focusables } from '@/hooks/useFocusTrap';
import { useOpenDetails, usePlay } from '@/hooks/useNavigation';
import { useUi } from '@/store/ui';
import { prefersReducedMotion, transition } from '@/styles/motion';
import { cx, formatDuration } from '@/utils';
import { ProgressBar } from './ProgressBar';
import { TitleArt } from './TitleArt';
import { VideoMetadata } from './VideoMetadata';
import s from './VideoPreviewOverlay.module.css';

/** The only expanded preview in the app. Rendered in a portal, so no rail can clip it. */
export function VideoPreviewOverlay() {
  const { session, state, playbackBlocked } = usePreviewSnapshot();
  return createPortal(session && <Preview key={session.key} session={session} state={state} blocked={playbackBlocked} />, document.body);
}

const toTransform = (g: PreviewGeometry['from']) => `translate(${g.x}px, ${g.y}px) scale(${g.scale})`;
const REST = 'translate(0px, 0px) scale(1)';

function Preview({ session, state, blocked }: { session: PreviewSession; state: PreviewState; blocked: boolean }) {
  const { video, source } = session;
  const shell = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [width] = useState(() => Math.min(Math.max(source.getBoundingClientRect().width * config.preview.scale, config.preview.minWidth), innerWidth - 16));

  // Expand: measure once at the final size, then animate transform and clip only.
  useLayoutEffect(() => {
    const el = shell.current!, sf = surface.current!;
    const card = source.getBoundingClientRect();
    const gutter = parseFloat(getComputedStyle(source.closest('ul') ?? source).paddingLeft) || 16;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 0;
    const g = computePreviewGeometry({ card, viewport: { width: document.documentElement.clientWidth, height: innerHeight }, previewHeight: el.offsetHeight, scale: el.offsetWidth / card.width, gutter, safeTop: header });
    // Document coordinates: the preview stays with its card while the page scrolls.
    el.style.left = `${g.left + scrollX}px`;
    el.style.top = `${g.top + scrollY}px`;
    el.dataset.anchor = g.anchor;
    const hidden = el.offsetHeight - (g.width * 9) / 16;
    const fast = prefersReducedMotion();
    const t = fast ? { duration: 0 } : transition('cardExpand', 'emphasized');
    const running = [
      animate(el, { transform: [fast ? REST : toTransform(g.from), REST] }, t),
      animate(sf, { clipPath: [`inset(0px 0px ${hidden}px 0px round 4px)`, 'inset(0px 0px 0px 0px round 8px)'] }, t),
      animate(shadow.current!, { opacity: [0, 1] }, t),
      animate(body.current!, { opacity: [0, 1] }, fast ? { duration: 0 } : transition('metadata', 'out', 140)),
    ];
    return () => running.forEach((a) => a.stop());
  }, [source]);

  // Collapse towards wherever the card is now. Starts from the current pose, so interrupting an expansion is smooth.
  const collapsing = state === 'COLLAPSING';
  useLayoutEffect(() => {
    if (!collapsing) return;
    const el = shell.current!, sf = surface.current!, t = prefersReducedMotion() ? { duration: 0 } : transition('cardCollapse');
    const card = source.getBoundingClientRect();
    const left = parseFloat(el.style.left) - scrollX, top = parseFloat(el.style.top) - scrollY;
    animate(body.current!, { opacity: 0 }, { duration: 0.09 });
    animate(shadow.current!, { opacity: 0 }, t);
    if (!source.isConnected || !card.width) { animate(el, { opacity: 0 }, t); return; }
    animate(el, { transform: toTransform({ x: card.left - left, y: card.top - top, scale: card.width / el.offsetWidth }) }, t);
    animate(sf, { clipPath: `inset(0px 0px ${el.offsetHeight - (el.offsetWidth * 9) / 16}px 0px round 4px)` }, t);
  }, [collapsing, source]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab' && e.key !== 'ArrowUp') return;
    const items = focusables(shell.current!), at = document.activeElement;
    if (e.key === 'Tab' && at !== (e.shiftKey ? items[0] : items.at(-1))) return;
    // Leaving the layer puts focus back on the card, so Tab order continues from there.
    if (e.key === 'ArrowUp' || e.shiftKey) e.preventDefault();
    previewManager.focusQuietly(source);
    previewManager.close('leave');
  };

  return (
    <div
      ref={shell} className={s.shell} style={{ width }} data-preview-layer data-state={state} data-video={video.id} role="group" aria-label={`Preview of ${video.title}`} inert={collapsing}
      onPointerEnter={() => previewManager.enterPreview()} onPointerLeave={() => previewManager.leavePreview()} onKeyDown={onKeyDown}
      onFocus={() => previewManager.enterPreview()}
      onBlur={(e) => { if (session.trigger === 'keyboard' && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget !== source) previewManager.close('leave'); }}
    >
      <div ref={shadow} className={s.shadow} />
      <div ref={surface} className={s.surface}>
        <PreviewMedia session={session} playing={state === 'PLAYING'} blocked={blocked} />
        <div ref={body} className={s.body}><PreviewBody session={session} shell={shell} /></div>
      </div>
    </div>
  );
}

function PreviewMedia({ session: { video }, playing, blocked }: { session: PreviewSession; playing: boolean; blocked: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const muted = useUi((u) => u.previewMuted);
  const setMuted = useUi((u) => u.setPreviewMuted);
  const play = usePlay();
  useEffect(() => {
    if (blocked) return;
    previewManager.attachMedia(ref.current);
    return () => previewManager.attachMedia(null);
    // Attached once: `blocked` changing later must not detach and reload the element.
  }, []);
  const warm = useWarmPlayer(video.id);
  // Watching a preview is a good sign that Play comes next, so have the player ready.
  useEffect(() => { if (playing) warm(); }, [playing, warm]);
  useEffect(() => { if (ref.current) ref.current.muted = muted; }, [muted]);
  return (
    <div className={s.media} data-preview-media>
      <button type="button" className={s.mediaHit} tabIndex={-1} aria-hidden onClick={(e) => play(video, undefined, e.currentTarget)}>
        <ProgressiveImage src={video.thumbnailUrl} sources={video.thumbnailSources} sizes="30vw" placeholder={video.placeholder} fallbackText={video.title} eager />
        <video
          ref={ref} className={cx(s.video, playing && s.on)} muted playsInline preload="none" disableRemotePlayback
          onEnded={() => previewManager.mediaEnded()} onError={() => previewManager.mediaFailed()}
          onTimeUpdate={(e) => { const v = e.currentTarget; if (bar.current && v.duration) bar.current.style.transform = `scaleX(${v.currentTime / v.duration})`; }}
        />
        <span className={s.shade} />
        <TitleArt id={video.id} title={video.title} size="card" className={cx(s.title, playing && s.titleDim)} />
      </button>
      {playing && <span className={s.previewProgress} aria-hidden><span ref={bar} /></span>}
      {video.previewUrl && !blocked && (
        <IconButton label={muted ? 'Unmute preview' : 'Mute preview'} size="sm" tooltip={false} className={s.mute} onClick={() => setMuted(!muted)}>{muted ? <VolumeX /> : <Volume2 />}</IconButton>
      )}
    </div>
  );
}

function PreviewBody({ session: { video, source }, shell }: { session: PreviewSession; shell: React.RefObject<HTMLDivElement | null> }) {
  const progress = useProgress(video.id);
  const remove = useRemoveFromHistory();
  const play = usePlay();
  const openDetails = useOpenDetails();
  const active = progress && !progress.completed && progress.positionSeconds > 0;
  return (
    <>
      <div className={s.actions}>
        <IconButton label={active ? `Resume ${video.title}` : `Play ${video.title}`} variant="solid" tooltip={false} data-autofocus onClick={() => play(video, undefined, shell.current?.querySelector('[data-preview-media]'))}><Play fill="currentColor" /></IconButton>
        <WatchlistButton video={video} />
        <LikeButton video={video} />
        {active && <IconButton label="Remove from Continue Watching" onClick={() => { remove.mutate(video.id); previewManager.close('leave'); }}><X /></IconButton>}
        <IconButton label="More details" className={s.more} onClick={() => {
          const media = shell.current?.querySelector('[data-preview-media]');
          openDetails(video, source, media?.getBoundingClientRect(), media && captureFrame(media));
        }}><ChevronDown /></IconButton>
      </div>
      <h3 className={s.name}>{video.title}</h3>
      <VideoMetadata video={video} />
      {active
        ? <div className={s.progress}><ProgressBar value={progress.positionSeconds / progress.durationSeconds} label="Watched" /><span>{formatDuration(progress.durationSeconds - progress.positionSeconds)} left</span></div>
        : <p className={s.tags}>{video.tags.map((t) => <span key={t}>{t}</span>)}</p>}
    </>
  );
}
