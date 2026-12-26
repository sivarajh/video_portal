/** Small additive synth for original ambient beds. Returns a 16-bit stereo WAV buffer. */
const RATE = 48000;
const CHORDS = [
  [110, 164.81, 220, 277.18], [92.5, 138.59, 220, 277.18], [73.42, 146.83, 220, 293.66], [82.41, 164.81, 246.94, 329.63],
];
export function ambient({ seconds, bar, seed = 1, fade = 1 }) {
  const n = Math.round(seconds * RATE);
  const pcm = new Int16Array(n * 2);
  let s = seed * 9301 + 49297;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const transpose = 2 ** ([0, 3, 5, -2, 7][Math.floor(seed) % 5] / 12);
  const plucks = [];
  for (let t = 0.4; t < seconds; t += bar / 8) if (rnd() > 0.45) plucks.push({ t, k: Math.floor(rnd() * 4), pan: rnd() });
  for (let i = 0; i < n; i++) {
    const t = i / RATE, b = Math.floor(t / bar), u = (t % bar) / bar;
    const ch = CHORDS[b % CHORDS.length];
    // Every bar swells from and returns to near silence, so bars can be reordered.
    const env = Math.sin(Math.PI * Math.min(1, u * 5) / 2) * Math.sin(Math.PI * Math.min(1, (1 - u) * 5) / 2);
    let l = 0, r = 0;
    ch.forEach((f, k) => {
      const w = 2 * Math.PI * f * transpose * t, trem = 0.75 + 0.25 * Math.sin(t * (0.7 + k * 0.31) + k);
      const v = (Math.sin(w) + 0.35 * Math.sin(2 * w + k) + 0.12 * Math.sin(3 * w)) * trem / (1.4 + k * 0.5);
      l += v * (0.6 + 0.1 * k); r += v * (0.9 - 0.1 * k);
    });
    l *= env * 0.09; r *= env * 0.09;
    for (const p of plucks) {
      const d = t - p.t;
      if (d < 0 || d > 2.2) continue;
      const f = CHORDS[Math.floor(p.t / bar) % 4][p.k] * 4 * transpose;
      const v = Math.sin(2 * Math.PI * f * d) * Math.exp(-d * 3.2) * Math.min(1, d * 200) * 0.045 * env;
      l += v * (1 - p.pan); r += v * p.pan;
    }
    const g = Math.min(1, t / fade, (seconds - t) / fade) * 32000;
    pcm[i * 2] = l * g; pcm[i * 2 + 1] = r * g;
  }
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.byteLength, 4); head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
  head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(pcm.byteLength, 40);
  return Buffer.concat([head, Buffer.from(pcm.buffer)]);
}
