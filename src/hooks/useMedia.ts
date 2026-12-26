import { useCallback, useSyncExternalStore } from 'react';
export function useMedia(query: string): boolean {
  const subscribe = useCallback((fn: () => void) => { const m = matchMedia(query); m.addEventListener('change', fn); return () => m.removeEventListener('change', fn); }, [query]);
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches);
}
export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)');
