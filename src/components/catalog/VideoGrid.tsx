import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { Video } from '@/models';
import { CardSkeletons } from './CardSkeleton';
import { VideoCard } from './VideoCard';
import s from './VideoGrid.module.css';

/** Responsive grid. Arrow keys move in two dimensions, following the visible columns. */
export function VideoGrid({ videos, variant, loadingMore, label, footer }: { videos: Video[]; variant?: 'default' | 'continue'; loadingMore?: boolean; label: string; footer?: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    const items = [...(ref.current?.querySelectorAll<HTMLElement>('[data-card]') ?? [])];
    const i = items.indexOf(e.target as HTMLElement);
    if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to !== undefined && items[to]) { e.preventDefault(); items[to].focus(); }
  };
  return (
    <>
      <ul ref={ref} className={s.grid} aria-label={label} onKeyDown={onKeyDown}>
        {videos.map((v) => <li key={v.id} className={s.cell}><VideoCard video={v} variant={variant} /></li>)}
      </ul>
      {loadingMore && <div className={s.grid} aria-hidden><CardSkeletons count={12} /></div>}
      {footer}
    </>
  );
}
