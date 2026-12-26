import { useCallback } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import type { Video } from '@/models';
import { PlayerErrorPanel, VideoPlayer } from '@/components/player/VideoPlayer';
import p from '@/components/player/VideoPlayer.module.css';
import { useDetails } from '@/features/recommendations/useCatalog';
import { resumePosition } from '@/features/watch-history/progress';
import { useHistory } from '@/features/watch-history/useHistory';
import type { WatchState } from '@/hooks/useNavigation';
import { isRetryable, ServiceError } from '@/services';

export function WatchPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const details = useDetails(id);
  const history = useHistory();
  const exit = useCallback(async () => {
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
    if ((state as WatchState | null)?.fromApp) void navigate(-1); else void navigate(`/?title=${encodeURIComponent(id)}`, { replace: true });
  }, [navigate, state, id]);
  // Replaces, so Back leaves the player rather than walking through every title played.
  const go = useCallback((v: Video) => void navigate(`/watch/${encodeURIComponent(v.id)}`, { replace: true, state }), [navigate, state]);

  if (details.isError) {
    const retryable = isRetryable(details.error);
    return <PlayerErrorPanel title={retryable ? 'This title could not be loaded' : 'You cannot watch this title'} message={details.error instanceof ServiceError && !retryable ? details.error.message : 'Check your connection, then try again.'} retryable={retryable} onRetry={() => void details.refetch()} onExit={() => void exit()} />;
  }
  // Without history we cannot resume, but playback should still start.
  if (!details.data || history.isPending) return <div className={p.stage}><div className={p.spinner} role="status"><span className="sr-only">Loading</span></div></div>;
  const t = Number(params.get('t'));
  const seen = (state as WatchState | null)?.preview;
  const startAt = params.has('t') && Number.isFinite(t) ? Math.max(0, t) : resumePosition(history.data?.[id]) || (seen?.id === id ? seen.seconds : 0);
  return <VideoPlayer key={id} details={details.data} startAt={startAt} onExit={() => void exit()} onGo={go} />;
}
