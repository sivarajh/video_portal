import { motion } from 'motion/react';
import { Outlet } from 'react-router';
import { Toaster } from '@/components/common/Toaster';
import { bridging } from '@/features/preview/bridge';
import { transition } from '@/styles/motion';
import s from './Layouts.module.css';

/** Stays mounted between titles, so full screen survives moving to the next one. */
export function PlayerLayout() {
  return (
    <motion.main id="player-root" className={s.player} initial={bridging() ? false : { opacity: 0, scale: 1.015 }} animate={{ opacity: 1, scale: 1 }} transition={transition('page')}>
      <Outlet /><Toaster />
    </motion.main>
  );
}
