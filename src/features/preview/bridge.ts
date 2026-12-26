import { animate } from 'motion/react';
import { duration, prefersReducedMotion, transition } from '@/styles/motion';

/**
 * Carries the picture from a tile or the details view into the player. The frame on screen when Play is
 * pressed grows to full size, then stays in the player until the stream shows that same moment.
 */
interface Bridge { layer: HTMLElement; frame: HTMLCanvasElement; grown: Promise<unknown>; expiry: ReturnType<typeof setTimeout> }
let bridge: Bridge | null = null;

/** The picture showing in `root` now: the playing video, otherwise its poster. Null when there is nothing to draw. */
export function captureFrame(root: Element): HTMLCanvasElement | null {
  const video = root.querySelector('video'), img = root.querySelector('img');
  const live = video && video.readyState >= 2 && !video.ended && Number(getComputedStyle(video).opacity) > 0.5;
  const [source, w, h] = live ? [video, video.videoWidth, video.videoHeight] : [img, img?.naturalWidth ?? 0, img?.naturalHeight ?? 0];
  if (!source || !w || !h) return null;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0, w, h);
  return canvas;
}

export const bridging = () => bridge !== null;
function clear() {
  if (!bridge) return;
  clearTimeout(bridge.expiry);
  bridge.layer.remove();
  bridge.frame.remove();
  bridge = null;
}

/** Starts growing. Returns how long to wait before changing page, so the change happens behind an opaque backdrop. */
export function startBridge(root: Element): number {
  clear();
  const frame = captureFrame(root), box = root.getBoundingClientRect();
  if (!frame || !box.width) return 0;
  const layer = document.createElement('div'), back = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.dataset.playerBridge = '';
  layer.style.cssText = 'position:fixed;inset:0;z-index:var(--z-bridge);overflow:hidden';
  back.style.cssText = 'position:absolute;inset:0;background:#000';
  const fit = Math.min(innerWidth / frame.width, innerHeight / frame.height), w = frame.width * fit, h = frame.height * fit;
  frame.style.cssText = `position:absolute;left:${(innerWidth - w) / 2}px;top:${(innerHeight - h) / 2}px;width:${w}px;height:${h}px;will-change:transform`;
  layer.append(back, frame);
  document.body.append(layer);

  let grown: Promise<unknown> = Promise.resolve();
  const still = prefersReducedMotion();
  if (!still) {
    // The frame covers the tile exactly at first, with anything the tile crops hidden by the clip.
    const scale = Math.max(box.width / w, box.height / h);
    const x = box.left + box.width / 2 - innerWidth / 2, y = box.top + box.height / 2 - innerHeight / 2;
    const cx = Math.max(0, (w - box.width / scale) / 2), cy = Math.max(0, (h - box.height / scale) / 2);
    animate(back, { opacity: [0, 1] }, { duration: PAGE_CHANGE / 1000, ease: 'easeOut' });
    const a = animate(frame, {
      transform: [`translate(${x}px, ${y}px) scale(${scale})`, 'translate(0px, 0px) scale(1)'],
      clipPath: [`inset(${cy}px ${cx}px ${cy}px ${cx}px round ${8 / scale}px)`, 'inset(0px 0px 0px 0px round 0px)'],
    }, transition('playerOpen', 'standard'));
    grown = a.finished;
  }
  bridge = { layer, frame, grown, expiry: setTimeout(clear, 3000) };
  return still ? 0 : PAGE_CHANGE;
}
/** The page changes under the backdrop as soon as that is opaque; the picture is still growing. */
const PAGE_CHANGE = duration.playerOpen * 0.4;

/** The player takes the frame once it has finished growing, so controls and messages can sit above it. */
export function adoptFrame(host: HTMLElement): boolean {
  const b = bridge;
  if (!b) return false;
  void b.grown.then(() => {
    if (bridge !== b) return;
    if (!host.isConnected) return;
    clearTimeout(b.expiry);
    b.frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain';
    host.append(b.frame);
    b.layer.remove();
  });
  return true;
}
/** Playback shows its own picture now, or the player closed. */
export function dropFrame(host: HTMLElement) { if (bridge && (host.contains(bridge.frame) || !host.isConnected)) clear(); }
