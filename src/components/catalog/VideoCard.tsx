import { Info, X } from 'lucide-react';
import { memo, useEffect, useRef, type KeyboardEvent } from 'react';
import type { Video } from '@/models';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { previewManager } from '@/features/preview/PreviewPlaybackManager';
import { useProgress, useRemoveFromHistory } from '@/features/watch-history/useHistory';
import { useOpenDetails, usePlay } from '@/hooks/useNavigation';
import { cx, formatDuration, relativeDays } from '@/utils';
import { ProgressBar } from './ProgressBar';
import { TitleArt } from './TitleArt';
import { BadgeLabel, badgeFor } from './VideoMetadata';
import s from './VideoCard.module.css';

interface Props {
  video: Video;
  /** `continue` resumes on click and shows remaining time with a remove action. */
  variant?: 'default' | 'continue';
  tabIndex?: number;
  onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void;
  onFocus?: () => void;
  eager?: boolean;
}

export const cardSizes = '(min-width:2400px) 14vw, (min-width:1600px) 16vw, (min-width:1200px) 19vw, (min-width:992px) 23vw, (min-width:768px) 28vw, 45vw';

export const VideoCard = memo(function VideoCard({ video, variant = 'default', tabIndex, onKeyDown, onFocus, eager }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  const progress = useProgress(video.id);
  const openDetails = useOpenDetails();
  const play = usePlay();
  const badge = badgeFor(video);
  const watched = progress && !progress.completed ? progress.positionSeconds / progress.durationSeconds : 0;
  const left = progress ? formatDuration(progress.durationSeconds - progress.positionSeconds) : '';
  const isContinue = variant === 'continue';

  useEffect(() => { const el = ref.current; return () => { if (el) previewManager.leaveSource(el); }; }, []);

  const label = [
    isContinue ? `Resume ${video.title}` : video.title, badge?.text, formatDuration(video.durationSeconds), video.assignment && `due ${relativeDays(video.assignment.dueAt)}`,
    progress?.completed ? 'completed' : watched > 0 && `${left} left`,
  ].filter(Boolean).join(', ');

  return (
    <div className={s.root}>
      <button
        ref={ref} type="button" data-card={video.id} className={s.card} aria-label={label} tabIndex={tabIndex}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse' && e.buttons === 0) previewManager.enterSource(video, e.currentTarget); }}
        onPointerLeave={(e) => previewManager.leaveSource(e.currentTarget)}
        onFocus={(e) => { onFocus?.(); if (e.currentTarget.matches(':focus-visible')) previewManager.enterSource(video, e.currentTarget, 'keyboard'); }}
        onBlur={(e) => { if (!(e.relatedTarget as Element | null)?.closest('[data-preview-layer]')) previewManager.leaveSource(e.currentTarget); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            // Into the preview: its controls are the keyboard equivalent of hovering.
            e.preventDefault();
            previewManager.openNow(video, e.currentTarget, 'keyboard');
            requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-preview-layer] [data-autofocus]')?.focus({ preventScroll: true }));
          }
          onKeyDown?.(e);
        }}
        onClick={(e) => (isContinue ? play(video, undefined, e.currentTarget) : openDetails(video, e.currentTarget))}
      >
        <ProgressiveImage src={video.thumbnailUrl} sources={video.thumbnailSources} sizes={cardSizes} placeholder={video.placeholder} fallbackText={video.title} eager={eager} />
        <span className={s.shade} aria-hidden />
        <TitleArt id={video.id} title={video.title} size="card" className={cx(s.title, watched > 0 && s.lifted)} />
        {badge && <>{' '}<BadgeLabel badge={badge} className={s.badge} /></>}
        {watched > 0 && <ProgressBar value={watched} className={s.progress} />}
      </button>
      {isContinue && <ContinueRow video={video} left={left} onDetails={() => openDetails(video, ref.current)} />}
    </div>
  );
});

function ContinueRow({ video, left, onDetails }: { video: Video; left: string; onDetails: () => void }) {
  const remove = useRemoveFromHistory();
  return (
    <div className={s.row}>
      <span>{left} left</span>
      <button type="button" aria-label={`Details for ${video.title}`} onClick={onDetails}><Info /></button>
      <button type="button" aria-label={`Remove ${video.title} from Continue Watching`} onClick={() => remove.mutate(video.id)}><X /></button>
    </div>
  );
}
