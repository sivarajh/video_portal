import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { Video } from '@/models';
import { createMockServices } from '@/mocks';
import { ServicesContext, type Services } from '@/services';

export const video = (id: string, over: Partial<Video> = {}): Video => ({
  id, title: `Title ${id}`, description: 'A film.', thumbnailUrl: `/t/${id}.webp`, previewUrl: `/p/${id}.mp4`, durationSeconds: 1800,
  categories: ['Leadership and Strategy'], tags: ['Practical'], publishedAt: '2020-01-01T00:00:00Z', ...over,
});
/** Real mock services with no latency, and any method replaced. */
export function testServices(over: { [K in keyof Services]?: Partial<Services[K]> } = {}): Services {
  localStorage.setItem('kinora.mock.settings', '{"latency":0}');
  const base = createMockServices();
  for (const k of Object.keys(over) as Array<keyof Services>) Object.assign(base[k], over[k]);
  return base;
}
export function wrapper(services: Services) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => <ServicesContext value={services}><QueryClientProvider client={client}>{children}</QueryClientProvider></ServicesContext>;
  return { Wrapper, client };
}
