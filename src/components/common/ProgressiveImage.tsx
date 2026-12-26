import { useState, type CSSProperties } from 'react';
import type { ImageSource } from '@/models';
import { cx } from '@/utils';
import s from './ProgressiveImage.module.css';

interface Props {
  src: string; sources?: ImageSource[]; sizes?: string; placeholder?: string; alt?: string; className?: string;
  /** Shown when the image cannot be loaded. */
  fallbackText?: string; eager?: boolean; focus?: string;
}
/** Inline blur first, then the real image fades over it. The parent sets the box, so nothing shifts. */
export function ProgressiveImage({ src, sources, sizes, placeholder, alt = '', className, fallbackText, eager, focus }: Props) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading');
  return (
    <div className={cx(s.root, className)} style={{ '--ph': placeholder ? `url("${placeholder}")` : 'none', '--focus': focus ?? '50% 50%' } as CSSProperties}>
      {state === 'error'
        ? <div className={s.fallback}>{fallbackText}</div>
        : <img
            className={cx(s.img, state === 'loaded' && s.loaded)} src={src} alt={alt} sizes={sizes} draggable={false}
            srcSet={sources?.map((x) => `${x.url} ${x.width}w`).join(', ')}
            loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : 'auto'}
            // Cached images can finish before React attaches onLoad.
            ref={(el) => { if (el?.complete && el.naturalWidth) setState('loaded'); }}
            onLoad={() => setState('loaded')} onError={() => setState('error')}
          />}
    </div>
  );
}
