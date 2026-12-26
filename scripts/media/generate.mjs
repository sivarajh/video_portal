#!/usr/bin/env node
/**
 * Renders every still, preview clip and the shared adaptive stream.
 *   npm run media:generate                 all missing assets
 *   npm run media:generate -- --force      re-render everything
 *   npm run media:generate -- --only=stills|clips|openings|heroes|reel|package
 *   npm run media:generate -- --force --scenes=ridges,stage   re-render titles that use these scenes
 * Needs Node 22.18+ (type stripping), ffmpeg with libx264 + libwebp, and Playwright Chromium.
 */
import { spawn, spawnSync, fork } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { once } from 'node:events';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { titles, featuredIds, reelScenes, REEL_SEGMENT_SECONDS } from '../../src/mocks/data/titles.ts';
import { createRenderer } from './renderer.mjs';
import { ambient } from './audio.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'public/media');
const cache = path.join(root, '.media-cache');
const FPS = 25, CLIP = 5, HERO = 12, HERO_SHIFT = 0.24, SHARDS = 4;
const args = process.argv.slice(2);
const force = args.includes('--force');
const only = args.find((a) => a.startsWith('--only='))?.slice(7);
const scenesArg = args.find((a) => a.startsWith('--scenes='))?.slice(9).split(',');
const wanted = (scene) => !scenesArg || scenesArg.includes(scene);
const shard = process.env.MEDIA_SHARD === undefined ? null : Number(process.env.MEDIA_SHARD);
const need = (f) => force || !existsSync(f);
const mine = (i) => i % SHARDS === shard;
const seedOf = (id) => 1 + ([...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % 700) / 100;
for (const d of ['stills', 'clips', 'openings', 'heroes', 'stream']) mkdirSync(path.join(out, d), { recursive: true });
mkdirSync(cache, { recursive: true });

function run(cmd, a, input) {
  const r = spawnSync(cmd, ['-y', '-loglevel', 'error', ...a], { input, maxBuffer: 1e9 });
  if (r.status) throw new Error(r.stderr.toString());
  return r.stdout;
}
const raw = (w, h, fps = FPS) => ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(fps), '-i', '-'];

async function encodeFrames(R, look, { w, h, seconds, args: enc, extraIn = [], file }) {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...raw(w, h), ...extraIn, '-vf', 'vflip', ...enc, file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < Math.round(seconds * FPS); i++) {
    if (!ff.stdin.write(await R.frame({ ...look, t: i / FPS, w, h }))) await once(ff.stdin, 'drain');
  }
  ff.stdin.end();
  const [code] = await once(ff, 'close');
  if (code) throw new Error(`ffmpeg failed for ${file}`);
}
function bed(name, seconds, seed) {
  const f = path.join(cache, name);
  writeFileSync(f, ambient({ seconds, bar: Math.min(6.4, seconds), seed }));
  return f;
}

async function worker() {
  const R = await createRenderer();
  const want = (k) => !only || only === k;
  const looks = titles.map((t) => ({ id: t.id, hero: featuredIds.includes(t.id), look: { scene: t.scene, palette: t.palette, seed: seedOf(t.id) } })).filter((l) => wanted(l.look.scene));
  if (want('stills')) for (const [i, { id, hero, look }] of looks.entries()) {
    if (!mine(i)) continue;
    const f = (w) => path.join(out, 'stills', `${id}-${w}.webp`);
    if (need(f(1280))) {
      const px = await R.frame({ ...look, w: 1280, h: 720 });
      for (const [w, q] of [[1280, 74], [640, 72], [320, 70]]) run('ffmpeg', [...raw(1280, 720), '-vf', `vflip,scale=${w}:-1:flags=lanczos`, '-c:v', 'libwebp', '-quality', String(q), '-frames:v', '1', f(w)], px);
      writeFileSync(path.join(cache, `${id}.lqip`), run('ffmpeg', [...raw(1280, 720), '-vf', 'vflip,scale=16:9:flags=area', '-c:v', 'libwebp', '-quality', '40', '-frames:v', '1', '-f', 'webp', '-'], px).toString('base64'));
    }
    if (hero && need(path.join(out, 'heroes', `${id}-1920.webp`))) {
      const px = await R.frame({ ...look, shift: HERO_SHIFT, w: 1920, h: 1080 });
      for (const w of [1920, 1280]) run('ffmpeg', [...raw(1920, 1080), '-vf', `vflip,scale=${w}:-1:flags=lanczos`, '-c:v', 'libwebp', '-quality', '78', '-frames:v', '1', path.join(out, 'heroes', `${id}-${w}.webp`)], px);
    }
  }
  if (want('heroes')) for (const [i, { id, look }] of looks.filter((l) => l.hero).entries()) {
    const file = path.join(out, 'heroes', `${id}.mp4`);
    if (!mine(i) || !need(file)) continue;
    await encodeFrames(R, { ...look, shift: HERO_SHIFT }, { w: 1280, h: 720, seconds: HERO, file, extraIn: ['-i', bed(`${id}-h.wav`, HERO, look.seed)],
      args: ['-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-maxrate', '2200k', '-bufsize', '4400k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '80k', '-movflags', '+faststart', '-shortest'] });
  }
  if (want('reel')) for (const [i, [scene, palette]] of reelScenes.entries()) {
    const file = path.join(cache, `reel-${String(i).padStart(2, '0')}.mkv`);
    if (!wanted(scene) || !mine(i) || !need(file)) continue;
    await encodeFrames(R, { scene, palette, seed: 2 + i * 0.37 }, { w: 1280, h: 720, seconds: REEL_SEGMENT_SECONDS, file, args: ['-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', '-pix_fmt', 'yuv420p'] });
  }
  if (want('clips')) for (const [i, { id, look }] of looks.entries()) {
    const file = path.join(out, 'clips', `${id}.mp4`);
    if (!mine(i) || !need(file)) continue;
    await encodeFrames(R, look, { w: 640, h: 360, seconds: CLIP, file, extraIn: ['-i', bed(`${id}.wav`, CLIP, look.seed)],
      args: ['-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-maxrate', '600k', '-bufsize', '1200k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '48k', '-movflags', '+faststart', '-shortest'] });
  }
  // The first segment of each title's stream: the clip's own footage, so playback can carry on from the preview.
  // It takes the timestamps of the reel segment whose audio plays under it, because HLS aligns the two by them.
  if (want('openings')) for (const [i, { id, look }] of looks.entries()) {
    const file = path.join(out, 'openings', `${id}.m4s`), tmp = path.join(cache, `${id}.open.mp4`);
    if (!mine(i) || !need(file)) continue;
    await encodeFrames(R, look, { w: 960, h: 540, seconds: REEL_SEGMENT_SECONDS, file: tmp,
      args: ['-c:v', 'libx264', '-preset', 'slow', '-crf', '29', '-maxrate', '900k', '-bufsize', '1800k', '-pix_fmt', 'yuv420p', '-g', '160', '-sc_threshold', '0', '-bf', '0', '-movflags', '+frag_keyframe+empty_moov+default_base_moof'] });
    const { init, media } = splitFragment(readFileSync(tmp));
    unlinkSync(tmp);
    writeFileSync(path.join(out, 'openings', 'init.m4s'), init); // identical for every title: same encoder settings
    writeFileSync(file, startAt(media, init, openingStart(look.scene)));
  }
  await R.close();
}
const openingStart = (scene) => reelScenes.findIndex(([s]) => s === scene) * REEL_SEGMENT_SECONDS;
/** Moves a one-fragment segment to `seconds` on the media timeline. */
function startAt(media, init, seconds) {
  const b = Buffer.from(media), mdhd = init.indexOf('mdhd') + 4, tfdt = b.indexOf('tfdt') + 4;
  const timescale = init.readUInt32BE(mdhd + (init[mdhd] ? 20 : 12)), time = Math.round(seconds * timescale);
  if (b[tfdt]) b.writeBigUInt64BE(BigInt(time), tfdt + 4); else b.writeUInt32BE(time, tfdt + 4);
  return b;
}
/** Separates an fMP4's initialisation boxes from its fragments, dropping the trailing index. */
function splitFragment(b) {
  const init = [], media = [];
  for (let o = 0; o < b.length; o += b.readUInt32BE(o)) {
    const type = b.toString('latin1', o + 4, o + 8), box = b.subarray(o, o + b.readUInt32BE(o));
    if (type === 'ftyp' || type === 'moov') init.push(box); else if (type === 'moof' || type === 'mdat') media.push(box);
  }
  return { init: Buffer.concat(init), media: Buffer.concat(media) };
}

function packageReel() {
  const files = readdirSync(cache).filter((f) => /^reel-\d+\.mkv$/.test(f)).sort();
  if (files.length !== reelScenes.length) return console.log('reel: scenes missing, skipping packaging');
  const list = path.join(cache, 'reel.txt');
  writeFileSync(list, files.map((f) => `file '${path.join(cache, f)}'`).join('\n'));
  const wav = bed('reel.wav', reelScenes.length * REEL_SEGMENT_SECONDS, 3);
  const gop = String(Math.round(REEL_SEGMENT_SECONDS * FPS));
  // No B-frames: decode and display times match, so a segment can move to any position without shifting.
  const ladder = [[640, '320k'], [960, '750k'], [1280, '1500k']];
  run('ffmpeg', ['-f', 'concat', '-safe', '0', '-i', list, '-i', wav,
    '-filter_complex', `[0:v]settb=1/25,setpts=N,split=3${ladder.map((_, i) => `[s${i}]`).join('')};${ladder.map(([w], i) => `[s${i}]scale=${w}:-2[v${i}]`).join(';')}`,
    ...ladder.flatMap((_, i) => ['-map', `[v${i}]`]), '-map', '1:a',
    ...ladder.flatMap(([, b], i) => [`-crf:v:${i}`, '27', `-maxrate:v:${i}`, b, `-bufsize:v:${i}`, `${parseInt(b) * 2}k`]),
    '-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-g', gop, '-keyint_min', gop, '-sc_threshold', '0', '-bf', '0',
    '-c:a', 'aac', '-b:a', '64k', '-ar', '48000',
    '-f', 'dash', '-seg_duration', String(REEL_SEGMENT_SECONDS), '-use_template', '1', '-use_timeline', '0',
    '-adaptation_sets', 'id=0,streams=v id=1,streams=a', '-init_seg_name', 'init-$RepresentationID$.m4s', '-media_seg_name', 'seg-$RepresentationID$-$Number%03d$.m4s',
    path.join(out, 'stream/manifest.mpd')]);
  // Audio is packaged again on its own, delayed by the AAC priming frame. Every segment then holds exactly
  // 300 frames and starts on the picture cut, so reordered segments join without a buffer gap.
  run('ffmpeg', ['-i', wav, '-af', 'asetpts=PTS+1024', '-c:a', 'aac', '-b:a', '64k', '-ar', '48000', '-f', 'dash', '-seg_duration', String(REEL_SEGMENT_SECONDS),
    '-use_template', '1', '-use_timeline', '0', '-init_seg_name', 'init-3.m4s', '-media_seg_name', 'seg-3-$Number%03d$.m4s', path.join(out, 'stream/audio.mpd')]);
  unlinkSync(path.join(out, 'stream/audio.mpd'));
  run('ffmpeg', ['-f', 'concat', '-safe', '0', '-i', list, '-vf', `fps=1/1.6,scale=160:-2,tile=8x8`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '60', path.join(out, 'stream/sprite.webp')]);
}

if (shard !== null) await worker();
else {
  const kids = Array.from({ length: SHARDS }, (_, i) => fork(fileURLToPath(import.meta.url), args, { env: { ...process.env, MEDIA_SHARD: String(i) } }));
  const codes = await Promise.all(kids.map(async (k) => (await once(k, 'exit'))[0]));
  if (codes.some(Boolean)) process.exit(1);
  if (!only || only === 'stills') {
    const lq = Object.fromEntries(titles.filter((t) => existsSync(path.join(cache, `${t.id}.lqip`))).map((t) => [t.id, `data:image/webp;base64,${readFileSync(path.join(cache, `${t.id}.lqip`), 'utf8')}`]));
    if (Object.keys(lq).length === titles.length) writeFileSync(path.join(root, 'src/mocks/data/placeholders.json'), JSON.stringify(lq, null, 0) + '\n');
  }
  if (!only || only === 'reel' || only === 'package') packageReel();
  console.log('media: done');
}
