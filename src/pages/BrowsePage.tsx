import { ChevronDown } from 'lucide-react';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import type { SortOrder } from '@/models';
import { Notice } from '@/components/common/Notice';
import { VideoGrid } from '@/components/catalog/VideoGrid';
import { useBrowse, useCategories } from '@/features/recommendations/useCatalog';
import { useInView } from '@/hooks/useInView';
import { PageHead } from './PageHead';
import s from './Pages.module.css';

const sorts: Array<[SortOrder, string]> = [['recommended', 'Suggested for you'], ['newest', 'Newest first'], ['title', 'A to Z'], ['shortest', 'Shortest first']];

export function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? undefined;
  const sort = sorts.find(([k]) => k === params.get('sort'))?.[0] ?? 'recommended';
  const categories = useCategories().data ?? [];
  const q = useBrowse({ category, sort, limit: 42 });
  const [end, nearEnd] = useInView<HTMLDivElement>({ rootMargin: '900px 0px' });
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = q;
  useEffect(() => { if (nearEnd && hasNextPage && !isFetchingNextPage) void fetchNextPage(); }, [nearEnd, hasNextPage, isFetchingNextPage, fetchNextPage]);
  const set = (k: string, v: string) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }); };
  const videos = q.data?.pages.flatMap((p) => p.items) ?? [];
  const total = q.data?.pages[0]?.total;
  const name = categories.find((c) => c.id === category)?.name;
  return (
    <>
      <PageHead title={name ?? 'Browse'} note={total !== undefined ? `${total} titles` : '\u00a0'}>
        <div className={s.filters}>
          <label className={s.select}><span className="sr-only">Category</span>
            <select value={category ?? ''} onChange={(e) => set('category', e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><ChevronDown aria-hidden /></label>
          <label className={s.select}><span className="sr-only">Sort by</span>
            <select value={sort} onChange={(e) => set('sort', e.target.value)}>{sorts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><ChevronDown aria-hidden /></label>
        </div>
      </PageHead>
      {q.isError && !videos.length ? <Notice title="The catalogue could not be loaded" onRetry={() => void q.refetch()} />
        : total === 0 ? <Notice title="No titles here yet">Choose another category to keep exploring.</Notice>
        : <VideoGrid label={name ?? 'All titles'} videos={videos} loadingMore={q.isPending || isFetchingNextPage} footer={<div ref={end} className={s.sentinel} />} />}
    </>
  );
}
