import { motion } from 'motion/react';
import { Suspense } from 'react';
import { Outlet, useLocation, useNavigation } from 'react-router';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { Toaster } from '@/components/common/Toaster';
import { VideoPreviewOverlay } from '@/components/catalog/VideoPreviewOverlay';
import { VideoDetailsModal } from '@/components/details/VideoDetailsModal';
import { Header, MobileTabBar } from '@/components/navigation/Header';
import { useScrollMemory } from '@/hooks/useScrollMemory';
import { transition } from '@/styles/motion';
import s from './Layouts.module.css';

export function AppLayout() {
  const { pathname } = useLocation();
  const busy = useNavigation().state !== 'idle';
  useScrollMemory();
  return (
    <>
      <a href="#main" className={s.skip}>Skip to content</a>
      <Header />
      <motion.main id="main" tabIndex={-1} key={pathname} className={s.main} aria-busy={busy} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={transition('page')}>
        <ErrorBoundary key={pathname}><Suspense><Outlet /></Suspense></ErrorBoundary>
      </motion.main>
      <MobileTabBar />
      <VideoPreviewOverlay />
      <VideoDetailsModal />
      <Toaster />
    </>
  );
}
