import { createContext, useContext } from 'react';
import { config } from '@/app/config';
import type { Services } from './contracts';

/** The only place that chooses an implementation. The unused one is never downloaded. */
export async function loadServices(): Promise<Services> {
  if (config.apiMode === 'http') return (await import('./http')).createHttpServices(config.apiBaseUrl);
  return (await import('@/mocks')).createMockServices();
}

export const ServicesContext = createContext<Services | null>(null);
export function useServices(): Services {
  const s = useContext(ServicesContext);
  if (!s) throw new Error('useServices must be used inside <Providers>');
  return s;
}
export * from './contracts';
