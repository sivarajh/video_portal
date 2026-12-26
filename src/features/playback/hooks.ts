import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { WatchHistory } from '@/models';
import { useServices } from '@/services';
import { keys } from '@/services/queryKeys';
import { ProgressTracker } from '../watch-history/progress';
import type { PlayerController, PlayerState } from './PlayerController';

export const PlayerContext = createContext<PlayerController | null>(null);
export function usePlayer() { const c = useContext(PlayerContext); if (!c) throw new Error('Player context missing'); return c; }
export function usePlayerState<T>(select: (s: PlayerState) => T): T { const c = usePlayer(); return useSyncExternalStore(c.subscribe, () => select(c.getState())); }
export function usePlayerTime() { const c = usePlayer(); return useSyncExternalStore(c.subscribeTime, c.getTime); }

/** Saves position on an interval, on pause and seek, at the end, when hidden, and on the way out. */
export function useProgressPersistence(c: PlayerController, videoId: string) {
  const { history, telemetry } = useServices();
  const qc = useQueryClient();
  useEffect(() => {
    const tracker = new ProgressTracker({ videoId, service: history, onSaved: (p) => qc.setQueryData<WatchHistory>(keys.history, (h) => (h ? { ...h, [p.videoId]: p } : h)) });
    const at = () => [c.getTime().current, c.getState().duration] as const;
    let prev = c.getState(), started = false;
    const offTime = c.subscribeTime(() => { if (c.getState().playing) tracker.tick(...at()); });
    const offState = c.subscribe(() => {
      const s = c.getState();
      if (s.playing && !started) { started = true; telemetry.audit({ type: 'playback.started', videoId, at: new Date().toISOString() }); }
      if (prev.playing && !s.playing && s.status === 'ready') void tracker.save('pause', ...at());
      if (s.status === 'ended' && prev.status !== 'ended') { void tracker.save('ended', s.duration, s.duration); telemetry.audit({ type: 'playback.completed', videoId, at: new Date().toISOString() }); }
      if (s.status === 'error' && prev.status !== 'error') telemetry.audit({ type: 'playback.failed', videoId, at: new Date().toISOString() });
      prev = s;
    });
    const exit = (reason: 'hidden' | 'exit') => { if (started && c.getState().status !== 'ended') tracker.saveOnExit(reason, ...at()); };
    const onHide = () => { if (document.hidden) exit('hidden'); };
    const onPageHide = () => exit('exit');
    document.addEventListener('visibilitychange', onHide);
    addEventListener('pagehide', onPageHide);
    return () => {
      exit('exit');
      offTime(); offState();
      document.removeEventListener('visibilitychange', onHide);
      removeEventListener('pagehide', onPageHide);
      for (const k of [keys.history, keys.rails, keys.rail('continue-watching'), keys.rail('because')]) void qc.invalidateQueries({ queryKey: k });
    };
  }, [c, videoId, history, telemetry, qc]);
}

/** Controls show on activity and hide after `ms`, unless something needs them. */
export function useAutoHide(ms: number, pinned: boolean) {
  const [visible, setVisible] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pin = useRef(pinned);
  pin.current = pinned;
  const show = useCallback(() => {
    setVisible(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { if (!pin.current) setVisible(false); }, ms);
  }, [ms]);
  const hide = useCallback(() => { clearTimeout(timer.current); if (!pin.current) setVisible(false); }, []);
  useEffect(() => { show(); return () => clearTimeout(timer.current); }, [show, pinned]);
  return { visible: visible || pinned, show, hide };
}

export function useFullscreen(target: () => HTMLElement | null, video: () => HTMLVideoElement | null) {
  const [active, setActive] = useState(() => !!document.fullscreenElement);
  useEffect(() => { const on = () => setActive(!!document.fullscreenElement); document.addEventListener('fullscreenchange', on); return () => document.removeEventListener('fullscreenchange', on); }, []);
  const toggle = useCallback(() => {
    if (document.fullscreenElement) return void document.exitFullscreen();
    const el = target();
    if (el?.requestFullscreen) void el.requestFullscreen().catch(() => undefined);
    // iPhone only allows the video element itself to go full screen.
    else (video() as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.();
  }, [target, video]);
  return [active, toggle] as const;
}
