import { Skeleton } from '@/components/common/Skeleton';
import s from './ContentRail.module.css';
export const CardSkeletons = ({ count = 8 }: { count?: number }) => Array.from({ length: count }, (_, i) => <Skeleton key={i} className={s.cardSkeleton} />);
export function RailSkeleton({ title = true, tall }: { title?: boolean; tall?: boolean }) {
  return (
    <div className={s.rail} aria-hidden>
      {title && <div className={s.head}><Skeleton className={s.titleSkeleton} /></div>}
      <div className={s.scroller} style={{ overflow: 'hidden' }}><CardSkeletons /></div>
      {tall && <div className={s.rowSpace} />}
    </div>
  );
}
