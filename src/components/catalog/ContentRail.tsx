import { ChevronRight } from 'lucide-react';
import { useCallback, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import type { RailDescriptor, Video } from '@/models';
import { Notice } from '@/components/common/Notice';
import { previewManager } from '@/features/preview/PreviewPlaybackManager';
import { useRail } from '@/features/recommendations/useCatalog';
import { useInView } from '@/hooks/useInView';
import { useRailPaging } from '@/hooks/useRailPaging';
import { cx } from '@/utils';
import { RailSkeleton } from './CardSkeleton';
import { RailNavigation } from './RailNavigation';
import { VideoCard } from './VideoCard';
import s from './ContentRail.module.css';

/** A rail that fetches its own videos once it is close to the viewport. */
export function LazyRail({ rail, eager }: { rail: RailDescriptor; eager?: boolean }) {
  const [ref, near] = useInView<HTMLDivElement>({ rootMargin: '500px 0px', once: true });
  const { data, isError, refetch } = useRail(rail.id, eager || near);
  const isContinue = rail.type === 'continue-watching';
  return (
    <div ref={ref} data-rail={rail.id}>
      {isError ? <Notice compact title={`${rail.title} could not be loaded`} onRetry={() => void refetch()} />
        : !data ? <RailSkeleton tall={isContinue} />
        : data.videos.length > 0 && <ContentRail title={rail.title} videos={data.videos} exploreHref={rail.exploreHref} variant={isContinue ? 'continue' : 'default'} eager={eager} />}
    </div>
  );
}

interface Props { title: string; videos: Video[]; exploreHref?: string; variant?: 'default' | 'continue'; eager?: boolean; headingLevel?: 2 | 3 }
export function ContentRail({ title, videos, exploreHref, variant, eager, headingLevel = 2 }: Props) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const nav = useRailPaging(list, videos.length, useCallback(() => previewManager.close('scroll'), []));
  // Roving tabindex: a rail is one Tab stop, arrows move within it.
  const [active, setActive] = useState(0);
  const { reveal } = nav;
  const onKeyDown = useCallback((e: KeyboardEvent<HTMLButtonElement>) => {
    const items = [...(list.current?.querySelectorAll<HTMLElement>('[data-card]') ?? [])];
    const i = items.indexOf(e.currentTarget);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key];
    const el = to === undefined ? undefined : items[to];
    if (!el) return;
    e.preventDefault();
    el.focus({ preventScroll: true });
    reveal(to!);
  }, [reveal]);
  const focusHandlers = useMemo(() => videos.map((_, i) => () => setActive(i)), [videos]);
  const H = `h${headingLevel}` as const;
  const current = Math.min(active, videos.length - 1);
  return (
    <section className={s.rail} aria-labelledby={id}>
      <div className={s.head}>
        <H id={id} className={s.title}>{exploreHref ? <Link to={exploreHref}>{title}{' '}<span className={s.explore}>Explore all<ChevronRight aria-hidden /></span></Link> : title}</H>
        {nav.pages > 1 && <div className={s.pages} aria-hidden>{Array.from({ length: nav.pages }, (_, i) => <span key={i} data-on={i === nav.page} />)}</div>}
      </div>
      <div className={s.viewport}>
        <ul ref={list} className={cx(s.scroller, s.arrive)}>
          {videos.map((v, i) => (
            <li key={v.id} className={s.item}><VideoCard video={v} variant={variant} tabIndex={i === current ? 0 : -1} onKeyDown={onKeyDown} onFocus={focusHandlers[i]} eager={eager && i < 6} /></li>
          ))}
        </ul>
        <RailNavigation title={title} canPrev={nav.canPrev} canNext={nav.canNext} onPrev={nav.goPrev} onNext={nav.goNext} />
      </div>
    </section>
  );
}
