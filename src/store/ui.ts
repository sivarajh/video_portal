import { create } from 'zustand';
import type { Video } from '@/models';

export interface Toast { id: number; message: string; tone: 'info' | 'error' }
interface UiState {
  toasts: Toast[];
  /** One audio switch for hero, card and modal previews. Starts muted, as browsers require. */
  previewMuted: boolean;
  /** Element the details modal grew out of: animation origin and focus target on close. */
  modalOrigin: HTMLElement | null;
  /** Where that element (or its expanded preview) was on screen when the modal opened. */
  modalOriginRect: DOMRect | null;
  /** The already-loaded title, so the modal can paint before its details arrive. */
  modalSeed: Video | null;
  /** The preview's picture at that moment, shown until the modal's own video takes over. */
  modalFrame: HTMLCanvasElement | null;
  setPreviewMuted(m: boolean): void;
  openFrom(seed: Video | null, el: HTMLElement | null, rect: DOMRect | null, frame: HTMLCanvasElement | null): void;
  dismissToast(id: number): void;
}
export const useUi = create<UiState>((set) => ({
  toasts: [], previewMuted: true, modalOrigin: null, modalOriginRect: null, modalSeed: null, modalFrame: null,
  setPreviewMuted: (previewMuted) => set({ previewMuted }),
  openFrom: (modalSeed, modalOrigin, modalOriginRect, modalFrame) => set({ modalSeed, modalOrigin, modalOriginRect, modalFrame }),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
let next = 1;
export function toast(message: string, tone: Toast['tone'] = 'info') {
  const id = next++;
  useUi.setState((s) => ({ toasts: [...s.toasts.slice(-1), { id, message, tone }] }));
  setTimeout(() => useUi.getState().dismissToast(id), tone === 'error' ? 6000 : 2600);
}
