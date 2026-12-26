/** Mirrors the media queries used in CSS Modules (custom properties cannot be used in @media). */
export const breakpoints = { tablet: 768, laptop: 992, desktop: 1200, wide: 1440, ultra: 1920 } as const;
export const media = {
  mobile: `(max-width: ${breakpoints.tablet - 0.02}px)`,
  hover: '(hover: hover) and (pointer: fine)',
} as const;
