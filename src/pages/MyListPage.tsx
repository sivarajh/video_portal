import { useMemo } from 'react';
import { Link } from 'react-router';
import { Notice } from '@/components/common/Notice';
import { VideoGrid } from '@/components/catalog/VideoGrid';
import { useVideosByIds } from '@/features/recommendations/useCatalog';
import { useWatchlistIds } from '@/features/watchlist/useWatchlist';
import { PageHead } from './PageHead';
import s from './Pages.module.css';

export function MyListPage() {
  const list = useWatchlistIds();
  const ids = useMemo(() => list.data && [...list.data].reverse(), [list.data]);
  const videos = useVideosByIds(ids);
  // Filter by the live list, so a removed title leaves at once.
  const shown = videos.data?.filter((v) => ids?.includes(v.id)) ?? [];
  const failed = list.isError || videos.isError;
  return (
    <>
      <PageHead title="My List" />
      {failed ? <Notice title="Your list could not be loaded" onRetry={() => { void list.refetch(); void videos.refetch(); }} />
        : ids?.length === 0 ? <Notice title="Nothing saved yet" action={<Link className={s.link} to="/browse">Browse titles</Link>}>Choose the plus button on any title to keep it here.</Notice>
        : <VideoGrid label="My List" videos={shown} loadingMore={!videos.data} />}
    </>
  );
}
