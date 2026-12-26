import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cx } from '@/utils';
import s from './ContentRail.module.css';

interface Props { title: string; canPrev: boolean; canNext: boolean; onPrev: () => void; onNext: () => void }
export function RailNavigation({ title, canPrev, canNext, onPrev, onNext }: Props) {
  return (
    <>
      <button type="button" className={cx(s.arrow, s.prev)} aria-label={`Previous in ${title}`} disabled={!canPrev} onClick={onPrev}><ChevronLeft /></button>
      <button type="button" className={cx(s.arrow, s.next)} aria-label={`Next in ${title}`} disabled={!canNext} onClick={onNext}><ChevronRight /></button>
    </>
  );
}
