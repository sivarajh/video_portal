import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { Video } from '@/models';
import { useServices } from '@/services';
import { keys } from '@/services/queryKeys';
import { toast } from '@/store/ui';

export function useWatchlistIds() {
  const { watchlist } = useServices();
  return useQuery({ queryKey: keys.watchlist, queryFn: ({ signal }) => watchlist.getWatchlist({ signal }) });
}
export function useInWatchlist(id: string): boolean {
  const { watchlist } = useServices();
  return useQuery({ queryKey: keys.watchlist, queryFn: ({ signal }) => watchlist.getWatchlist({ signal }), select: useCallback((ids: string[]) => ids.includes(id), [id]) }).data ?? false;
}
/** Optimistic add/remove. Every surface reads the same query, so they all update together. */
export function useToggleWatchlist() {
  const { watchlist, telemetry } = useServices();
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ['watchlist'],
    // One at a time, so a fast add-remove-add reaches the server in order.
    scope: { id: 'watchlist' },
    mutationFn: ({ video, add }: { video: Video; add: boolean }) => (add ? watchlist.add(video.id) : watchlist.remove(video.id)),
    onMutate: async ({ video, add }) => {
      await qc.cancelQueries({ queryKey: keys.watchlist });
      qc.setQueryData<string[]>(keys.watchlist, (ids = []) => (add ? [...ids.filter((i) => i !== video.id), video.id] : ids.filter((i) => i !== video.id)));
    },
    onError: (_e, { video, add }) => {
      // Undo this change only, keeping any other edits made meanwhile.
      qc.setQueryData<string[]>(keys.watchlist, (ids = []) => (add ? ids.filter((i) => i !== video.id) : [...ids, video.id]));
      toast(add ? `Could not add ${video.title}. Try again.` : `Could not remove ${video.title}. Try again.`, 'error');
    },
    onSuccess: (_d, { video, add }) => {
      toast(add ? 'Added to My List' : 'Removed from My List');
      telemetry.audit({ type: 'watchlist.changed', videoId: video.id, at: new Date().toISOString(), detail: { added: add } });
    },
    onSettled: () => {
      if (qc.isMutating({ mutationKey: ['watchlist'] }) > 1) return;
      void qc.invalidateQueries({ queryKey: keys.watchlist });
      void qc.invalidateQueries({ queryKey: keys.rail('watchlist') });
    },
  });
}
