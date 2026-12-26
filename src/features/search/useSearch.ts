import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { create } from 'zustand';
import { config } from '@/app/config';
import { useDebounced } from '@/hooks/useDebounced';
import { useServices } from '@/services';
import { keys } from '@/services/queryKeys';

/** Debounced search. Outdated requests are aborted through the query's signal. */
export function useSearch(raw: string) {
  const { search } = useServices();
  const query = useDebounced(raw.trim(), config.search.debounceMs);
  const enabled = query.length >= config.search.minLength;
  const result = useQuery({ queryKey: keys.search(query.toLowerCase()), queryFn: ({ signal }) => search.search(query, { signal }), enabled, placeholderData: enabled ? keepPreviousData : undefined });
  const waiting = raw.trim() !== query;
  return { ...result, query, enabled, isSearching: raw.trim().length >= config.search.minLength && (waiting || result.isFetching) };
}

const KEY = 'kinora.search.recent';
const load = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]; } catch { return []; } };
const save = (v: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage unavailable */ } return v; };
export const useRecentSearches = create<{ items: string[]; add(q: string): void; clear(): void }>((set) => ({
  items: load(),
  add: (q) => set((s) => { const t = q.trim(); return t.length < config.search.minLength ? s : { items: save([t, ...s.items.filter((i) => i.toLowerCase() !== t.toLowerCase())].slice(0, config.search.maxRecent)) }; }),
  clear: () => set({ items: save([]) }),
}));
