import { cx } from '@/utils';
import s from './TitleArt.module.css';

const faces = [s.condensed, s.serif, s.heavy];
/** Each title keeps one typographic treatment everywhere it appears. Decorative: pair it with a real label. */
export function TitleArt({ id, title, size, className }: { id: string; title: string; size: 'card' | 'hero' | 'modal'; className?: string }) {
  const face = faces[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % faces.length];
  return <span className={cx(s.art, face, s[size], title.length > 20 && s.long, className)}>{title}</span>;
}
