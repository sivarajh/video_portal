import { RailSkeleton } from '@/components/catalog/CardSkeleton';
import { Skeleton } from '@/components/common/Skeleton';
import h from './Header.module.css';

/** First paint for a deep link while its route chunk downloads. */
export function BootSkeleton() {
  return (
    <div aria-busy="true">
      <div className={h.header}><Skeleton style={{ width: 84, height: 26 }} /><Skeleton style={{ width: 'min(46vw, 520px)', height: 14 }} /><Skeleton style={{ width: 32, height: 32, marginLeft: 'auto' }} /></div>
      <div style={{ paddingTop: 'calc(var(--header-height) + 40px)' }}>{[0, 1, 2].map((i) => <RailSkeleton key={i} />)}</div>
    </div>
  );
}
