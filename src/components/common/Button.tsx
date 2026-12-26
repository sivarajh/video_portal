import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '@/utils';
import s from './Button.module.css';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'secondary' | 'quiet'; size?: 'md' | 'lg'; icon?: ReactNode }
export function Button({ variant = 'primary', size = 'md', icon, className, children, ...rest }: Props) {
  return <button type="button" className={cx(s.button, s[variant], s[size], className)} {...rest}>{icon}{children}</button>;
}
