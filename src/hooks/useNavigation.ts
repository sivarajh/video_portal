import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import type { Video } from '@/models';
import { bridging, startBridge } from '@/features/preview/bridge';
import { previewManager } from '@/features/preview/PreviewPlaybackManager';
import { useUi } from '@/store/ui';

/** Details live in `?title=`, so Back closes them and links to them work from any page. */
export function useOpenDetails() {
  const [params, setParams] = useSearchParams();
  const open = params.get('title');
  const { state } = useLocation();
  const pushed = (state as { modal?: boolean } | null)?.modal;
  return useCallback((target: Video | string, origin?: HTMLElement | null, rect?: DOMRect, frame?: HTMLCanvasElement | null) => {
    const id = typeof target === 'string' ? target : target.id;
    const el = origin ?? null;
    // Inside the modal, keep the first origin: that is where closing returns to.
    const ui = useUi.getState();
    ui.openFrom(typeof target === 'string' ? null : target, open ? ui.modalOrigin : el, rect ?? el?.getBoundingClientRect() ?? null, frame ?? null);
    // The modal closes any open preview as it mounts, so the page never shows through between the two.
    const next = new URLSearchParams(params);
    next.set('title', id);
    // Moving between titles inside the modal replaces, so one Back always closes it.
    setParams(next, { replace: !!open, state: { modal: open ? pushed : true } });
  }, [params, setParams, open, pushed]);
}
export function useCloseDetails() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [params, setParams] = useSearchParams();
  return useCallback(() => {
    if ((state as { modal?: boolean } | null)?.modal) return void navigate(-1);
    const next = new URLSearchParams(params);
    next.delete('title');
    setParams(next, { replace: true });
  }, [navigate, state, params, setParams]);
}
export interface WatchState { fromApp?: boolean; preview?: { id: string; seconds: number } }
/**
 * `surface` is the tile or hero being played from. Its picture grows into the player, and a preview running
 * there carries on from the same moment. Saved progress still wins; the watch page decides.
 */
export function usePlay() {
  const navigate = useNavigate();
  return useCallback((video: string | Video, at?: number, surface?: Element | null) => {
    const v = typeof video === 'string' ? null : video, id = v?.id ?? (video as string);
    const seen = surface && at === undefined && v?.previewStartSeconds !== undefined ? previewManager.positionOf(id) : 0;
    const go = () => {
      previewManager.closeNow('navigate');
      const state: WatchState = { fromApp: true, preview: seen ? { id, seconds: v!.previewStartSeconds! + seen } : undefined };
      void navigate(`/watch/${encodeURIComponent(id)}${at === undefined ? '' : `?t=${Math.floor(at)}`}`, { state });
    };
    if (surface && bridging()) return; // a second click while the first is still opening
    const wait = surface ? startBridge(surface) : 0;
    if (!wait) return go();
    surface!.querySelector('video')?.pause();
    setTimeout(go, wait);
  }, [navigate]);
}
