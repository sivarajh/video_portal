import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { Notice } from '@/components/common/Notice';
import { VideoGrid } from '@/components/catalog/VideoGrid';
import { config } from '@/app/config';
import { useRecentSearches, useSearch } from '@/features/search/useSearch';
import { cx } from '@/utils';
import s from './Pages.module.css';

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('q') ?? '';
  const { data, query, isSearching, isError, refetch, enabled } = useSearch(raw);
  const recent = useRecentSearches();
  const settled = enabled && !isSearching && !!data;
  // Remember a search once its results have been on screen for a moment, not every keystroke.
  const { add } = recent;
  useEffect(() => { if (!settled || !data?.length) return; const t = setTimeout(() => add(query), 1200); return () => clearTimeout(t); }, [settled, data, query, add]);
  const short = raw.trim().length < config.search.minLength;
  return (
    <div aria-busy={isSearching}>
      <div className={s.searchHead}><h1 aria-live="polite">
        {short ? 'Keep typing to search titles, people and topics' : settled && data.length ? <>{data.length >= config.search.maxResults && 'Top '}{data.length} {data.length === 1 ? 'result' : 'results'} for <strong>{query}</strong></> : settled ? <>No results for <strong>{query}</strong></> : <>Searching for <strong>{raw.trim()}</strong></>}
      </h1></div>
      {(short || (settled && !data.length)) && recent.items.length > 0 && (
        <div className={s.recent} role="group" aria-label="Recent searches">{recent.items.map((r) => <button key={r} type="button" onClick={() => setParams({ q: r }, { replace: true })}>{r}</button>)}<button type="button" className={s.clearRecent} onClick={recent.clear}>Clear recent</button></div>
      )}
      {short ? null
        : isError ? <Notice title="Search is unavailable" onRetry={() => void refetch()}>Your search is still here. Try again in a moment.</Notice>
        : !data ? <VideoGrid label="Results" videos={[]} loadingMore />
        : data.length ? <div className={cx(s.results, isSearching && s.stale)}><VideoGrid label="Search results" videos={data} /></div>
        : !isSearching && <Notice title="Try a different search">Check the spelling, or search for a topic such as risk, a speaker, or a category.</Notice>}
    </div>
  );
}
