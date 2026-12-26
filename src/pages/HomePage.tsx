import { HeroBanner, HeroSkeleton } from '@/components/hero/HeroBanner';
import { LazyRail } from '@/components/catalog/ContentRail';
import { RailSkeleton } from '@/components/catalog/CardSkeleton';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { Notice } from '@/components/common/Notice';
import { useSession } from '@/features/session/useSession';
import { useFeatured, useHomeRails } from '@/features/recommendations/useCatalog';
import s from './Pages.module.css';

export function HomePage() {
  const featured = useFeatured();
  const rails = useHomeRails();
  const paths = useSession().data?.features.learningPaths !== false;
  const hero = featured.data?.length ? featured.data : null;
  return (
    <>
      {hero ? <ErrorBoundary><HeroBanner videos={hero} /></ErrorBoundary> : featured.isPending ? <HeroSkeleton /> : <div className={s.noHero} />}
      <div className={hero || featured.isPending ? s.rails : undefined}>
        {rails.isError ? <Notice title="Your home page could not be loaded" onRetry={() => void rails.refetch()}>Check your connection, then try again.</Notice>
          : !rails.data ? Array.from({ length: 4 }, (_, i) => <RailSkeleton key={i} tall={i === 0} />)
          : rails.data.filter((r) => paths || r.type !== 'learning-paths').map((r, i) => <ErrorBoundary key={r.id} compact><LazyRail rail={r} eager={i < 2} /></ErrorBoundary>)}
      </div>
    </>
  );
}
