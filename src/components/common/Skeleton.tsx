import type { CSSProperties } from 'react';
import { cx } from '@/utils';
import s from './Skeleton.module.css';
export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden className={cx(s.root, className)} style={style} />;
}
