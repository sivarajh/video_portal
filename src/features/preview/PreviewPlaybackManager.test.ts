import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { video } from '@/tests/fixtures';
import { PreviewPlaybackManager, type PreviewState } from './PreviewPlaybackManager';

const card = () => document.body.appendChild(document.createElement('button'));
const fakeVideo = () => {
  const el = document.createElement('video');
  el.play = vi.fn(() => Promise.resolve());
  el.pause = vi.fn();
  el.load = vi.fn();
  return el;
};

describe('PreviewPlaybackManager', () => {
  let m: PreviewPlaybackManager;
  let seen: PreviewState[];
  const state = () => m.getSnapshot().state;
  beforeEach(() => {
    vi.useFakeTimers();
    m = new PreviewPlaybackManager({ openDelayMs: 400, closeDelayMs: 200, expandMs: 300, collapseMs: 220 });
    seen = [];
    m.subscribe(() => { if (seen.at(-1) !== state()) seen.push(state()); });
  });
  afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

  it('remembers how far the last preview got, until another title is previewed', () => {
    const watch = (id: string, seconds: number) => {
      m.openNow(video(id), card(), 'pointer');
      const el = fakeVideo();
      m.attachMedia(el);
      vi.advanceTimersByTime(300);
      Object.defineProperty(el, 'currentTime', { value: seconds });
      expect(m.positionOf(id)).toBe(seconds);
      m.close();
      vi.advanceTimersByTime(300);
    };
    watch('a', 3.2);
    expect(m.positionOf('a')).toBe(3.2);
    expect(m.positionOf('b')).toBe(0);
    watch('b', 1);
    expect(m.positionOf('a')).toBe(0);
  });

  describe('hover intent', () => {
    it('opens only after the pointer rests for the full delay', () => {
      m.enterSource(video('a'), card());
      vi.advanceTimersByTime(399);
      expect(state()).toBe('HOVER_PENDING');
      vi.advanceTimersByTime(1);
      expect(state()).toBe('EXPANDING');
    });
    it('waits for the page to stop scrolling under the pointer', () => {
      const off = m.connect();
      m.enterSource(video('a'), card());
      for (let i = 0; i < 8; i++) { vi.advanceTimersByTime(150); document.dispatchEvent(new Event('scroll')); }
      expect(state()).toBe('HOVER_PENDING');
      vi.advanceTimersByTime(400);
      expect(state()).toBe('EXPANDING');
      off();
    });
    it('ignores a pointer passing through', () => {
      const a = card();
      m.enterSource(video('a'), a);
      vi.advanceTimersByTime(200);
      m.leaveSource(a);
      vi.advanceTimersByTime(2000);
      expect(state()).toBe('IDLE');
      expect(seen).toEqual(['HOVER_PENDING', 'IDLE']);
    });
    it('opens one preview, the last, when sweeping across many cards', () => {
      const cards = Array.from({ length: 8 }, card);
      cards.forEach((c, i) => { m.enterSource(video(`v${i}`), c); vi.advanceTimersByTime(60); if (i < 7) m.leaveSource(c); });
      vi.advanceTimersByTime(400);
      expect(m.getSnapshot().session?.video.id).toBe('v7');
      expect(seen.filter((s) => s === 'EXPANDING')).toHaveLength(1);
    });
    it('does nothing when the card unmounts before the delay ends', () => {
      const a = card();
      m.enterSource(video('a'), a);
      a.remove();
      vi.advanceTimersByTime(400);
      expect(state()).toBe('IDLE');
    });
    it('does not open while disabled', () => {
      m.enabled = false;
      m.enterSource(video('a'), card());
      vi.advanceTimersByTime(1000);
      expect(state()).toBe('IDLE');
    });
  });

  describe('lifecycle', () => {
    it('walks the full state model and releases media at the end', async () => {
      const a = card(), el = fakeVideo();
      m.enterSource(video('a'), a);
      vi.advanceTimersByTime(400);
      m.attachMedia(el);
      // Buffers while it expands; plays only once it has.
      expect(el.getAttribute('src')).not.toBeNull();
      expect(el.play).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(300);
      expect(el.play).toHaveBeenCalledOnce();
      m.leavePreview();
      vi.advanceTimersByTime(200);
      expect(state()).toBe('COLLAPSING');
      expect(el.pause).toHaveBeenCalled();
      expect(el.getAttribute('src')).toBeNull();
      expect(el.load).toHaveBeenCalled();
      vi.advanceTimersByTime(220);
      expect(seen).toEqual(['HOVER_PENDING', 'EXPANDING', 'PREVIEW_READY', 'PLAYING', 'COLLAPSING', 'IDLE']);
    });
    it('stays open while the pointer crosses from card to preview', () => {
      const a = card();
      m.enterSource(video('a'), a);
      vi.advanceTimersByTime(700);
      m.leaveSource(a);
      vi.advanceTimersByTime(150);
      m.enterPreview();
      vi.advanceTimersByTime(5000);
      expect(m.isOpen).toBe(true);
    });
    it.each([['EXPANDING', 450], ['PREVIEW_READY', 700]] as const)('can be dismissed while %s', (expected, wait) => {
      m.autoplay = false;
      m.enterSource(video('a'), card());
      vi.advanceTimersByTime(wait);
      expect(state()).toBe(expected);
      m.close('escape');
      expect(state()).toBe('COLLAPSING');
      vi.advanceTimersByTime(220);
      expect(m.getSnapshot()).toMatchObject({ state: 'IDLE', session: null });
    });
    it('keeps the poster when autoplay is refused', async () => {
      const el = fakeVideo();
      el.play = vi.fn(() => Promise.reject(new DOMException('no', 'NotAllowedError')));
      m.enterSource(video('a'), card());
      vi.advanceTimersByTime(400);
      m.attachMedia(el);
      await vi.advanceTimersByTimeAsync(300);
      expect(m.getSnapshot()).toMatchObject({ state: 'PREVIEW_READY', playbackBlocked: true });
    });
    it('ignores a play() that settles after the preview closed', async () => {
      const el = fakeVideo();
      let resolve = () => {};
      el.play = vi.fn(() => new Promise<void>((r) => { resolve = r; }));
      m.enterSource(video('a'), card());
      vi.advanceTimersByTime(400);
      m.attachMedia(el);
      vi.advanceTimersByTime(300);
      m.closeNow();
      resolve();
      await vi.advanceTimersByTimeAsync(0);
      expect(state()).toBe('IDLE');
    });
  });

  describe('single active preview', () => {
    it('closes the first card before the second opens', async () => {
      const a = card(), b = card(), el = fakeVideo();
      m.enterSource(video('a'), a);
      vi.advanceTimersByTime(400);
      m.attachMedia(el);
      await vi.advanceTimersByTimeAsync(300);
      m.leaveSource(a);
      m.enterSource(video('b'), b);
      await vi.advanceTimersByTimeAsync(400);
      expect(m.getSnapshot().session?.video.id).toBe('b');
      expect(el.getAttribute('src')).toBeNull();
      await vi.advanceTimersByTimeAsync(5000);
      expect(m.getSnapshot().session?.video.id).toBe('b');
    });
    it('returns to HOVER_PENDING when a collapse ends with a neighbour waiting', () => {
      const a = card(), b = card();
      m.enterSource(video('a'), a);
      vi.advanceTimersByTime(700);
      m.leaveSource(a);
      vi.advanceTimersByTime(150);
      m.enterSource(video('b'), b);
      vi.advanceTimersByTime(50 + 220);
      expect(state()).toBe('HOVER_PENDING');
      vi.advanceTimersByTime(130);
      expect(m.getSnapshot().session?.video.id).toBe('b');
    });
  });

  describe('coordination', () => {
    it('suspends the hero while a preview is open and resumes it after', () => {
      const hero = { suspend: vi.fn(), resume: vi.fn() };
      m.registerHero(hero);
      const a = card();
      m.enterSource(video('a'), a);
      expect(hero.suspend).not.toHaveBeenCalled();
      vi.advanceTimersByTime(400);
      expect(hero.suspend).toHaveBeenCalledOnce();
      m.close();
      vi.advanceTimersByTime(220);
      expect(hero.resume).toHaveBeenCalledOnce();
    });
    it('keeps the hero suspended while a modal holds the stage', () => {
      const hero = { suspend: vi.fn(), resume: vi.fn() };
      m.registerHero(hero);
      m.enterSource(video('a'), card());
      vi.advanceTimersByTime(400);
      const release = m.hold('details');
      expect(state()).toBe('IDLE');
      expect(hero.resume).not.toHaveBeenCalled();
      release();
      expect(hero.resume).toHaveBeenCalledOnce();
    });
    it('closes on Escape and when the tab is hidden, and cleans up its listeners', () => {
      const off = m.connect();
      m.enterSource(video('a'), card());
      vi.advanceTimersByTime(700);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(state()).toBe('COLLAPSING');
      vi.advanceTimersByTime(220);
      m.enterSource(video('b'), card());
      vi.advanceTimersByTime(700);
      const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
      document.dispatchEvent(new Event('visibilitychange'));
      expect(state()).toBe('IDLE');
      hidden.mockRestore();
      off();
      expect(vi.getTimerCount()).toBe(0);
    });
    it('returns focus to the card on Escape without reopening it', () => {
      const a = card();
      a.addEventListener('focus', () => m.enterSource(video('a'), a, 'keyboard'));
      m.openNow(video('a'), a, 'keyboard');
      m.close('escape');
      expect(document.activeElement).toBe(a);
      vi.advanceTimersByTime(2000);
      expect(state()).toBe('IDLE');
    });
  });
});
