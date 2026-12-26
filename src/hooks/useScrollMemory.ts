import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

const positions = new Map<string, number>();
/**
 * New pages start at the top and Back returns to where you were. Search-param changes on the same page
 * (the details modal, filters) leave scroll alone.
 */
export function useScrollMemory() {
  const { pathname, key } = useLocation();
  const type = useNavigationType();
  const last = useRef<string | null>(null);
  useEffect(() => { history.scrollRestoration = 'manual'; }, []);
  useEffect(() => {
    const save = () => positions.set(pathname, scrollY);
    addEventListener('scrollend', save);
    return () => { removeEventListener('scrollend', save); };
  }, [pathname, key]);
  // Layout cleanup runs before the next page replaces this one, so the position is still real.
  useLayoutEffect(() => () => { positions.set(pathname, scrollY); }, [pathname]);
  useLayoutEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    scrollTo(0, type === 'POP' ? (positions.get(pathname) ?? 0) : 0);
  }, [pathname, type]);
}
