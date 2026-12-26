import type { Chapter, Resource, Video } from '@/models';
import { featuredIds, titles, slug, REEL_SEGMENT_SECONDS, reelScenes, type TitleSeed } from './data/titles';
import { assignedIds, dashIds, expiring, requiredIds, restricted } from './data/paths';
import placeholders from './data/placeholders.json';

const DAY = 86_400_000;
const M = '/media';
const blur = placeholders as Record<string, string>;
export const hash = (s: string) => [...s].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);

export interface CatalogEntry { video: Video; seed: TitleSeed; segments: number }

function toEntry(t: TitleSeed, now: number, variant = 0): CatalogEntry {
  const id = variant ? `${t.id}-${variant}` : t.id;
  const segments = dashIds.has(t.id) ? reelScenes.length : Math.round((t.minutes * 60) / REEL_SEGMENT_SECONDS);
  const featured = featuredIds.includes(t.id);
  const heroes = featured ? [1280, 1920].map((width) => ({ width, url: `${M}/heroes/${t.id}-${width}.webp` })) : undefined;
  const due = assignedIds[id];
  return {
    seed: t, segments,
    video: {
      id, title: variant ? `${t.title} ${variant + 1}` : t.title, description: t.description,
      thumbnailUrl: `${M}/stills/${t.id}-640.webp`,
      thumbnailSources: [320, 640, 1280].map((width) => ({ width, url: `${M}/stills/${t.id}-${width}.webp` })),
      placeholder: blur[t.id],
      heroImageUrl: heroes?.[1]?.url ?? `${M}/stills/${t.id}-1280.webp`, heroImageSources: heroes, heroFocus: '70% 50%',
      previewUrl: `${M}/clips/${t.id}.mp4`, previewStartSeconds: 0, heroPreviewUrl: featured ? `${M}/heroes/${t.id}.mp4` : undefined,
      durationSeconds: Math.round(segments * REEL_SEGMENT_SECONDS), categories: t.categories, tags: t.tags,
      publishedAt: new Date(now - (t.daysAgo + variant * 3) * DAY).toISOString(),
      expiresAt: expiring[id] ? new Date(now + expiring[id] * DAY).toISOString() : undefined,
      speaker: t.speaker, speakerRole: t.role, isRequired: requiredIds.has(id) || undefined,
      assignment: due ? { dueAt: new Date(now + due * DAY).toISOString(), assignedBy: 'People and Compliance' } : undefined,
    },
  };
}

export function buildCatalog({ roles, size = 0, now = Date.now() }: { roles: string[]; size?: number; now?: number }) {
  const entries = new Map<string, CatalogEntry>();
  const denied = new Set<string>();
  for (const t of titles) {
    const role = restricted[t.id];
    if (role && !roles.includes(role)) denied.add(t.id);
    else entries.set(t.id, toEntry(t, now));
  }
  const base = [...entries.values()];
  for (let v = 1; entries.size < size; v++) for (const e of base) {
    if (entries.size >= size) break;
    entries.set(`${e.seed.id}-${v}`, toEntry(e.seed, now, v));
  }
  return { entries, denied, videos: [...entries.values()].map((e) => e.video), categoryId: slug };
}

const chapterNames = [
  ['Opening', 'The brief', 'What we got wrong', 'Turning point', 'In practice', 'What stays with you'],
  ['Cold open', 'Setting the scene', 'The first test', 'Second thoughts', 'The hard part', 'Looking back'],
  ['Introduction', 'Three questions', 'On the ground', 'The trade-off', 'Doing it well', 'Your next step'],
];
export function chaptersFor(e: CatalogEntry): Chapter[] {
  const names = chapterNames[hash(e.video.id) % chapterNames.length]!;
  const d = e.video.durationSeconds;
  const marks = [0, 0.09, 0.27, 0.48, 0.69, 0.88];
  return names.map((title, i) => ({ id: `${e.video.id}-c${i + 1}`, title, startSeconds: Math.round(d * (marks[i]! + (i ? (hash(title + e.video.id) % 40) / 1000 : 0))) }));
}
export function resourcesFor(e: CatalogEntry): Resource[] {
  const r: Resource[] = [{ id: 'guide', title: 'Discussion guide', kind: 'pdf', url: '/media/resources/discussion-guide.txt', sizeLabel: '2 pages' }];
  if (e.video.tags.includes('Practical')) r.push({ id: 'sheet', title: 'Practice worksheet', kind: 'worksheet', url: '/media/resources/worksheet.txt', sizeLabel: '1 page' });
  return e.video.isRequired || e.video.tags.includes('Practical') ? r : [];
}
