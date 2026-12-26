import type { CatalogQuery } from '@/models';
export const keys = {
  session: ['session'] as const,
  notifications: ['notifications'] as const,
  preferences: ['preferences'] as const,
  featured: ['featured'] as const,
  rails: ['rails'] as const,
  rail: (id: string) => ['rail', id] as const,
  videos: (q: CatalogQuery) => ['videos', q] as const,
  byIds: (ids: string[]) => ['videos', 'ids', ids] as const,
  categories: ['categories'] as const,
  paths: ['paths'] as const,
  details: (id: string) => ['details', id] as const,
  search: (q: string) => ['search', q] as const,
  history: ['history'] as const,
  watchlist: ['watchlist'] as const,
};
