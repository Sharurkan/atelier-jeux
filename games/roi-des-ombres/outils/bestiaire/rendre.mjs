// Sculpte et dessine les monstres. node rendre.mjs id,id... [hauteur] [dossier]
// Sort <id>-0.png (repos) et <id>-1.png (attaque), détourés, et <id>.json (repères).
import { chromium } from 'playwright'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { BETES } from './betes.mjs';
const D = dirname(fileURLToPath(import.meta.url)); const [,, ids, H = '700', dos = '.'] = process.argv; mkdirSync(dos, { recursive: true });
const lis = (f) => readFileSync(D + '/' + f, 'utf8'); const lib = lis('lib.glsl'), fin = lis('fin.glsl'), style = lis('style.glsl');
setTimeout(() => { console.log('délai dépassé'); process.exit(1); }, 110000);
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
for (const id of ids === 'tous' ? Object.keys(BETES) : ids.split(',')) {
  const B = BETES[id], h = +H, w = Math.round(h * (B.format ?? 1.15));
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('console', (m) => console.log(id, m.text())); p.on('pageerror', (e) => console.log(id, 'ERR', e.message));
  await p.setContent(`<body style="margin:0;background:transparent"><canvas id=c width=${w} height=${h} style="display:block"></canvas>`);
  const par = { jaw: 0, ailes: 1, zoom: 7, cam: [11, 2.6, 15], vise: [0, 2, 0], soleil: [.75, .85, .6], tex: 2, ech: 5, vr: 0, feu: 0, ...B.par };
  for (const [k, v] of Object.entries({ C1: '#666666', C2: '#c9b8c8', C7: '#3a2a60', C8: '#70508a', C9: '#7a7f9c', C10: '#4a3038', Cg: '#b060ff', Ce: '#ff4040', Cr: '#8a5aff', ...B.coul })) par[k] = hex(v);
  const sc = B.sculpt ? B.sculpt(lis) : lib + lis(B.corps + '.glsl') + fin;
  await p.evaluate(({ sc, st, W, H }) => {
    const c = document.getElementById('c'), g = c.getContext('webgl2', { preserveDrawingBuffer: true }); g.getExtension('EXT_color_buffer_float'); g.getExtension('OES_texture_float_linear');
    const V = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
    const mk = (f) => { const P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, f]]) { const S = g.createShader(t); g.shaderSource(S, s); g.compileShader(S); if (!g.getShaderParameter(S, g.COMPILE_STATUS)) console.log(g.getShaderInfoLog(S)); g.attachShader(P, S); } g.bindAttribLocation(P, 0, 'a'); g.linkProgram(P); return P; };
    const q = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, q); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const F = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, F); const T = [0, 1, 2].map((i) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, W, H); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0); return t; });
    const A = mk(sc), S = mk(st);
    const uni = (P, par) => { g.useProgram(P); g.uniform2f(g.getUniformLocation(P, 'R'), W, H); for (const [k, v] of Object.entries(par)) { const l = g.getUniformLocation(P, k); if (l) Array.isArray(v) ? g['uniform' + v.length + 'fv'](l, v) : g.uniform1f(l, v); } };
    window.dessine = (par) => {
      g.bindFramebuffer(g.FRAMEBUFFER, F); g.drawBuffers([0, 1, 2].map((i) => g.COLOR_ATTACHMENT0 + i)); uni(A, par); g.viewport(0, 0, W, H); g.enable(g.SCISSOR_TEST); for (let y = 0; y < H; y += 100) { g.scissor(0, y, W, 100); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } g.disable(g.SCISSOR_TEST);
      g.bindFramebuffer(g.FRAMEBUFFER, null); uni(S, par); T.forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(g.getUniformLocation(S, 'G' + i), i); }); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); const e = g.getError(); if (e) console.log('gl', e);
      // yeux : amas de pixels de matière 4
      g.bindFramebuffer(g.FRAMEBUFFER, F); g.readBuffer(g.COLOR_ATTACHMENT1); const d = new Float32Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.FLOAT, d); g.bindFramebuffer(g.FRAMEBUFFER, null); const G = [];
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4] === 4) { const k = G.find((o) => Math.hypot(o.x / o.n - x, o.y / o.n - y) < H * .035); if (k) { k.x += x; k.y += y; k.n++; } else G.push({ x, y, n: 1 }); }
      return G.filter((o) => o.n > 5).sort((a, b) => b.n - a.n).slice(0, 4).map((o) => [o.x / o.n, H - o.y / o.n, Math.sqrt(o.n * 4 / Math.PI)]);
    };
  }, { sc, st: style, W: w, H: h });
  const yeux = [];
  for (const pose of [0, 1]) { yeux[pose] = await p.evaluate((x) => window.dessine(x), { ...par, pose, ...(B.poses?.[pose] ?? {}) }); await p.screenshot({ path: `${dos}/${id}-${pose}.png`, omitBackground: true }); }
  // projection des repères du monde vers l'image
  const s = (a, k) => a.map((x) => x * k), m = (a, c) => a.map((x, i) => x - c[i]), dot = (a, c) => a.reduce((t, x, i) => t + x * c[i], 0), n = (a) => s(a, 1 / Math.hypot(...a)), x = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
  const f = n(m(par.vise, par.cam)), r = n(x(f, [0, 1, 0])), u = x(r, f);
  const pr = (P) => { const v = m(P, par.cam), z = dot(v, f); return [w / 2 + (dot(v, r) / z) * par.zoom * h / 2, h / 2 - (dot(v, u) / z) * par.zoom * h / 2]; };
  writeFileSync(`${dos}/${id}.json`, JSON.stringify({ pied: pr(B.pied ?? [0, 0, 0]), yeux, w, h, tete: pr(B.tete), torse: pr(B.torse), dos: pr(B.dos), ech: (par.zoom * h / 2) / Math.hypot(...m(par.vise, par.cam)) }));
  await p.close();
}
process.exit(0);
