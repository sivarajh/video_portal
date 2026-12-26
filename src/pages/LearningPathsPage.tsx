import { Play } from 'lucide-react';
import type { LearningPath, WatchHistory } from '@/models';
import { Button } from '@/components/common/Button';
import { Notice } from '@/components/common/Notice';
import { Skeleton } from '@/components/common/Skeleton';
import { ProgressBar } from '@/components/catalog/ProgressBar';
import { Episodes } from '@/components/details/EpisodeList';
import { useLearningPaths } from '@/features/recommendations/useCatalog';
import { useHistory } from '@/features/watch-history/useHistory';
import { usePlay } from '@/hooks/useNavigation';
import { formatDuration, relativeDays } from '@/utils';
import { PageHead } from './PageHead';
import s from './Pages.module.css';

export function LearningPathsPage() {
  const { data, isError, refetch } = useLearningPaths();
  const history = useHistory().data ?? {};
  return (
    <>
      <PageHead title="Learning Paths" note="Short series, in the order they are best watched." />
      {isError ? <Notice title="Learning paths could not be loaded" onRetry={() => void refetch()} />
        : <div className={s.paths}>{data ? data.map((p) => <Path key={p.id} path={p} history={history} />) : [0, 1].map((i) => <Skeleton key={i} style={{ height: 480 }} />)}</div>}
    </>
  );
}
function Path({ path, history }: { path: LearningPath; history: WatchHistory }) {
  const play = usePlay();
  const done = path.videos.filter((v) => history[v.id]?.completed).length;
  const next = path.videos.find((v) => !history[v.id]?.completed) ?? path.videos[0];
  const started = done > 0 || path.videos.some((v) => history[v.id]);
  const total = path.videos.reduce((a, v) => a + v.durationSeconds, 0);
  return (
    <section className={s.path} aria-labelledby={path.id}>
      <div className={s.pathIntro}>
        {path.assignment && <span className={s.pathDue}>Required, due {relativeDays(path.assignment.dueAt)}</span>}
        <h2 id={path.id}>{path.title}</h2>
        <p>{path.description}</p>
        <div className={s.pathProgress}><ProgressBar value={done / path.videos.length} label={`${path.title} progress`} /><span>{done} of {path.videos.length} complete, {formatDuration(total)} in all</span></div>
        {next && <Button icon={<Play fill="currentColor" aria-hidden />} onClick={() => play(next.id)}>{started ? 'Continue path' : 'Start path'}</Button>}
      </div>
      <Episodes videos={path.videos} />
    </section>
  );
}
