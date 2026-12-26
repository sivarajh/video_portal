import { useEffect, type RefObject } from 'react';
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';
export const focusables = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((e) => e.tabIndex >= 0 && !e.closest('[inert],[hidden]'));

/** Keeps Tab inside `ref`, makes the rest of the app inert and locks page scroll without a layout jump. */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const app = document.getElementById('root');
    const { body, documentElement: html } = document;
    const bar = innerWidth - html.clientWidth;
    app?.setAttribute('inert', '');
    body.style.overflow = 'hidden';
    html.style.setProperty('--scrollbar-comp', `${bar}px`);
    body.style.paddingRight = `${bar}px`;
    if (!el.contains(document.activeElement)) (el.querySelector<HTMLElement>('[data-autofocus]') ?? el).focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const items = focusables(el), first = items[0], last = items.at(-1);
      if (!first || !last) return e.preventDefault();
      const at = document.activeElement;
      // Focus may sit on the dialog itself, which is not in the Tab order.
      if (e.shiftKey && (at === first || !items.includes(at as HTMLElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !el.contains(at))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      app?.removeAttribute('inert');
      body.style.overflow = '';
      body.style.paddingRight = '';
      html.style.removeProperty('--scrollbar-comp');
    };
  }, [ref, active]);
}
