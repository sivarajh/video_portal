import { useEffect, useRef, useState } from 'react';
export function useInView<T extends Element>({ rootMargin = '0px', threshold = 0, once = false } = {}) {
  const ref = useRef<T>(null);
  const [inView, set] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || (once && inView)) return;
    const io = new IntersectionObserver(([e]) => { if (e) set(e.isIntersecting); }, { rootMargin, threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin, threshold, once, inView]);
  return [ref, inView] as const;
}
