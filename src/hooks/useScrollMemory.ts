import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

const positions = new Map<string, number>();
/**
 * New pages start at the top and Back returns to where you were. Search-param changes on the same page
 * (the details modal, filters) leave scroll alone.
 */
export function useScrollMemory() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  const last = useRef<string | null>(null);
  useEffect(() => { history.scrollRestoration = 'manual'; }, []);
  // Recorded as it happens. Reading it on the way out is too late: a shorter next page has already clamped it.
  // A layout effect, so the listener is gone before that clamp reports itself as a scroll.
  useLayoutEffect(() => {
    const save = () => positions.set(pathname, scrollY);
    addEventListener('scroll', save, { passive: true });
    return () => { removeEventListener('scroll', save); };
  }, [pathname]);
  useLayoutEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    scrollTo(0, type === 'POP' ? (positions.get(pathname) ?? 0) : 0);
  }, [pathname, type]);
}
