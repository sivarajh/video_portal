import { useEffect, useSyncExternalStore } from 'react';
import { previewManager } from './PreviewPlaybackManager';

export const usePreviewSnapshot = () => useSyncExternalStore(previewManager.subscribe, previewManager.getSnapshot);

/** Pauses the hero and closes any preview while `active`. */
export function usePreviewHold(owner: string, active = true) {
  useEffect(() => (active ? previewManager.hold(owner) : undefined), [owner, active]);
}
