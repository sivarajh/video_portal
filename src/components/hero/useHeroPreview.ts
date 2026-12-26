import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { config } from '@/app/config';
import { previewManager } from '@/features/preview/PreviewPlaybackManager';

export type HeroPhase = 'poster' | 'playing' | 'paused' | 'ended' | 'failed';

/**
 * Hero playback: poster → (delay) → muted preview → poster.
 * It runs only while the hero is on screen, the tab is visible and no card preview or modal holds the stage.
 */
export function useHeroPreview(video: RefObject<HTMLVideoElement | null>, { src, autoplay, visible }: { src?: string; autoplay: boolean; visible: boolean }) {
  const [phase, setPhase] = useState<HeroPhase>('poster');
  const [suspended, setSuspended] = useState(false);
  const [tabVisible, setTabVisible] = useState(() => !document.hidden);
  /** Set when the person presses pause or play, which outranks autoplay. */
  const intent = useRef<'play' | 'pause' | null>(null);

  useEffect(() => previewManager.registerHero({ suspend: () => setSuspended(true), resume: () => setSuspended(false) }), []);
  useEffect(() => {
    const on = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  useEffect(() => { intent.current = null; setPhase('poster'); }, [src]);

  const start = useCallback(async () => {
    const el = video.current;
    if (!el || !src) return;
    if (el.getAttribute('src') !== src) el.src = src;
    try { await el.play(); setPhase('playing'); }
    catch (e) { if ((e as Error).name !== 'AbortError') setPhase('failed'); }
  }, [video, src]);

  const allowed = visible && tabVisible && !suspended;
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (!allowed) { el.pause(); return; }
    if (phase === 'ended' || phase === 'failed' || intent.current === 'pause') return;
    if (!autoplay && intent.current !== 'play') return;
    // Resume at once if it was already running; otherwise let the poster settle first.
    if (phase === 'playing') { void start(); return; }
    const t = setTimeout(() => void start(), config.hero.previewDelayMs);
    return () => clearTimeout(t);
  }, [allowed, autoplay, phase, start, video]);

  // Free the decoder when leaving the page.
  useEffect(() => { const el = video.current; return () => { if (el) { el.pause(); el.removeAttribute('src'); el.load(); } }; }, [video]);

  return {
    phase,
    toggle: () => {
      if (phase === 'playing') { intent.current = 'pause'; video.current?.pause(); setPhase('paused'); }
      else { intent.current = 'play'; if (phase === 'ended' && video.current) video.current.currentTime = 0; void start(); }
    },
    onEnded: () => { intent.current = null; setPhase('ended'); },
    onError: () => { if (video.current?.getAttribute('src')) setPhase('failed'); },
  };
}
