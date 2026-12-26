import { useMemo } from 'react';
import { Link } from 'react-router';
import { Notice } from '@/components/common/Notice';
import { VideoGrid } from '@/components/catalog/VideoGrid';
import { useVideosByIds } from '@/features/recommendations/useCatalog';
import { inProgress, useHistory } from '@/features/watch-history/useHistory';
import { PageHead } from './PageHead';
import s from './Pages.module.css';

export function ContinueWatchingPage() {
  const history = useHistory();
  const ids = useMemo(() => history.data && inProgress(history.data).map((p) => p.videoId), [history.data]);
  const videos = useVideosByIds(ids);
  const shown = videos.data?.filter((v) => ids?.includes(v.id)) ?? [];
  return (
    <>
      <PageHead title="Continue Watching" />
      {history.isError || videos.isError ? <Notice title="Your history could not be loaded" onRetry={() => { void history.refetch(); void videos.refetch(); }} />
        : ids?.length === 0 ? <Notice title="You are all caught up" action={<Link className={s.link} to="/browse">Find something to watch</Link>}>Titles you start will wait for you here.</Notice>
        : <VideoGrid label="Continue Watching" variant="continue" videos={shown} loadingMore={!videos.data} />}
    </>
  );
}
