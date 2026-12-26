import { clamp } from '@/utils';

export interface Rect { left: number; top: number; width: number; height: number }
export type Anchor = 'start' | 'center' | 'end';
export interface PreviewGeometry { left: number; top: number; width: number; anchor: Anchor; /** Transform that places the preview exactly over the card. */ from: { x: number; y: number; scale: number } }

/**
 * Places the expanded preview, in viewport coordinates.
 * First visible card grows right, last grows left, the rest from the centre; never off-screen.
 */
export function computePreviewGeometry(o: {
  card: Rect; viewport: { width: number; height: number }; previewHeight: number; scale: number; gutter: number; safeTop?: number; margin?: number;
}): PreviewGeometry {
  const { card, viewport, previewHeight, gutter, safeTop = 0, margin = 8 } = o;
  const width = Math.min(card.width * o.scale, viewport.width - margin * 2);
  const tolerance = card.width * 0.1;
  const anchor: Anchor = card.left <= gutter + tolerance ? 'start' : card.left + card.width >= viewport.width - gutter - tolerance ? 'end' : 'center';
  const ideal = anchor === 'start' ? card.left : anchor === 'end' ? card.left + card.width - width : card.left + (card.width - width) / 2;
  // A card peeking in from the gutter anchors to the gutter line, not to its own clipped edge.
  const left = clamp(ideal, Math.min(gutter, viewport.width - width - margin), viewport.width - width - Math.min(gutter, margin * 2));
  const top = clamp(card.top + card.height / 2 - previewHeight / 2, safeTop + margin, viewport.height - previewHeight - margin);
  return { left, top, width, anchor, from: { x: card.left - left, y: card.top - top, scale: card.width / width } };
}
