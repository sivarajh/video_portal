import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { WatchHistory, WatchProgress } from '@/models';
import { config } from '@/app/config';
import { useServices } from '@/services';
import { keys } from '@/services/queryKeys';
import { toast } from '@/store/ui';

export function useHistory() {
  const { history } = useServices();
  return useQuery({ queryKey: keys.history, queryFn: ({ signal }) => history.getHistory({ signal }) });
}
/** Progress for one title. Cards re-render only when their own entry changes. */
export function useProgress(videoId: string): WatchProgress | undefined {
  const { history } = useServices();
  return useQuery({ queryKey: keys.history, queryFn: ({ signal }) => history.getHistory({ signal }), select: useCallback((h: WatchHistory) => h[videoId] ?? null, [videoId]) }).data ?? undefined;
}
export const inProgress = (h: WatchHistory) =>
  Object.values(h).filter((p) => !p.completed && p.positionSeconds >= config.progress.minResumeSeconds).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

export function useRemoveFromHistory() {
  const { history } = useServices();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => history.remove(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: keys.history });
      const previous = qc.getQueryData<WatchHistory>(keys.history);
      qc.setQueryData<WatchHistory>(keys.history, (h) => { const n = { ...h }; delete n[id]; return n; });
      return { previous };
    },
    onError: (_e, _id, ctx) => { qc.setQueryData(keys.history, ctx?.previous); toast('Could not remove this title. Try again.', 'error'); },
    onSuccess: () => toast('Removed from Continue Watching'),
    onSettled: () => { void qc.invalidateQueries({ queryKey: keys.history }); void qc.invalidateQueries({ queryKey: keys.rail('continue-watching') }); },
  });
}
