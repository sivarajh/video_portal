import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { cx } from '@/utils';
import s from './IconButton.module.css';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string; children: ReactNode; variant?: 'outline' | 'solid' | 'bare'; size?: 'sm' | 'md' | 'lg'; tooltip?: 'top' | 'bottom' | false; ref?: Ref<HTMLButtonElement>;
}
/** Icon-only button. The label is both the accessible name and the tooltip. */
export function IconButton({ label, children, variant = 'outline', size = 'md', tooltip = 'top', className, ...rest }: Props) {
  return (
    <button type="button" aria-label={label} className={cx(s.root, s[variant], s[size], className)} {...rest}>
      {children}
      {tooltip && <span aria-hidden className={cx(s.tip, s[tooltip])}>{label}</span>}
    </button>
  );
}
