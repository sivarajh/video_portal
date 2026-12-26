import { describe, expect, it } from 'vitest';
import { testServices } from '@/tests/fixtures';
import { buildCatalog } from './catalog';
import { mediaPlaylist, segmentOrder } from './streaming';

describe('mock backend', () => {
  it('serves at least 8 rails of 12 or more titles', async () => {
    const s = testServices();
    const rails = await Promise.all((await s.recommendations.getHomeRails()).map((r) => s.recommendations.getRail(r.id)));
    expect(rails.filter((r) => r.videos.length >= 12).length).toBeGreaterThanOrEqual(8);
    for (const r of rails) expect(new Set(r.videos.map((v) => v.id)).size, r.id).toBe(r.videos.length);
  });
  it('withholds titles outside the user’s role everywhere', async () => {
    const s = testServices();
    expect((await s.search.search('succession')).map((v) => v.id)).not.toContain('succession');
    await expect(s.playback.authorize('succession')).rejects.toMatchObject({ code: 'forbidden' });
  });
  it('can inject failures and cancel requests', async () => {
    const s = testServices();
    const c = new AbortController(), p = s.search.search('risk', { signal: c.signal });
    c.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
    localStorage.setItem('kinora.mock.settings', '{"latency":0,"fail":["watchlist.add"]}');
    await expect(s.watchlist.add('edge')).rejects.toMatchObject({ code: 'unavailable' });
  });
  it('builds a playlist as long as the title, marking every cut', () => {
    const e = buildCatalog({ roles: [] }).entries.get('silicon')!;
    const order = segmentOrder(e), text = mediaPlaylist(order, 1, 'https://x/s', 'sig=1');
    expect(order).toHaveLength(e.segments);
    expect(order.every((s, i) => i === 0 || s !== order[i - 1])).toBe(true);
    expect((text.match(/#EXTINF:6\.400/g) ?? []).length * 6.4).toBeCloseTo(e.video.durationSeconds, -1);
    expect(text).toContain('#EXT-X-ENDLIST');
  });
  it('opens on the title’s own footage, with cuts aligned between video and audio', () => {
    const order = [0, 1, 2, 5], cuts = (t: string) => t.split('\n').filter((l) => /DISCONTINUITY$|^#EXTINF/.test(l)).join();
    const video = mediaPlaylist(order, 1, 'https://x/s', 'k=1', { init: 'https://x/o/init.m4s', media: 'https://x/o/a.m4s' });
    expect(cuts(video)).toBe(cuts(mediaPlaylist(order, 3, 'https://x/s', 'k=1')));
    expect(video.match(/https:[^"?]+/g)!.slice(0, 4)).toEqual(['https://x/o/init.m4s', 'https://x/o/a.m4s', 'https://x/s/init-1.m4s', 'https://x/s/seg-1-002.m4s']);
  });
  it('scales to thousands of titles', () => expect(buildCatalog({ roles: [], size: 5000 }).videos).toHaveLength(5000));
});
