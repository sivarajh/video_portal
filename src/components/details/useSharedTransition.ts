import { animate, usePresence } from 'motion/react';
import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useUi } from '@/store/ui';
import { prefersReducedMotion, transition } from '@/styles/motion';

interface Refs { dialog: RefObject<HTMLElement | null>; media: RefObject<HTMLElement | null>; backdrop: RefObject<HTMLElement | null> }
interface Pose { transform: string; clipPath: string; opacity: number }
const onScreen = (r: DOMRect | null | undefined): r is DOMRect => !!r && r.width > 40 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
const REST: Pose = { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0px 0px 0px 0px round 10px)', opacity: 1 };

/** Pose that lays the dialog's media exactly over `origin`, with everything below it clipped away. */
function poseOver(origin: DOMRect | null | undefined, dialog: HTMLElement, media: HTMLElement): Pose {
  // Measured at rest: a dialog caught mid-flight would otherwise report where it is, not where it belongs.
  const held = dialog.style.transform;
  dialog.style.transform = 'none';
  const to = dialog.getBoundingClientRect();
  dialog.style.transform = held;
  if (!onScreen(origin) || origin.width / origin.height < 1.2 || origin.width / origin.height > 2.4) return { transform: 'translate(0px, 14px) scale(0.955)', clipPath: REST.clipPath, opacity: 0 };
  const scale = origin.width / to.width;
  return { transform: `translate(${origin.left - to.left}px, ${origin.top - to.top}px) scale(${scale})`, clipPath: `inset(0px 0px ${Math.max(0, to.height - media.offsetHeight)}px 0px round ${4 / scale}px)`, opacity: 1 };
}
/** Where the dialog is right now, written in the same form as the poses above so the two can be blended. */
export function currentPose(el: HTMLElement): Pose {
  const c = getComputedStyle(el), m = c.transform.match(/^matrix\((.+)\)$/)?.[1]?.split(',').map(Number);
  const [inset = '', round = '10px'] = c.clipPath.replace(/^inset\(|\)$/g, '').split(' round ');
  const [top = '0px', right = top, bottom = top, left = right] = c.clipPath.startsWith('inset') ? inset.trim().split(/\s+/) : [];
  return {
    transform: m ? `translate(${m[4]}px, ${m[5]}px) scale(${m[0]})` : REST.transform,
    clipPath: `inset(${top} ${right} ${bottom} ${left} round ${round.split(' ')[0]})`,
    opacity: Number(c.opacity),
  };
}

/** Grows the dialog out of the card that opened it and returns it there on close. Either can interrupt the other. */
export function useSharedTransition({ dialog, media, backdrop }: Refs) {
  const [present, remove] = usePresence();
  const moving = useRef(false);
  useLayoutEffect(() => {
    const el = dialog.current!, bg = backdrop.current!;
    if (prefersReducedMotion()) {
      // AnimatePresence only starts listening after this effect, so an immediate call would be lost.
      if (!present) queueMicrotask(remove);
      return;
    }
    const interrupted = moving.current, now = interrupted ? currentPose(el) : null;
    const { modalOrigin: origin, modalOriginRect } = useUi.getState();
    const card = poseOver(present ? modalOriginRect : origin?.isConnected ? origin.getBoundingClientRect() : null, el, media.current!);
    const from = now ?? (present ? card : REST), to = present ? REST : card;
    const t = present ? transition('modalOpen', 'emphasized') : transition('modalClose', interrupted ? 'out' : 'in');
    const fade = present ? { opacity: [from.opacity, 1] } : { opacity: to.opacity ? [from.opacity, from.opacity, 0] : [from.opacity, 0] };
    moving.current = true;
    let live = true;
    const running = [
      animate(el, { transform: [from.transform, to.transform], clipPath: [from.clipPath, to.clipPath], ...fade }, { ...t, opacity: present ? transition('metadata') : { ...t, times: to.opacity ? [0, 0.7, 1] : [0, 1] } }),
      animate(bg, { opacity: present ? [interrupted ? Number(getComputedStyle(bg).opacity) : 0, 1] : 0 }, present ? transition('backdrop') : t),
    ];
    void running[0]!.then(() => {
      if (!live) return;
      moving.current = false;
      if (!present) return remove();
      // Details may load and change the height, so the clip must not outlive the animation.
      el.style.clipPath = ''; el.style.transform = '';
    });
    // Stopping keeps the current pose, which the opposite transition then starts from.
    return () => { live = false; running.forEach((a) => a.stop()); };
  }, [present, remove, dialog, media, backdrop]);
  return present;
}
