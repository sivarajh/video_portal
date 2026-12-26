import { createBrowserRouter, type RouteObject } from 'react-router';
import { BootSkeleton } from '@/components/navigation/BootSkeleton';
import { AppLayout } from '@/layouts/AppLayout';
import { PlayerLayout } from '@/layouts/PlayerLayout';
import { HomePage } from '@/pages/HomePage';
import { RouteError } from '@/pages/RouteError';

/** Home ships in the entry chunk for a fast first paint; everything else loads on demand. */
export const routes: RouteObject[] = [
  {
    element: <AppLayout />, errorElement: <RouteError />, HydrateFallback: BootSkeleton,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'browse', lazy: async () => ({ Component: (await import('@/pages/BrowsePage')).BrowsePage }) },
      { path: 'categories', lazy: async () => ({ Component: (await import('@/pages/CategoriesPage')).CategoriesPage }) },
      { path: 'my-list', lazy: async () => ({ Component: (await import('@/pages/MyListPage')).MyListPage }) },
      { path: 'continue-watching', lazy: async () => ({ Component: (await import('@/pages/ContinueWatchingPage')).ContinueWatchingPage }) },
      { path: 'learning-paths', lazy: async () => ({ Component: (await import('@/pages/LearningPathsPage')).LearningPathsPage }) },
      { path: 'search', lazy: async () => ({ Component: (await import('@/pages/SearchPage')).SearchPage }) },
      { path: '*', lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).NotFoundPage }) },
    ],
  },
  { path: 'watch/:id', element: <PlayerLayout />, errorElement: <RouteError />, HydrateFallback: () => null, children: [{ index: true, lazy: async () => ({ Component: (await import('@/pages/WatchPage')).WatchPage }) }] },
];
export const router = createBrowserRouter(routes);
