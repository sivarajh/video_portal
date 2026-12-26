import { config } from '@/app/config';
import type { AuditEvent, ContentRail, Notification, RailDescriptor, Session, Video } from '@/models';
import { ServiceError, type Services } from '@/services/contracts';
import { buildCatalog, chaptersFor, hash, resourcesFor } from './catalog';
import { CATEGORY, featuredIds, slug } from './data/titles';
import { paths } from './data/paths';
import { createDb } from './db';
import { mockSettings, respond } from './network';
import { createGrant } from './streaming';

const tenants = {
  kinora: { id: 'kinora', productName: 'Kinora', accentColor: '#e50914' },
  northwind: { id: 'northwind', productName: 'Northwind', accentColor: '#0f7bd8' },
};

/** In-browser implementation of the service contracts, standing in for the portal API. */
export function createMockServices(): Services {
  const user = { id: 'u-1', name: 'Alex Morgan', email: 'alex.morgan@example.com', initials: 'AM', roles: ['employee', 'people-manager'] };
  const cat = buildCatalog({ roles: user.roles, size: Number(import.meta.env.VITE_MOCK_CATALOG_SIZE) || 0 });
  const all = cat.videos;
  const byId = (id: string) => cat.entries.get(id)?.video;
  const pick = (ids: string[]) => ids.flatMap((id) => byId(id) ?? []);
  const db = createDb((id) => byId(id)?.durationSeconds);
  const audit: AuditEvent[] = [];
  const shuffled = (salt: string) => [...all.slice(0, 200)].sort((a, b) => hash(salt + a.id) - hash(salt + b.id));
  const newest = () => [...all].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const inCategory = (name: string) => all.filter((v) => v.categories.includes(name));
  const find = (id: string) => {
    if (cat.denied.has(id)) throw new ServiceError('forbidden', 'Your role does not include this title.');
    const e = cat.entries.get(id);
    if (!e) throw new ServiceError('not-found', 'This title is not in the catalogue.');
    if (e.video.expiresAt && Date.parse(e.video.expiresAt) < Date.now()) throw new ServiceError('expired', 'This title is no longer available.');
    return e;
  };
  const recentHistory = () => Object.values(db.read().history).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const because = () => byId(recentHistory().find((h) => !h.completed)?.videoId ?? '') ?? all[0]!;
  const category = (name: string): RailDescriptor => ({ id: `category:${slug(name)}`, title: name, type: 'category', exploreHref: `/browse?category=${slug(name)}` });

  const rails = (): RailDescriptor[] => [
    { id: 'continue-watching', title: 'Continue Watching', type: 'continue-watching', exploreHref: '/continue-watching' },
    { id: 'recommended', title: 'Recommended for You', type: 'recommended' },
    { id: 'trending', title: 'Trending Now', type: 'trending' },
    { id: 'required', title: 'Required Training', type: 'required', exploreHref: '/learning-paths' },
    { id: 'recent', title: 'Recently Added', type: 'recent', exploreHref: '/browse?sort=newest' },
    category(CATEGORY.ai),
    { id: 'because', title: `Because You Watched ${because().title}`, type: 'because-you-watched' },
    category(CATEGORY.lead),
    { id: 'watchlist', title: 'My List', type: 'watchlist', exploreHref: '/my-list' },
    category(CATEGORY.bank),
    { id: 'popular', title: 'Popular This Week', type: 'popular' },
    category(CATEGORY.tech),
    { id: 'learning-paths', title: 'Learning Paths', type: 'learning-paths', exploreHref: '/learning-paths' },
  ];
  const similar = (v: Video, n: number) => all.filter((o) => o.id !== v.id)
    .map((o) => ({ o, s: o.categories.filter((c) => v.categories.includes(c)).length * 2 + o.tags.filter((t) => v.tags.includes(t)).length * 3 + (o.speaker === v.speaker ? 2 : 0) + (hash(o.id + v.id) % 10) / 10 }))
    .sort((a, b) => b.s - a.s).slice(0, n).map(({ o }) => o);
  const railVideos = (id: string): Video[] => {
    switch (id) {
      case 'continue-watching': return pick(recentHistory().filter((h) => !h.completed).map((h) => h.videoId));
      case 'recommended': return shuffled('rec').slice(0, 18);
      case 'trending': return shuffled('trend').slice(0, 18);
      case 'popular': return shuffled('pop').slice(0, 18);
      case 'recent': return newest().slice(0, 18);
      case 'required': return all.filter((v) => v.isRequired).sort((a, b) => (a.assignment?.dueAt ?? '9').localeCompare(b.assignment?.dueAt ?? '9')).slice(0, 18);
      case 'watchlist': return pick([...db.read().watchlist].reverse());
      case 'because': return similar(because(), 16);
      case 'learning-paths': return pick(paths.slice(1).flatMap((p) => p.ids.slice(0, 4)));
      default: {
        const name = Object.values(CATEGORY).find((n) => `category:${slug(n)}` === id);
        if (!name) throw new ServiceError('not-found', 'Unknown rail');
        return inCategory(name).slice(0, 24);
      }
    }
  };

  const session = (): Session => ({
    user, tenant: tenants[(import.meta.env.VITE_MOCK_TENANT as keyof typeof tenants) ?? 'kinora'] ?? tenants.kinora,
    features: { hoverPreviews: true, heroAutoplay: true, learningPaths: true, pictureInPicture: true },
  });
  const notifications = (): Notification[] => {
    const ago = (h: number) => new Date(Date.now() - h * 3.6e6).toISOString();
    const read = db.read().readNotifications;
    return ([
      { id: 'n1', kind: 'assignment', title: 'The Phish is due in 4 days', body: 'Assigned by People and Compliance', createdAt: ago(2), videoId: 'the-phish' },
      { id: 'n2', kind: 'new', title: 'New: Learning Machines', body: 'Dr. Yara Mansour on how modern AI works', createdAt: ago(22), videoId: 'learning-machines' },
      { id: 'n3', kind: 'expiring', title: 'Old Growth leaves in 5 days', body: 'It is on your list', createdAt: ago(49), videoId: 'old-growth' },
    ] as const).map((n) => ({ ...n, read: read.includes(n.id) }));
  };

  return {
    session: {
      getSession: (o) => respond('session.get', session, o?.signal),
      getNotifications: (o) => respond('session.notifications', notifications, o?.signal),
      markNotificationsRead: (ids) => respond('session.markRead', () => db.mutate((d) => { d.readNotifications = [...new Set([...d.readNotifications, ...ids])]; })),
    },
    catalog: {
      getVideos: (q, o) => respond('catalog.videos', () => {
        const name = Object.values(CATEGORY).find((n) => slug(n) === q.category);
        const list = [...(q.category ? (name ? inCategory(name) : []) : all)];
        if (q.sort === 'newest') list.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
        else if (q.sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
        else if (q.sort === 'shortest') list.sort((a, b) => a.durationSeconds - b.durationSeconds);
        else list.sort((a, b) => hash('browse' + a.id) - hash('browse' + b.id));
        const start = Number(q.cursor ?? 0), limit = q.limit ?? 40;
        return { items: list.slice(start, start + limit), total: list.length, nextCursor: start + limit < list.length ? String(start + limit) : undefined };
      }, o?.signal),
      getVideosByIds: (ids, o) => respond('catalog.byIds', () => pick(ids), o?.signal),
      getCategories: (o) => respond('catalog.categories', () => Object.values(CATEGORY).map((name) => {
        const vs = inCategory(name), cover = vs.filter((v) => v.categories[0] === name)[3]!;
        return { id: slug(name), name, count: vs.length, imageUrl: cover.thumbnailUrl, placeholder: cover.placeholder };
      }), o?.signal),
      getLearningPaths: (o) => respond('catalog.paths', () => paths.map((p) => ({
        id: p.id, title: p.title, description: p.description, videos: pick(p.ids),
        assignment: p.dueInDays ? { dueAt: new Date(Date.now() + p.dueInDays * 864e5).toISOString(), assignedBy: 'People and Compliance' } : undefined,
      })), o?.signal),
    },
    featured: { getFeatured: (o) => respond('featured.get', () => pick(featuredIds), o?.signal) },
    recommendations: {
      getHomeRails: (o) => respond('recommendations.rails', rails, o?.signal),
      getRail: (id, o) => respond('recommendations.rail', (): ContentRail => {
        const d = rails().find((r) => r.id === id);
        if (!d) throw new ServiceError('not-found', 'Unknown rail');
        return { ...d, videos: railVideos(id) };
      }, o?.signal),
    },
    search: {
      search: (query, o) => respond('search.search', () => {
        const words = query.toLowerCase().split(/\s+/).filter(Boolean);
        const starts = (text: string, w: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).some((t) => t.startsWith(w));
        return all.map((v) => {
          let s = 0;
          for (const w of words) {
            const hit = (starts(v.title, w) ? 10 : 0) + (v.tags.some((t) => starts(t, w)) ? 5 : 0) + (starts(v.speaker ?? '', w) ? 6 : 0)
              + (v.categories.some((c) => starts(c, w)) ? 4 : 0) + (starts(v.description, w) ? 2 : 0);
            if (!hit) return { v, s: 0 };
            s += hit;
          }
          return { v, s };
        }).filter((r) => r.s > 0).sort((a, b) => b.s - a.s).slice(0, config.search.maxResults).map((r) => r.v);
      }, o?.signal),
    },
    details: {
      getDetails: (id, o) => respond('details.get', () => {
        const e = find(id);
        const p = paths.find((x) => x.ids.includes(id));
        return { ...e.video, chapters: chaptersFor(e), resources: resourcesFor(e), related: similar(e.video, 9), series: p && { id: p.id, title: p.title, episodes: pick(p.ids) } };
      }, o?.signal),
    },
    history: {
      getHistory: (o) => respond('history.get', () => db.read().history, o?.signal),
      saveProgress: (u) => respond('history.save', () => db.applyProgress(u)),
      saveProgressOnExit: (u) => { if (mockSettings().fail?.includes('history.save')) return false; db.applyProgress(u); return true; },
      remove: (id) => respond('history.remove', () => db.mutate((d) => { delete d.history[id]; })),
    },
    watchlist: {
      getWatchlist: (o) => respond('watchlist.get', () => db.read().watchlist, o?.signal),
      add: (id) => respond('watchlist.add', () => db.mutate((d) => { if (!d.watchlist.includes(id)) d.watchlist.push(id); })),
      remove: (id) => respond('watchlist.remove', () => db.mutate((d) => { d.watchlist = d.watchlist.filter((x) => x !== id); })),
    },
    playback: { authorize: (id, o) => respond('playback.authorize', () => createGrant(find(id)), o?.signal) },
    preferences: {
      getPreferences: (o) => respond('preferences.get', () => db.read().preferences, o?.signal),
      updatePreferences: (patch) => respond('preferences.update', () => db.mutate((d) => (d.preferences = { ...d.preferences, ...patch }))),
    },
    telemetry: { audit: (e) => { audit.push(e); if (audit.length > 200) audit.shift(); } },
  };
}
