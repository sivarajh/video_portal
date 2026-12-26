import { queryOptions, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { CatalogQuery } from '@/models';
import { useServices } from '@/services';
import type { Services } from '@/services/contracts';
import { keys } from '@/services/queryKeys';

export function useFeatured() { const s = useServices(); return useQuery({ queryKey: keys.featured, queryFn: ({ signal }) => s.featured.getFeatured({ signal }) }); }
export function useHomeRails() { const s = useServices(); return useQuery({ queryKey: keys.rails, queryFn: ({ signal }) => s.recommendations.getHomeRails({ signal }) }); }
export function useRail(id: string, enabled: boolean) { const s = useServices(); return useQuery({ queryKey: keys.rail(id), queryFn: ({ signal }) => s.recommendations.getRail(id, { signal }), enabled }); }
export function useCategories() { const s = useServices(); return useQuery({ queryKey: keys.categories, queryFn: ({ signal }) => s.catalog.getCategories({ signal }) }); }
export function useLearningPaths() { const s = useServices(); return useQuery({ queryKey: keys.paths, queryFn: ({ signal }) => s.catalog.getLearningPaths({ signal }) }); }
export function useDetails(id: string | null) { const s = useServices(); return useQuery({ ...detailsQuery(s, id ?? ''), enabled: !!id }); }
export const detailsQuery = (s: Services, id: string) => queryOptions({ queryKey: keys.details(id), queryFn: ({ signal }) => s.details.getDetails(id, { signal }) });
export function useVideosByIds(ids: string[] | undefined) {
  const s = useServices();
  return useQuery({ queryKey: keys.byIds(ids ?? []), queryFn: ({ signal }) => s.catalog.getVideosByIds(ids!, { signal }), enabled: !!ids, placeholderData: (p) => p });
}
export function useBrowse(q: Omit<CatalogQuery, 'cursor'>) {
  const s = useServices();
  return useInfiniteQuery({
    queryKey: keys.videos(q), queryFn: ({ signal, pageParam }) => s.catalog.getVideos({ ...q, cursor: pageParam }, { signal }),
    initialPageParam: undefined as string | undefined, getNextPageParam: (l) => l.nextCursor,
  });
}
