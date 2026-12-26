import { Link } from 'react-router';
import { Notice } from '@/components/common/Notice';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { Skeleton } from '@/components/common/Skeleton';
import { useCategories } from '@/features/recommendations/useCatalog';
import { PageHead } from './PageHead';
import s from './Pages.module.css';

export function CategoriesPage() {
  const { data, isError, refetch } = useCategories();
  return (
    <>
      <PageHead title="Categories" />
      {isError ? <Notice title="Categories could not be loaded" onRetry={() => void refetch()} /> : (
        <ul className={s.tiles}>
          {data ? data.map((c) => (
            <li key={c.id}><Link to={`/browse?category=${c.id}`} className={s.tile}><ProgressiveImage src={c.imageUrl} placeholder={c.placeholder} /><span><strong>{c.name}</strong><small>{c.count} titles</small></span></Link></li>
          )) : Array.from({ length: 8 }, (_, i) => <li key={i}><Skeleton className={s.tile} /></li>)}
        </ul>
      )}
    </>
  );
}
