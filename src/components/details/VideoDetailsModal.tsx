import { X } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router';
import type { Video } from '@/models';
import { IconButton } from '@/components/common/IconButton';
import { Notice } from '@/components/common/Notice';
import { previewManager } from '@/features/preview/PreviewPlaybackManager';
import { usePreviewHold } from '@/features/preview/usePreview';
import { useDetails } from '@/features/recommendations/useCatalog';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useCloseDetails } from '@/hooks/useNavigation';
import { ServiceError } from '@/services';
import { useUi } from '@/store/ui';
import { DetailsContent } from './DetailsContent';
import { DetailsHero, DetailsHeroSkeleton } from './DetailsHero';
import { useSharedTransition } from './useSharedTransition';
import s from './VideoDetailsModal.module.css';

/** Mounted once per layout. `?title=<id>` opens it. */
export function VideoDetailsModal() {
  const id = useSearchParams()[0].get('title');
  usePreviewHold('details', !!id);
  return createPortal(<AnimatePresence>{id && <Dialog key="details" id={id} />}</AnimatePresence>, document.body);
}

function Dialog({ id }: { id: string }) {
  const layer = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const close = useCloseDetails();
  const seed = useUi((u) => u.modalSeed);
  const { data, error, refetch } = useDetails(id);
  const video: Video | undefined = data ?? (seed?.id === id ? seed : undefined);
  const present = useSharedTransition({ dialog, media, backdrop });
  useFocusTrap(layer, present);

  // Hand focus back once the trap has released the page.
  useEffect(() => () => {
    const el = useUi.getState().modalOrigin;
    if (el?.isConnected) requestAnimationFrame(() => previewManager.focusQuietly(el));
  }, []);
  useEffect(() => { layer.current?.scrollTo(0, 0); }, [id]);
  useEffect(() => {
    if (!present) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [close, present]);

  return (
    <div ref={layer} className={s.layer} inert={!present} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={backdrop} className={s.backdrop} aria-hidden />
      <div ref={dialog} className={s.dialog} role="dialog" aria-modal="true" aria-label={video?.title ?? 'Title details'} tabIndex={-1} data-autofocus>
        <div className={s.closeRail}><IconButton label="Close" tooltip={false} className={s.close} onClick={close}><X /></IconButton></div>
        <div ref={media} className={s.media} data-details-media>{video ? <DetailsHero key={video.id} video={video} active={present} /> : <DetailsHeroSkeleton />}</div>
        {error
          ? <Notice title={error instanceof ServiceError && error.code !== 'unavailable' ? error.message : 'These details could not be loaded'} onRetry={error instanceof ServiceError && error.code !== 'unavailable' ? undefined : () => void refetch()} />
          : <DetailsContent key={id} video={video} details={data} />}
      </div>
    </div>
  );
}
