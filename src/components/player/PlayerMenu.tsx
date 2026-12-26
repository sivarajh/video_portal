import { Check } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { IconButton } from '@/components/common/IconButton';
import { transition } from '@/styles/motion';
import s from './PlayerControls.module.css';

export interface MenuOption<T> { value: T; label: string; hint?: string }
interface Props<T> { id: string; label: string; icon: ReactNode; options: MenuOption<T>[]; value: T; open: boolean; onToggle: (open: boolean) => void; onSelect: (v: T) => void }
/** Single-choice popover shared by speed, captions and quality. */
export function PlayerMenu<T extends string | number | null>({ id, label, icon, options, value, open, onToggle, onSelect }: Props<T>) {
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) onToggle(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, onToggle]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) return;
    e.stopPropagation();
    const items = [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])], i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') { onToggle(false); button.current?.focus(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
  };
  return (
    <div ref={root} className={s.menuRoot} onKeyDown={onKeyDown} onBlur={(e) => { if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) onToggle(false); }}>
      <IconButton ref={button} variant="bare" size="lg" tooltip={open ? false : 'top'} label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={id} onClick={() => onToggle(!open)}>{icon}</IconButton>
      <AnimatePresence>
        {open && (
          <motion.div id={id} role="menu" aria-label={label} className={s.menu} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={transition('menu')}>
            <div className={s.menuTitle} aria-hidden>{label}</div>
            {options.map((o) => (
              <button key={String(o.value)} type="button" role="menuitemradio" aria-checked={o.value === value} onClick={() => { onSelect(o.value); onToggle(false); button.current?.focus(); }}>
                <Check aria-hidden /><span>{o.label}</span>{o.hint && <small>{o.hint}</small>}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
