import type { AuditEvent } from '@/models';
import { ServiceError, type ServiceErrorCode, type Services } from '../contracts';

const codeFor = (status: number): ServiceErrorCode =>
  status === 401 ? 'unauthenticated' : status === 403 ? 'forbidden' : status === 404 ? 'not-found' : status === 410 ? 'expired' : 'unavailable';

/**
 * REST implementation of the service contracts. Paths are documented in docs/API.md.
 * Authentication is the existing SSO session cookie: no token is ever held in JavaScript.
 */
export function createHttpServices(baseUrl: string): Services {
  async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    let res: Response;
    try {
      res = await fetch(baseUrl + path, {
        method, signal, credentials: 'include',
        headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (e) {
      if (signal?.aborted) throw e;
      throw new ServiceError('unavailable', 'The service could not be reached.');
    }
    if (!res.ok) throw new ServiceError(codeFor(res.status), `${method} ${path} failed with ${res.status}`);
    return (res.status === 204 ? undefined : await res.json()) as T;
  }
  const get = <T>(path: string, o?: { signal?: AbortSignal }) => request<T>('GET', path, undefined, o?.signal);
  const id = encodeURIComponent;
  const query = (q: object) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(q)) if (v !== undefined) p.set(k, String(v));
    return p.size ? `?${p}` : '';
  };

  let pending: AuditEvent[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const beacon = (path: string, payload: unknown) =>
    navigator.sendBeacon?.(baseUrl + path, new Blob([JSON.stringify(payload)], { type: 'application/json' })) ?? false;
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    if (pending.length && beacon('/audit-events', { events: pending })) pending = [];
  };
  addEventListener('pagehide', flush);

  return {
    session: {
      getSession: (o) => get('/session', o),
      getNotifications: (o) => get('/notifications', o),
      markNotificationsRead: (ids) => request('POST', '/notifications/read', { ids }),
    },
    catalog: {
      getVideos: (q, o) => get(`/videos${query(q)}`, o),
      getVideosByIds: (ids, o) => (ids.length ? get(`/videos/batch${query({ ids: ids.join(',') })}`, o) : Promise.resolve([])),
      getCategories: (o) => get('/categories', o),
      getLearningPaths: (o) => get('/learning-paths', o),
    },
    featured: { getFeatured: (o) => get('/featured', o) },
    recommendations: { getHomeRails: (o) => get('/rails', o), getRail: (r, o) => get(`/rails/${id(r)}`, o) },
    search: { search: (q, o) => get(`/search${query({ q })}`, o) },
    details: { getDetails: (v, o) => get(`/videos/${id(v)}`, o) },
    history: {
      getHistory: (o) => get('/me/history', o),
      saveProgress: (u) => request('PUT', `/me/history/${id(u.videoId)}`, u),
      saveProgressOnExit: (u) => beacon(`/me/history/${id(u.videoId)}`, u),
      remove: (v) => request('DELETE', `/me/history/${id(v)}`),
    },
    watchlist: {
      getWatchlist: (o) => get('/me/watchlist', o),
      add: (v) => request('PUT', `/me/watchlist/${id(v)}`),
      remove: (v) => request('DELETE', `/me/watchlist/${id(v)}`),
    },
    playback: { authorize: (v, o) => request('POST', `/videos/${id(v)}/playback-grants`, undefined, o?.signal) },
    preferences: { getPreferences: (o) => get('/me/preferences', o), updatePreferences: (p) => request('PATCH', '/me/preferences', p) },
    telemetry: {
      audit(event) {
        pending.push(event);
        timer ??= setTimeout(flush, 5000);
      },
    },
  };
}
