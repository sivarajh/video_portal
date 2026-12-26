import type { CaptionTrack, PlaybackGrant, TimelineThumbnail } from '@/models';
import { chaptersFor, hash, type CatalogEntry } from './catalog';
import { REEL_SEGMENT_SECONDS as SEG, reelScenes } from './data/titles';
import { dashIds } from './data/paths';
import { mockSettings } from './network';

const VARIANTS = [
  { rep: 0, bandwidth: 420_000, size: '640x360', codecs: 'avc1.64001e' },
  { rep: 1, bandwidth: 900_000, size: '960x540', codecs: 'avc1.64001f' },
  { rep: 2, bandwidth: 1_700_000, size: '1280x720', codecs: 'avc1.64001f' },
];
const AUDIO_REP = 3;

/** Each title is its own cut of the shared footage: it opens on its own scene, then runs a seeded shuffle. */
export function segmentOrder(entry: CatalogEntry): number[] {
  const n = reelScenes.length;
  if (dashIds.has(entry.seed.id)) return Array.from({ length: n }, (_, i) => i);
  let s = hash(entry.video.id);
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const order = [reelScenes.findIndex(([scene]) => scene === entry.seed.scene)];
  let bag: number[] = [];
  while (order.length < entry.segments) {
    if (!bag.length) {
      bag = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bag[i], bag[j]] = [bag[j]!, bag[i]!]; }
      if (bag[n - 1] === order[order.length - 1]) bag.unshift(bag.pop()!);
    }
    order.push(bag.pop()!);
  }
  return order;
}

/** The first segment of a video playlist is the title's own footage, the same as its preview clip. */
interface Opening { init: string; media: string; /** Reel segment whose timestamps it carries. */ slot?: number }
export function mediaPlaylist(order: number[], rep: number, base: string, token: string, opening?: Opening) {
  const map = `#EXT-X-MAP:URI="${base}/init-${rep}.m4s?${token}"`;
  const lines = ['#EXTM3U', '#EXT-X-VERSION:7', '#EXT-X-TARGETDURATION:7', '#EXT-X-PLAYLIST-TYPE:VOD', '#EXT-X-MEDIA-SEQUENCE:0', '#EXT-X-INDEPENDENT-SEGMENTS',
    opening ? `#EXT-X-MAP:URI="${opening.init}?${token}"` : map];
  order.forEach((seg, i) => {
    // Audio marks the cut after the opening too: discontinuities must line up across playlists.
    if (i === 1 || (i && seg !== order[i - 1]! + 1)) lines.push('#EXT-X-DISCONTINUITY');
    if (i === 1 && opening) lines.push(map);
    lines.push(`#EXTINF:${SEG.toFixed(3)},`, i === 0 && opening ? `${opening.media}?${token}` : `${base}/seg-${rep}-${String(seg + 1).padStart(3, '0')}.m4s?${token}`);
  });
  return [...lines, '#EXT-X-ENDLIST', ''].join('\n');
}

/** The packaged reel with its first segment swapped for the title's opening, as a separate period. */
export function dashManifest(base: string, token: string, opening: Opening) {
  const count = reelScenes.length;
  const video = (start: number, pto: number) => VARIANTS.map((v) => { const [w, h] = v.size.split('x'); return `<Representation id="${v.rep}" codecs="${v.codecs}" bandwidth="${v.bandwidth}" width="${w}" height="${h}">${template(v.rep, start, pto)}</Representation>`; }).join('');
  const template = (rep: number, start: number, pto: number) => `<SegmentTemplate timescale="10" duration="64" presentationTimeOffset="${pto}" startNumber="${start}" initialization="${base}/init-${rep}.m4s?${token}" media="${base}/seg-${rep}-$Number%03d$.m4s?${token}"/>`;
  const audio = (start: number, pto: number) => `<AdaptationSet id="1" contentType="audio" mimeType="audio/mp4" segmentAlignment="true" startWithSAP="1"><Representation id="3" codecs="mp4a.40.2" bandwidth="64000" audioSamplingRate="48000">${template(AUDIO_REP, start, pto)}</Representation></AdaptationSet>`;
  const set = (inner: string) => `<AdaptationSet id="0" contentType="video" mimeType="video/mp4" segmentAlignment="true" startWithSAP="1">${inner}</AdaptationSet>`;
  return `<?xml version="1.0" encoding="utf-8"?>
<MPD xmlns="urn:mpeg:dash:schema:mpd:2011" profiles="urn:mpeg:dash:profile:isoff-live:2011" type="static" mediaPresentationDuration="PT${(count * SEG).toFixed(1)}S" minBufferTime="PT6.4S">
<Period id="opening" start="PT0S" duration="PT${SEG}S">${set(`<Representation id="opening" codecs="avc1.64001f" bandwidth="600000" width="960" height="540"><SegmentTemplate timescale="10" duration="64" presentationTimeOffset="${(opening.slot ?? 0) * 64}" startNumber="1" initialization="${opening.init}?${token}" media="${opening.media}?${token}"/></Representation>`)}${audio(1, 0)}</Period>
<Period id="main" start="PT${SEG}S" duration="PT${((count - 1) * SEG).toFixed(1)}S">${set(video(2, 64))}${audio(2, 64)}</Period>
</MPD>`.replaceAll('&', '&amp;');
}

const stamp = (s: number) => new Date(s * 1000).toISOString().slice(11, 23);
export function captionsVtt(entry: CatalogEntry, language: 'en' | 'es') {
  const { video } = entry;
  const lines = language === 'en'
    ? ['[ambient score]', ...video.description.split(/(?<=[.!?])\s+/), `I’m ${video.speaker}.`, 'Let’s start with what you can see from here.', 'Notice what changes, and what does not.',
      '[music swells]', 'It is easy to miss the first time.', 'So we went back and looked again.', 'That is where the work begins.', '[music fades]']
    : ['[música ambiental]', `Soy ${video.speaker}.`, 'Empecemos por lo que se ve desde aquí.', 'Fíjate en lo que cambia y en lo que no.', '[sube la música]', 'Es fácil no verlo la primera vez.', 'Así que volvimos a mirar.', 'Ahí empieza el trabajo.'];
  const chapters = chaptersFor(entry);
  const cues: string[] = ['WEBVTT', ''];
  for (let t = 1, i = 0; t < video.durationSeconds - 4; t += 5.2, i++) {
    const chapter = language === 'en' && chapters.find((c) => c.startSeconds >= t && c.startSeconds < t + 5.2 && c.startSeconds > 0);
    cues.push(`${stamp(t)} --> ${stamp(t + 4.2)}`, chapter ? `[${chapter.title}]` : lines[i % lines.length]!, '');
  }
  return cues.join('\n');
}

export function createGrant(entry: CatalogEntry, now = Date.now()): PlaybackGrant {
  const ttl = mockSettings().grantTtlMs ?? 30 * 60_000;
  const expires = now + ttl;
  // A real signature comes from the server. This one only shows where it goes.
  const token = `exp=${Math.floor(expires / 1000)}&sig=${hash(entry.video.id + expires).toString(36)}`;
  const base = `${location.origin}/media/stream`;
  const order = segmentOrder(entry);
  const urls: string[] = [];
  const blob = (text: string, type: string) => {
    const u = URL.createObjectURL(new Blob([text], { type }));
    urls.push(u);
    return u;
  };
  const HLS = 'application/vnd.apple.mpegurl';
  const dash = dashIds.has(entry.seed.id);
  const openings = `${location.origin}/media/openings`;
  const opening = { init: `${openings}/init.m4s`, media: `${openings}/${entry.seed.id}.m4s`, slot: reelScenes.findIndex(([scene]) => scene === entry.seed.scene) };
  const manifestUrl = dash ? blob(dashManifest(base, token, opening), 'application/dash+xml') : blob([
    '#EXTM3U', '#EXT-X-VERSION:7', '#EXT-X-INDEPENDENT-SEGMENTS',
    `#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aud",NAME="Original",DEFAULT=YES,AUTOSELECT=YES,CHANNELS="2",URI="${blob(mediaPlaylist(order, AUDIO_REP, base, token), HLS)}"`,
    ...VARIANTS.flatMap((v) => [`#EXT-X-STREAM-INF:BANDWIDTH=${v.bandwidth},RESOLUTION=${v.size},CODECS="${v.codecs},mp4a.40.2",AUDIO="aud"`, blob(mediaPlaylist(order, v.rep, base, token, opening), HLS)]), '',
  ].join('\n'), HLS);
  const captions: CaptionTrack[] = [
    { id: 'en', label: 'English', language: 'en', url: blob(captionsVtt(entry, 'en'), 'text/vtt') },
    { id: 'es', label: 'Español', language: 'es', url: blob(captionsVtt(entry, 'es'), 'text/vtt') },
  ];
  const thumbnails: TimelineThumbnail[] = order.map((seg, i) => {
    const tile = seg * 4 + 1;
    return { startSeconds: i * SEG, url: '/media/stream/sprite.webp', x: (tile % 8) * 160, y: Math.floor(tile / 8) * 90, width: 160, height: 90 };
  });
  setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), ttl + 5 * 60_000);
  return { videoId: entry.video.id, format: dash ? 'dash' : 'hls', manifestUrl, expiresAt: new Date(expires).toISOString(), captions, thumbnails };
}
