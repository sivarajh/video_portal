/**
 * The motion system. This file is the single source: `applyMotionTokens` publishes the same
 * values as CSS custom properties (--dur-*, --ease-*), so CSS and JS cannot drift apart.
 */
export type Bezier = [number, number, number, number];

export const ease = {
  out: [0, 0, 0.58, 1],
  in: [0.42, 0, 1, 1],
  inOut: [0.42, 0, 0.58, 1],
  /** Entrances that need to feel immediate, then settle. */
  emphasized: [0.2, 0, 0, 1],
  standard: [0.4, 0, 0.2, 1],
} satisfies Record<string, Bezier>;

/** Milliseconds. */
export const duration = {
  button: 150,
  navBackground: 250,
  menu: 180,
  search: 300,
  cardExpand: 300,
  cardCollapse: 220,
  metadata: 180,
  carousel: 500,
  heroCrossfade: 700,
  heroTitle: 600,
  modalOpen: 320,
  playerOpen: 420,
  modalClose: 240,
  backdrop: 250,
  page: 250,
  controls: 200,
  shimmer: 1500,
} as const;

/** Motion-for-React transition from the tokens above. */
export const transition = (d: keyof typeof duration, e: keyof typeof ease = 'out', delay = 0) => ({
  duration: duration[d] / 1000,
  ease: ease[e],
  delay: delay / 1000,
});

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export function motionCssVariables(): Record<string, string> {
  return Object.fromEntries([
    ...Object.entries(duration).map(([k, v]) => [`--dur-${kebab(k)}`, `${v}ms`]),
    ...Object.entries(ease).map(([k, v]) => [`--ease-${kebab(k)}`, `cubic-bezier(${v.join(',')})`]),
  ]);
}

export function applyMotionTokens(root: HTMLElement = document.documentElement) {
  for (const [k, v] of Object.entries(motionCssVariables())) root.style.setProperty(k, v);
}

export const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
