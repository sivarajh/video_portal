import { createBrowserRouter, type RouteObject } from 'react-router';
import { BootSkeleton } from '@/components/navigation/BootSkeleton';
import { AppLayout } from '@/layouts/AppLayout';
import { PlayerLayout } from '@/layouts/PlayerLayout';
import { HomePage } from '@/pages/HomePage';
import { RouteError } from '@/pages/RouteError';

const pages = {
  browse: () => import('@/pages/BrowsePage'),
  categories: () => import('@/pages/CategoriesPage'),
  myList: () => import('@/pages/MyListPage'),
  continueWatching: () => import('@/pages/ContinueWatchingPage'),
  learningPaths: () => import('@/pages/LearningPathsPage'),
  search: () => import('@/pages/SearchPage'),
};
/** Fetches the browsing pages once the first one has settled, so moving between them never shows an empty screen. */
export function preloadPages() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  setTimeout(() => { for (const load of Object.values(pages)) load().catch(() => undefined); }, 2500);
}

/** Home ships in the entry chunk for a fast first paint; everything else loads on demand. */
export const routes: RouteObject[] = [
  {
    element: <AppLayout />, errorElement: <RouteError />, HydrateFallback: BootSkeleton,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'browse', lazy: async () => ({ Component: (await pages.browse()).BrowsePage }) },
      { path: 'categories', lazy: async () => ({ Component: (await pages.categories()).CategoriesPage }) },
      { path: 'my-list', lazy: async () => ({ Component: (await pages.myList()).MyListPage }) },
      { path: 'continue-watching', lazy: async () => ({ Component: (await pages.continueWatching()).ContinueWatchingPage }) },
      { path: 'learning-paths', lazy: async () => ({ Component: (await pages.learningPaths()).LearningPathsPage }) },
      { path: 'search', lazy: async () => ({ Component: (await pages.search()).SearchPage }) },
      { path: '*', lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).NotFoundPage }) },
    ],
  },
  { path: 'watch/:id', element: <PlayerLayout />, errorElement: <RouteError />, HydrateFallback: () => null, children: [{ index: true, lazy: async () => ({ Component: (await import('@/pages/WatchPage')).WatchPage }) }] },
];
export const router = createBrowserRouter(routes);
