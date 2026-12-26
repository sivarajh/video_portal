import { animate, usePresence } from 'motion/react';
import { useLayoutEffect, type RefObject } from 'react';
import { useUi } from '@/store/ui';
import { prefersReducedMotion, transition } from '@/styles/motion';

interface Refs { dialog: RefObject<HTMLElement | null>; media: RefObject<HTMLElement | null>; backdrop: RefObject<HTMLElement | null> }
const onScreen = (r: DOMRect | null | undefined): r is DOMRect => !!r && r.width > 40 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;

/** Pose that lays the dialog's media exactly over `origin`, with everything below it clipped away. */
function poseOver(origin: DOMRect | null | undefined, dialog: HTMLElement, media: HTMLElement) {
  const to = dialog.getBoundingClientRect();
  if (!onScreen(origin) || origin.width / origin.height < 1.2 || origin.width / origin.height > 2.4) return { transform: 'translate(0px, 14px) scale(0.955)', clipPath: 'inset(0px 0px 0px 0px round 10px)', opacity: 0 };
  const scale = origin.width / to.width;
  return { transform: `translate(${origin.left - to.left}px, ${origin.top - to.top}px) scale(${scale})`, clipPath: `inset(0px 0px ${Math.max(0, to.height - media.offsetHeight)}px 0px round ${4 / scale}px)`, opacity: 1 };
}
const REST = { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0px 0px 0px 0px round 10px)', opacity: 1 };

/** Grows the dialog out of the card that opened it and returns it there on close. */
export function useSharedTransition({ dialog, media, backdrop }: Refs) {
  const [present, remove] = usePresence();
  useLayoutEffect(() => {
    const el = dialog.current!, bg = backdrop.current!;
    const fast = prefersReducedMotion();
    if (present) {
      if (fast) return;
      const from = poseOver(useUi.getState().modalOriginRect, el, media.current!), t = transition('modalOpen', 'emphasized');
      const running = [
        animate(el, { transform: [from.transform, REST.transform], clipPath: [from.clipPath, REST.clipPath], opacity: [from.opacity, 1] }, { ...t, opacity: transition('metadata') }),
        animate(bg, { opacity: [0, 1] }, transition('backdrop')),
      ];
      // Details may load and change the height, so the clip must not outlive the animation.
      void running[0]!.then(() => { el.style.clipPath = ''; el.style.transform = ''; });
      return () => running.forEach((a) => a.stop());
    }
    // AnimatePresence only starts listening after this effect, so an immediate call would be lost.
    if (fast) { queueMicrotask(remove); return; }
    const origin = useUi.getState().modalOrigin;
    const to = poseOver(origin?.isConnected ? origin.getBoundingClientRect() : null, el, media.current!), t = transition('modalClose', 'in');
    animate(bg, { opacity: 0 }, t);
    const out = animate(el, { transform: [REST.transform, to.transform], clipPath: [REST.clipPath, to.clipPath], opacity: to.opacity ? [1, 1, 0] : [1, 0] }, { ...t, opacity: { ...t, times: to.opacity ? [0, 0.7, 1] : [0, 1] } });
    void out.then(remove);
  }, [present, remove, dialog, media, backdrop]);
  return present;
}
