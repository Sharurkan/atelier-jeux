// Sculpte le palais. node rendre.mjs [noms,séparés | tout] : écrit assets/palais/*.webp. Moteur : ../decors/volume.glsl et peinture.glsl
import { chromium } from 'playwright'; import sharp from 'sharp'; import { readFileSync, mkdirSync } from 'node:fs'; import { dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import { MEUBLES, STYLES, SALLE, JAMBES } from './pieces.mjs'; import { vitrail, tapis } from './plats.mjs';
const D = dirname(fileURLToPath(import.meta.url)); const lis = (f) => readFileSync(`${D}/${f}`, 'utf8'); const quoi = (process.argv[2] ?? 'tout').split(','); const SORT = `${D}/../../assets/palais`; mkdirSync(SORT, { recursive: true });
setTimeout(() => { console.log('délai dépassé'); process.exit(1); }, 110000); const E = 1.5, S = 2; let total = 0;
const V = lis('../decors/volume.glsl').replace(' return vec2(1e3,1.);}\nvec2 sol', `${lis('meubles.glsl')} return vec2(1e3,1.);}\nvec2 sol`).replace('||m==5.)ch=lu;', '||m==5.)ch=m==5.?lu:0.;'); // seuls les feux, les gemmes et l'eau éclairent
const P = lis('../decors/peinture.glsl').replace('float px=per/1620.;', 'float px=2.;').replace('vec2(p.x-mar,p.y)/per', 'vec2(p.x-mar,p.y)/3240.');
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }); const p = await b.newPage(); p.on('console', (m) => console.log(m.text())); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.setContent('<canvas id=c></canvas>');
await p.evaluate(({ V, P }) => {
  const c = document.getElementById('c'), g = c.getContext('webgl2', { preserveDrawingBuffer: true }); g.getExtension('EXT_color_buffer_float');
  const mk = (f) => { const Q = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) console.log(g.getShaderInfoLog(h)); g.attachShader(Q, h); } g.bindAttribLocation(Q, 0, 'a'); g.linkProgram(Q); return Q; };
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); const A = mk(V), B = mk(P);
  const uni = (Q, u) => { g.useProgram(Q); g.uniform2f(g.getUniformLocation(Q, 'R'), c.width, c.height); for (const [k, v] of Object.entries(u)) { const l = g.getUniformLocation(Q, k); if (!l) continue; if (!Array.isArray(v)) g.uniform1f(l, v); else if (k[0] === 'R') g.uniform4fv(l, v); else g.uniform3fv(l, v); } };
  window.peint = (w, h, u) => {
    c.width = w; c.height = h; g.viewport(0, 0, w, h); const F = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, F);
    const T = [0, 1, 2].map((i) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, w, h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0); return t; });
    g.drawBuffers([0, 1, 2].map((i) => g.COLOR_ATTACHMENT0 + i)); uni(A, u); g.enable(g.SCISSOR_TEST); for (let y = 0; y < h; y += 130) for (let x = 0; x < w; x += 540) { g.scissor(x, y, 540, 130); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } g.disable(g.SCISSOR_TEST);
    g.bindFramebuffer(g.FRAMEBUFFER, null); uni(B, u); T.forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(g.getUniformLocation(B, 'G' + i), i); }); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); const e = g.getError(); if (e) console.log('gl', e); const s = c.toDataURL(); T.forEach((t) => g.deleteTexture(t)); g.deleteFramebuffer(F); return s;
  };
}, { V, P });
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); const col = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, hex(v)]));
const ecris = async (nom, buf, w, h) => { const m = await sharp(buf).resize(w, h).webp({ quality: 82, alphaQuality: 90 }).toFile(`${SORT}/${nom}.webp`); total += m.size; };
const sort = async (nom, q) => {
  const W = Math.round(q.larg * 100 * E), H = Math.round(q.haut * 100 * E); const plat = (k) => q.roches.flatMap((x) => x[k] ?? [0, 0, 0, 0]); const rien = [0, 0, 0, 0];
  const u = { per: W * S, mar: 0, larg: q.larg, bas: q.sol ? -0.46 : -0.08, incl: q.sol ? 0.436 : 0, NR: q.roches.length, Ra: q.roches.length ? plat(0) : rien, Rb: q.roches.length ? plat(1) : rien, Rc: q.roches.length ? plat(2) : rien, C3: hex('#808080'), C4: hex('#181420'), gs: 0, lave: 0, eau: 0, neige: 0, facettes: 0.08, soleil: q.sol ? [0.6, 0.75, -0.25] : [0.55, 0.7, 0.6], brume: q.brume ?? 0, bh: q.bh ?? 1, ech: 2.4, fissure: 9, trv: q.trv ?? 0.7, ...col(q.coul), ...q.opt };
  const d = await p.evaluate(([w, h, u]) => window.peint(w, h, u), [W * S, H * S, u]); await ecris(nom, Buffer.from(d.split(',')[1], 'base64'), W, H);
};
const veut = (n) => quoi[0] === 'tout' || quoi.includes(n);
for (const [n, q] of Object.entries(SALLE)) if (veut(n)) await sort(n, q);
for (const [n, [genre, l, h, t]] of Object.entries(MEUBLES)) if (veut(n)) for (let s = 0; s < 3; s++) await sort(`${n}-${s}`, { larg: l, haut: h, roches: [[[l / 2, 0, 0, 7 + s], [...t, 0], [genre, s, 0, 0]]], coul: STYLES[s] });
if (veut('jambes')) for (const [i, [Cs, C3, C4, Cl]] of JAMBES.entries()) await sort(`jambes-${i}`, { larg: 1.4, haut: 1.5, roches: [[[0.7, 0, 0, 5], [1, 1.4, 0.5, 0], [31, i, 0, 0]]], coul: { Cs, C3, C4, Cb: C3, Cl, Ck: i === 7 || i === 6 ? '#c89a4c' : '#a89cc4', Cn: '#0c0816' }, opt: { facettes: 0.02 } });
for (const [n, f, w, h] of [['vitrail', vitrail, 230, 330], ['tapis', tapis, 620, 190]]) if (veut(n)) for (let s = 0; s < 3; s++) await ecris(`${n}-${s}`, Buffer.from(f(s)), w * E, h * E);
console.log((total / 1e6).toFixed(2), 'Mo'); process.exit(0);
