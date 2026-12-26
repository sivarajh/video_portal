import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { UserPreferences } from '@/models';
import { useServices } from '@/services';
import { keys } from '@/services/queryKeys';
import { toast } from '@/store/ui';

export function useSession() {
  const { session } = useServices();
  return useQuery({ queryKey: keys.session, queryFn: ({ signal }) => session.getSession({ signal }), staleTime: Infinity });
}
export function useNotifications() {
  const { session } = useServices();
  return useQuery({ queryKey: keys.notifications, queryFn: ({ signal }) => session.getNotifications({ signal }) });
}
const fallback: UserPreferences = { autoplayPreviews: true, autoplayNext: true, dataSaver: false, captionsLanguage: null, playbackRate: 1, volume: 0.8, likedIds: [] };
export function usePreferences(): UserPreferences {
  const { preferences } = useServices();
  return useQuery({ queryKey: keys.preferences, queryFn: ({ signal }) => preferences.getPreferences({ signal }), staleTime: Infinity }).data ?? fallback;
}
export function useUpdatePreferences() {
  const { preferences } = useServices();
  const qc = useQueryClient();
  return useMutation({
    scope: { id: 'preferences' },
    mutationFn: (patch: Partial<UserPreferences>) => preferences.updatePreferences(patch),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: keys.preferences });
      const previous = qc.getQueryData<UserPreferences>(keys.preferences);
      qc.setQueryData<UserPreferences>(keys.preferences, (p = fallback) => ({ ...p, ...patch }));
      return { previous };
    },
    onError: (_e, _p, ctx) => { qc.setQueryData(keys.preferences, ctx?.previous); toast('Could not save that setting. Try again.', 'error'); },
  });
}
export function useLiked(id: string): [boolean, () => void] {
  const prefs = usePreferences();
  const { mutate } = useUpdatePreferences();
  const liked = prefs.likedIds.includes(id);
  const toggle = useCallback(() => mutate({ likedIds: liked ? prefs.likedIds.filter((x) => x !== id) : [...prefs.likedIds, id] }), [mutate, liked, prefs.likedIds, id]);
  return [liked, toggle];
}
