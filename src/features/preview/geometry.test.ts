import { describe, expect, it } from 'vitest';
import { computePreviewGeometry } from './geometry';

const viewport = { width: 1440, height: 900 };
const at = (left: number, top = 400, over = {}) => computePreviewGeometry({ card: { left, top, width: 258, height: 145 }, viewport, previewHeight: 370, scale: 1.45, gutter: 57.6, safeTop: 68, ...over });
const inside = (g: ReturnType<typeof at>, v = viewport) => { expect(g.left).toBeGreaterThanOrEqual(0); expect(g.left + g.width).toBeLessThanOrEqual(v.width); };

describe('computePreviewGeometry', () => {
  it('grows the first visible card to the right', () => { const g = at(57.6); expect(g.anchor).toBe('start'); expect(g.left).toBeCloseTo(57.6); });
  it('grows the last visible card to the left', () => { const g = at(1440 - 57.6 - 258); expect(g.anchor).toBe('end'); expect(g.left + g.width).toBeCloseTo(1440 - 57.6); });
  it('grows middle cards from their centre', () => { const g = at(590); expect(g.anchor).toBe('center'); expect(g.left + g.width / 2).toBeCloseTo(590 + 129); });
  it.each([-200, -40, 0, 1300, 1390, 1500])('never leaves the viewport for a card at x=%i', (x) => inside(at(x)));
  it('stays below the header and above the fold', () => {
    expect(at(590, 70).top).toBeGreaterThanOrEqual(76);
    const low = at(590, 860); expect(low.top + 370).toBeLessThanOrEqual(892);
  });
  it('starts exactly over the source card', () => {
    const g = at(590);
    expect(g.left + g.from.x).toBeCloseTo(590); expect(g.top + g.from.y).toBeCloseTo(400); expect(g.width * g.from.scale).toBeCloseTo(258);
  });
  it('fits narrow screens', () => { const v = { width: 375, height: 812 }; inside(at(16, 300, { viewport: v, card: { left: 16, top: 300, width: 320, height: 180 }, gutter: 16 }), v); });
});
