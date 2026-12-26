import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { duration, ease, prefersReducedMotion } from '@/styles/motion';
import { bezier, clamp } from '@/utils';

const curve = bezier(ease.standard);

/** Next first-visible index when paging. Pure, so rapid paging can be reasoned about and tested. */
export function pageTarget(index: number, perPage: number, count: number, direction: 1 | -1) {
  return clamp(index + direction * perPage, 0, Math.max(0, count - perPage));
}

/** Eases from `from` to `to` over t in 0..1, entering at `v` (distance per whole duration) and stopping at rest. */
export function glide(from: number, to: number, v: number, t: number) {
  const d = to - from;
  // Beyond three times the distance a cubic overshoots its target.
  const speed = Math.sign(v) === Math.sign(d) && Math.abs(v) > 3 * Math.abs(d) ? 3 * d : v;
  return from + speed * t * (1 - t) ** 2 + d * t * t * (3 - 2 * t);
}

/**
 * Paging over a native scroll container. Touch and trackpad use the browser's own momentum; arrows run one
 * eased tween. Pressing again mid-flight retargets that tween, keeping its speed, so animations never stack or stall.
 */
export function useRailPaging(ref: RefObject<HTMLElement | null>, count: number, onScroll?: () => void) {
  const [view, setView] = useState({ index: 0, perPage: 1, page: 0, pages: 1, canPrev: false, canNext: false });
  const frame = useRef(0);
  const target = useRef<number | null>(null);
  /** Pixels per millisecond while a tween runs. */
  const speed = useRef(0);
  const scrollCb = useRef(onScroll);
  scrollCb.current = onScroll;

  const metrics = useCallback(() => {
    const el = ref.current, card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return null;
    const cs = getComputedStyle(el);
    const step = card.getBoundingClientRect().width + (parseFloat(cs.columnGap) || 0);
    const inner = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    return { el, step, perPage: Math.max(1, Math.floor((inner + 12) / step)), max: el.scrollWidth - el.clientWidth };
  }, [ref]);

  const measure = useCallback(() => {
    const m = metrics();
    if (!m) return;
    const index = Math.round(m.el.scrollLeft / m.step), pages = Math.max(1, Math.ceil(count / m.perPage));
    const canNext = m.el.scrollLeft < m.max - 4;
    const next = { index, perPage: m.perPage, pages, page: canNext ? Math.min(pages - 1, Math.floor((index + m.perPage - 1) / m.perPage)) : pages - 1, canPrev: m.el.scrollLeft > 4, canNext };
    setView((v) => (Object.keys(next) as Array<keyof typeof next>).every((k) => v[k] === next[k]) ? v : next);
  }, [metrics, count]);

  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let queued = 0;
    const scroll = () => { scrollCb.current?.(); queued ||= requestAnimationFrame(() => { queued = 0; measure(); }); };
    // A finger, wheel or trackpad takes over from a running tween immediately.
    const interrupt = () => { cancelAnimationFrame(frame.current); target.current = null; speed.current = 0; };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener('scroll', scroll, { passive: true });
    el.addEventListener('wheel', interrupt, { passive: true });
    el.addEventListener('touchstart', interrupt, { passive: true });
    return () => {
      ro.disconnect(); cancelAnimationFrame(queued); interrupt();
      el.removeEventListener('scroll', scroll); el.removeEventListener('wheel', interrupt); el.removeEventListener('touchstart', interrupt);
    };
  }, [ref, measure]);

  const toIndex = useCallback((index: number) => {
    const m = metrics();
    if (!m) return;
    cancelAnimationFrame(frame.current);
    target.current = index;
    const from = m.el.scrollLeft, to = clamp(index * m.step, 0, m.max);
    if (Math.abs(to - from) < 1 || prefersReducedMotion()) { m.el.scrollLeft = to; target.current = null; speed.current = 0; return; }
    const entry = speed.current * duration.carousel;
    let start: number | undefined, x = from, last = 0;
    const tick = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / duration.carousel);
      const next = entry ? clamp(glide(from, to, entry, t), 0, m.max) : from + (to - from) * curve(t);
      if (now > last && last) speed.current = (next - x) / (now - last);
      x = next; last = now;
      m.el.scrollLeft = next;
      if (t < 1) frame.current = requestAnimationFrame(tick); else { target.current = null; speed.current = 0; }
    };
    frame.current = requestAnimationFrame(tick);
  }, [metrics]);

  const page = useCallback((direction: 1 | -1) => {
    const m = metrics();
    if (m) toIndex(pageTarget(target.current ?? Math.round(m.el.scrollLeft / m.step), m.perPage, count, direction));
  }, [metrics, toIndex, count]);

  const reveal = useCallback((i: number) => {
    const m = metrics();
    if (!m) return;
    const first = target.current ?? Math.round(m.el.scrollLeft / m.step);
    if (i < first) toIndex(Math.max(0, i - m.perPage + 1)); else if (i >= first + m.perPage) toIndex(i);
  }, [metrics, toIndex]);

  return { ...view, page: view.page, goPrev: useCallback(() => page(-1), [page]), goNext: useCallback(() => page(1), [page]), reveal };
}
