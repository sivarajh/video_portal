import { CircleCheck, Play } from 'lucide-react';
import { useState } from 'react';
import type { Video } from '@/models';
import { Button } from '@/components/common/Button';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { ProgressBar } from '@/components/catalog/ProgressBar';
import { useProgress } from '@/features/watch-history/useHistory';
import { usePlay } from '@/hooks/useNavigation';
import { cx, formatDuration } from '@/utils';
import s from './EpisodeList.module.css';

const INITIAL = 5;
export function EpisodeList({ series, currentId }: { series: { title: string; episodes: Video[] }; currentId?: string }) {
  const [all, setAll] = useState(false);
  const list = all ? series.episodes : series.episodes.slice(0, INITIAL);
  return (
    <section className={s.section} aria-label={`Learning path: ${series.title}`}>
      <div className={s.head}><h3>{series.title}</h3><span>{series.episodes.length} films</span></div>
      <Episodes videos={list} currentId={currentId} />
      {!all && series.episodes.length > INITIAL && <Button variant="quiet" className={s.expand} onClick={() => setAll(true)}>Show all {series.episodes.length}</Button>}
    </section>
  );
}
export function Episodes({ videos, currentId }: { videos: Video[]; currentId?: string }) {
  return <ol className={s.list}>{videos.map((v, i) => <Episode key={v.id} video={v} number={i + 1} current={v.id === currentId} />)}</ol>;
}
function Episode({ video, number, current }: { video: Video; number: number; current: boolean }) {
  const play = usePlay();
  const p = useProgress(video.id);
  return (
    <li>
      <button type="button" className={cx(s.episode, current && s.current)} aria-current={current || undefined} onClick={() => play(video.id)}>
        <span className={s.number}>{number}</span>{' '}
        <span className={s.thumb}>
          <ProgressiveImage src={video.thumbnailUrl} sources={video.thumbnailSources} sizes="150px" placeholder={video.placeholder} />
          <span className={s.play}><Play fill="currentColor" /></span>
          {p && !p.completed && p.positionSeconds > 0 && <ProgressBar value={p.positionSeconds / p.durationSeconds} className={s.progress} />}
        </span>
        <span className={s.text}><span className={s.line}><strong>{video.title}</strong>{' '}{p?.completed && <CircleCheck className={s.done} role="img" aria-label="Completed" />}{' '}<span>{formatDuration(video.durationSeconds)}</span></span>{' '}<span className={s.desc}>{video.description}</span></span>
      </button>
    </li>
  );
}
