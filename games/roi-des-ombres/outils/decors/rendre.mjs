// Sculpte et peint les décors. node rendre.mjs braise [densité]   écrit assets/decors/<monde>-{ciel,0,1,2,sol,avant}.webp
import { chromium } from 'playwright'; import sharp from 'sharp'; import { readFileSync, mkdirSync } from 'node:fs'; import { dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import { MONDES } from './mondes.mjs';
const D = dirname(fileURLToPath(import.meta.url)); const lis = (f) => readFileSync(`${D}/${f}`, 'utf8'); const [,, ids, dens = '1.5', seul] = process.argv; // 3e mot : une seule pièce, ex. avant
 const SORT = `${D}/../../assets/decors`; mkdirSync(SORT, { recursive: true });
setTimeout(() => { console.log('délai dépassé'); process.exit(1); }, 110000); const E = +dens, S = 2; // S : suréchantillonnage
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); let total = 0;
const p = await b.newPage(); p.on('console', (m) => console.log(m.text())); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.setContent('<canvas id=c></canvas>');
await p.evaluate(({ A, B, C }) => {
  const c = document.getElementById('c'), g = c.getContext('webgl2', { preserveDrawingBuffer: true }); g.getExtension('EXT_color_buffer_float');
  const mk = (f) => { const P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [g.FRAGMENT_SHADER, f]]) { const s2 = g.createShader(t); g.shaderSource(s2, s); g.compileShader(s2); if (!g.getShaderParameter(s2, g.COMPILE_STATUS)) console.log(g.getShaderInfoLog(s2)); g.attachShader(P, s2); } g.bindAttribLocation(P, 0, 'a'); g.linkProgram(P); return P; };
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const V = mk(A), P = mk(B), K = mk(C);
  const uni = (Q, u) => { g.useProgram(Q); g.uniform2f(g.getUniformLocation(Q, 'R'), c.width, c.height); for (const [k, v] of Object.entries(u)) { const l = g.getUniformLocation(Q, k); if (!l) continue; if (!Array.isArray(v)) g.uniform1f(l, v); else if (v.length > 4 || k[0] === 'R') g.uniform4fv(l, v); else g['uniform' + v.length + 'fv'](l, v); } };
  window.peint = (w, h, u, ciel) => {
    c.width = w; c.height = h; g.viewport(0, 0, w, h);
    if (ciel) { g.bindFramebuffer(g.FRAMEBUFFER, null); uni(K, u); g.drawArrays(g.TRIANGLES, 0, 3); return c.toDataURL(); }
    const F = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, F); const T = [0, 1, 2].map((i) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, w, h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0); return t; });
    g.drawBuffers([0, 1, 2].map((i) => g.COLOR_ATTACHMENT0 + i)); uni(V, u); g.enable(g.SCISSOR_TEST); for (let y = 0; y < h; y += 100) for (let x = 0; x < w; x += 540) { g.scissor(x, y, 540, 100); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } g.disable(g.SCISSOR_TEST);
    g.bindFramebuffer(g.FRAMEBUFFER, null); uni(P, u); T.forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(g.getUniformLocation(P, 'G' + i), i); }); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); const e = g.getError(); if (e) console.log('gl', e); const s = c.toDataURL(); T.forEach((t) => g.deleteTexture(t)); g.deleteFramebuffer(F); return s;
  };
}, { A: lis('volume.glsl'), B: lis('peinture.glsl'), C: lis('ciel.glsl') });
const col = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? hex(v) : v]));
const sort = async (nom, w, h, u, ciel, flou) => { if (seul && !nom.endsWith(`-${seul}`)) return; // on peint 40 pixels de trop de chaque côté, puis on coupe : le raccord ne tombe jamais sur un bord
  const B = ciel ? 0 : 40 * E, W = Math.round(w * E), H = Math.round(h * E);
  const d = await p.evaluate(([w, h, u, c]) => window.peint(w, h, u, c), [(W + 2 * B) * S, H * S, { ...u, per: W * S, mar: B * S }, ciel]);
  const petit = await sharp(Buffer.from(d.split(',')[1], 'base64')).resize(W + 2 * B, H).blur(flou || 0.3).png().toBuffer();
  const net = sansMiettes(await sharp(petit).extract({ left: B, top: 0, width: W, height: H }).ensureAlpha().raw().toBuffer(), W, H);
  const m = await sharp(net, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 80, alphaQuality: 90 }).toFile(`${SORT}/${nom}.webp`); total += m.size; };
for (const id of ids === 'tous' ? Object.keys(MONDES) : ids.split(',')) {
  const M = MONDES[id](); await sort(`${id}-ciel`, 540, 560, col(M.ciel), true);
  const un = (q, x) => { const a = [], c = [], e = []; for (const [u, v, w] of q.roches) { a.push(...u); c.push(...v); e.push(...(w ?? [0, 0, 0, 0])); } if (q.roches.length > 40) console.log(id, 'plus de 40 formes', q.roches.length); return { larg: 10.8, NR: q.roches.length, Ra: a, Rb: c, Rc: e, C3: hex('#808080'), C4: hex('#181420'), gs: 0, lave: 0, eau: 0, neige: 0, facettes: 0.6, soleil: q.soleil ?? [0.75, 0.7, 0.35], ...col(q.coul), ...q.opt, brume: q.brume, bh: q.bh ?? 1, ech: q.ech, fissure: q.fissure, trv: q.trv, ...x }; };
  for (const [i, q] of M.plans.entries()) await sort(`${id}-${i}`, 1080, q.haut, un(q, { bas: 0, incl: 0 }));
  await sort(`${id}-avant`, 1080, M.avant.haut, un(M.avant, { bas: 0, incl: 0 }), false, 4);
  await sort(`${id}-sol`, 1080, 208, un(M.sol, { bas: -0.46, incl: 0.436, soleil: [0.6, 0.75, -0.25] }));
}
console.log((total / 1e6).toFixed(2), 'Mo'); process.exit(0);

/** Efface les éclats détachés qui flottent dans le ciel (le raccord gauche-droite compte comme un voisin). */
function sansMiettes(d, w, h) {
  const vu = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (vu[i] || d[i * 4 + 3] < 12) continue;
    const pile = [i];
    vu[i] = 1;
    for (let k = 0; k < pile.length; k++) {
      const x = pile[k] % w;
      const y = (pile[k] - x) / w;
      for (const [a, b] of [[(x + 1) % w, y], [(x + w - 1) % w, y], [x, y + 1], [x, y - 1]]) {
        const j = b * w + a;
        if (b >= 0 && b < h && !vu[j] && d[j * 4 + 3] >= 12) { vu[j] = 1; pile.push(j); }
      }
    }
    if (pile.length < 700) for (const j of pile) d[j * 4 + 3] = 0;
  }
  return d;
}
