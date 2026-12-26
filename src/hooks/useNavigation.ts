import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import type { Video } from '@/models';
import { previewManager } from '@/features/preview/PreviewPlaybackManager';
import { useUi } from '@/store/ui';

/** Details live in `?title=`, so Back closes them and links to them work from any page. */
export function useOpenDetails() {
  const [params, setParams] = useSearchParams();
  const open = params.get('title');
  const { state } = useLocation();
  const pushed = (state as { modal?: boolean } | null)?.modal;
  return useCallback((target: Video | string, origin?: HTMLElement | null, rect?: DOMRect) => {
    const id = typeof target === 'string' ? target : target.id;
    const el = origin ?? null;
    // Inside the modal, keep the first origin: that is where closing returns to.
    const ui = useUi.getState();
    ui.openFrom(typeof target === 'string' ? null : target, open ? ui.modalOrigin : el, rect ?? el?.getBoundingClientRect() ?? null);
    previewManager.closeNow('navigate');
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
export function usePlay() {
  const navigate = useNavigate();
  return useCallback((id: string, at?: number) => {
    previewManager.closeNow('navigate');
    void navigate(`/watch/${encodeURIComponent(id)}${at === undefined ? '' : `?t=${Math.floor(at)}`}`, { state: { fromApp: true } });
  }, [navigate]);
}
