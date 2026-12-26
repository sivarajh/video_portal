import { chromium } from '@playwright/test';
import { fragment, palettes, sceneNames } from './shaders.mjs';

const lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));

/** Opens a headless WebGL page that renders any scene to raw RGBA frames. */
export async function createRenderer() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.evaluate(({ sources }) => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
    const programs = {};
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const program = (name) => {
      if (programs[name]) return programs[name];
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
      try { gl.attachShader(p, compile(gl.FRAGMENT_SHADER, sources[name])); }
      catch (e) { throw new Error(`${name}: ${e.message}`); }
      gl.linkProgram(p);
      return (programs[name] = p);
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    window.draw = ({ scene, pal, seed, t, w, h, shift }) => {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      const p = program(scene);
      gl.useProgram(p);
      const loc = gl.getAttribLocation(p, 'a');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const u = (n) => gl.getUniformLocation(p, n);
      gl.uniform2f(u('uRes'), w, h);
      gl.uniform1f(u('uT'), t); gl.uniform1f(u('uSeed'), seed); gl.uniform1f(u('uShift'), shift);
      for (const k of 'ABCD') gl.uniform3fv(u('u' + k), pal[k]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const px = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let s = '';
      for (let i = 0; i < px.length; i += 32768) s += String.fromCharCode.apply(null, px.subarray(i, i + 32768));
      return btoa(s);
    };
  }, { sources: Object.fromEntries(sceneNames.map((n) => [n, fragment(n)])) });
  return {
    /** RGBA, bottom-up rows (pair with ffmpeg's vflip). */
    async frame({ scene, palette, seed = 1, t = 0, w, h, shift = 0 }) {
      const pal = Object.fromEntries(Object.entries(palettes[palette]).map(([k, v]) => [k, lin(v)]));
      return Buffer.from(await page.evaluate((o) => window.draw(o), { scene, pal, seed, t, w, h, shift }), 'base64');
    },
    close: () => browser.close(),
  };
}
