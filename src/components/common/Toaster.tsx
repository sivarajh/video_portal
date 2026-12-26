import { AnimatePresence, motion } from 'motion/react';
import { createPortal } from 'react-dom';
import { transition } from '@/styles/motion';
import { useUi } from '@/store/ui';
import { cx } from '@/utils';
import s from './Toaster.module.css';

export function Toaster() {
  const toasts = useUi((u) => u.toasts);
  return createPortal(
    <div className={s.region} role="status" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout className={cx(s.toast, t.tone === 'error' && s.error)} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={transition('menu')}>
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>, document.body);
}
