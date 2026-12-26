import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { detailsQuery } from '@/features/recommendations/useCatalog';
import { useServices } from '@/services';

/** Fetches what the player needs before it opens. Playback itself is still authorised only on Play. */
export function useWarmPlayer(id: string) {
  const client = useQueryClient(), services = useServices();
  return useCallback(() => {
    void client.prefetchQuery(detailsQuery(services, id));
    void Promise.all([import('@/pages/WatchPage'), import('@/services/playback/hlsEngine')]).catch(() => undefined);
  }, [client, services, id]);
}
