import type { ReactNode } from 'react';
import { cx } from '@/utils';
import { Button } from './Button';
import s from './Notice.module.css';

/** Empty and error states. */
export function Notice({ title, children, onRetry, action, compact }: { title: string; children?: ReactNode; onRetry?: () => void; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cx(s.root, compact && s.compact)} role={onRetry ? 'alert' : undefined}>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
      {action}
    </div>
  );
}
