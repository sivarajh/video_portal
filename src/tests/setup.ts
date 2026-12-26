import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Browser APIs jsdom does not have.
class Observer { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
class VisibleObserver extends Observer {
  private cb: IntersectionObserverCallback;
  constructor(cb: IntersectionObserverCallback) { super(); this.cb = cb; }
  override observe(...a: unknown[]) { this.cb([{ isIntersecting: true, target: a[0] as Element } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
}
vi.stubGlobal('ResizeObserver', Observer);
vi.stubGlobal('IntersectionObserver', VisibleObserver);
vi.stubGlobal('scrollTo', () => {});
vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('hover: hover') || query.includes('min-width: 1100px'), media: query, addEventListener() {}, removeEventListener() {} }));
Element.prototype.scrollTo = () => {};
HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
HTMLMediaElement.prototype.pause = () => {};
HTMLMediaElement.prototype.load = () => {};
afterEach(() => { cleanup(); localStorage.clear(); });
