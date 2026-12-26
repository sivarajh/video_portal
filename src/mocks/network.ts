import { ServiceError } from '@/services/contracts';

interface MockSettings { latency?: number; fail?: string[]; grantTtlMs?: number }
/**
 * Test hook. For example, in the console:
 *   localStorage['kinora.mock.settings'] = '{"fail":["watchlist.add"],"latency":0}'
 */
export function mockSettings(): MockSettings {
  try { return JSON.parse(localStorage.getItem('kinora.mock.settings') ?? '{}') as MockSettings; } catch { return {}; }
}

/** Simulated round trip: latency, cancellation and injected failures. */
export function respond<T>(name: string, produce: () => T, signal?: AbortSignal): Promise<T> {
  const { latency, fail } = mockSettings();
  return new Promise<T>((resolve, reject) => {
    const abort = () => { clearTimeout(t); reject(signal?.reason ?? new DOMException('Aborted', 'AbortError')); };
    if (signal?.aborted) return reject(signal.reason);
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      if (fail?.includes(name)) return reject(new ServiceError('unavailable', `Injected failure: ${name}`));
      try { resolve(structuredClone(produce())); } catch (e) { reject(e); }
    }, latency ?? 120 + Math.random() * 260);
    signal?.addEventListener('abort', abort, { once: true });
  });
}
