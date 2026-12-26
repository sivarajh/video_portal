import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { transition } from '@/styles/motion';
import { cx } from '@/utils';
import s from './Dropdown.module.css';

interface Props {
  trigger: ReactNode; label: string; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; panelClassName?: string; triggerClassName?: string;
  onOpen?: () => void;
}
/** Disclosure panel: closes on outside click, Escape, focus leaving, and navigation. */
export function Dropdown({ trigger, label, children, align = 'right', panelClassName, triggerClassName, onOpen }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const { key } = useLocation();
  useEffect(() => setOpen(false), [key]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div ref={root} className={s.root} onBlur={(e) => { if (e.relatedTarget && !root.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <button ref={button} type="button" className={triggerClassName} aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => { if (!open) onOpen?.(); setOpen(!open); }}>{trigger}</button>
      <AnimatePresence>
        {open && (
          <motion.div id={id} className={cx(s.panel, s[align], panelClassName)} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={transition('menu')}>
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
