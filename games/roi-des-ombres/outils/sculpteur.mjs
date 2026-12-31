// node sculpteur.mjs loup loup,blanc,croc <dossier> [finesse] : premier mot = le dossier de la sculpture (loup, araignee). Sort <id>-0.png (repos), <id>-1.png (attaque) et <id>.json, comme pantin.mjs
import { chromium } from 'playwright'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import sharp from 'sharp'; import { fileURLToPath } from 'node:url';
import { lisse } from './bestiaire/lisse.mjs';
const [,, quoi, ids, dos = 's', E = '4'] = process.argv, ech = +E, D = fileURLToPath(new URL('.', import.meta.url)).replaceAll('\\', '/'); const { BETES, CONTOURS = {}, TRAITS = {}, vue, plus = () => '', remplace, lieu, os, film } = await import(`./${quoi}/betes.mjs`); mkdirSync(dos, { recursive: true });
const minuteur = setTimeout(() => { console.log('délai dépassé'); process.exit(1); }, 110000);
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), f = (x) => x.toFixed(2), V = (q) => `vec2(${f(q[0])},${f(q[1])})`;
const poly = (nom, P) => { const Q = lisse(P), n = Q.length, xs = Q.map((q) => q[0]), ys = Q.map((q) => q[1]), a = [Math.min(...xs), Math.min(...ys)], b = [Math.max(...xs), Math.max(...ys)];
  return `const vec2 P${nom}[${n}]=vec2[${n}](${Q.map(V).join(',')});\nfloat ${nom}(vec2 p){vec2 b=abs(p-${V([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])})-${V([(b[0] - a[0]) / 2, (b[1] - a[1]) / 2])};float bd=length(max(b,0.));if(bd>16.)return bd;float d=1e9,s=1.;for(int i=0,j=${n - 1};i<${n};j=i,i++){vec2 e=P${nom}[j]-P${nom}[i],w=p-P${nom}[i];vec2 v=w-e*clamp(dot(w,e)/max(dot(e,e),1e-6),0.,1.);d=min(d,dot(v,v));bvec3 k=bvec3(p.y>=P${nom}[i].y,p.y<P${nom}[j].y,e.x*w.y>e.y*w.x);if(all(k)||all(not(k)))s=-s;}return s*sqrt(d);}\n`; };
const trait = (nom, L) => `float TR_${nom}(vec2 p){float d=1e3;${L.map((l) => { const Q = lisse(l, false); return Q.slice(1).map((q, i) => { const u = (i + .5) / (Q.length - 1); return `d=min(d,seg(p,${V(Q[i])},${V(q)})-${f(Math.max(.12, 1.35 * Math.sin(Math.PI * Math.min(1, .12 + u * .95))))});`; }).join(''); }).join('')}return d;}\n`;
const plan = Object.entries(CONTOURS).map(([k, P]) => poly(k, P)).join('') + Object.entries(TRAITS).map(([k, L]) => trait(k, L)).join('');
const W = vue[2] * ech, Ha = vue[3] * ech;
const nav = await chromium.launch({ ...(process.platform === 'win32' ? {} : { channel: 'chromium' }), args: [`--use-angle=${process.env.ANGLE ?? (process.platform === 'win32' ? 'd3d11' : 'metal')}`, '--enable-gpu', '--ignore-gpu-blocklist'] });
const style = readFileSync(D + 'bestiaire/anime.glsl', 'utf8'), base = readFileSync(`${D}${quoi}/sculpt.glsl`, 'utf8');
for (const id of ids.split(',')) {
  const B = BETES[id]; let sc = base.replace('//CONTOURS', plan + plus({ lisse, f, V })); for (const [a, b] of Object.entries(remplace(B, f))) sc = sc.replaceAll(a, b);
  const p = await nav.newPage({ viewport: { width: W, height: Ha } }); p.on('console', (m) => console.log(id, m.text().slice(0, 700)));
  await p.setContent(`<body style="margin:0;background:transparent"><canvas id=c width=${W} height=${Ha} style="display:block"></canvas>`);
  const par = { vue, feu: 0, pantin: 1, ...B.par, C10: hex('#4a3038'), ...Object.fromEntries(Object.entries(B.coul).map(([k, c]) => [k, hex(c)])) };
  await p.evaluate(({ sc, st, W, H }) => {
    const g = document.getElementById('c').getContext('webgl2', { preserveDrawingBuffer: true }); g.getExtension('EXT_color_buffer_float');
    const mk = (f) => { const P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [g.FRAGMENT_SHADER, f]]) { const S = g.createShader(t); g.shaderSource(S, s); g.compileShader(S); if (!g.getShaderParameter(S, g.COMPILE_STATUS)) console.log(g.getShaderInfoLog(S)); g.attachShader(P, S); } g.bindAttribLocation(P, 0, 'a'); g.linkProgram(P); return P; };
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const F = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, F); const T = [0, 1, 2].map((i) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, W, H); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0); return t; }); g.drawBuffers([0, 1, 2].map((i) => g.COLOR_ATTACHMENT0 + i));
    const A = mk(sc), S = mk(st); g.viewport(0, 0, W, H);
    const uni = (P, par) => { g.useProgram(P); g.uniform2f(g.getUniformLocation(P, 'R'), W, H); for (const [k, v] of Object.entries(par)) { const l = g.getUniformLocation(P, k); if (l) Array.isArray(v) ? g['uniform' + v.length + 'fv'](l, v) : g.uniform1f(l, v); } };
    window.dessine = (par) => { g.bindFramebuffer(g.FRAMEBUFFER, F); uni(A, par); g.enable(g.SCISSOR_TEST); for (let y = 0; y < H; y += 60) { g.scissor(0, y, W, 60); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } g.disable(g.SCISSOR_TEST);
      g.bindFramebuffer(g.FRAMEBUFFER, null); uni(S, par); T.forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(g.getUniformLocation(S, 'G' + i), i); }); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); const e = g.getError(); if (e) console.log('gl', e); };
  }, { sc, st: style, W, H: Ha });
  const sur = (q) => [W - (q[0] - vue[0]) * ech, (q[1] - vue[1]) * ech], yeux = [];
  for (const pose of [0, 1]) { await p.evaluate((q) => window.dessine(q), { ...par, pose, jaw: B.jaw?.[pose] ?? 0, ...os?.(B, pose) }); await sharp(await p.screenshot({ omitBackground: true })).flop().png().toFile(`${dos}/${id}-${pose}.png`); yeux[pose] = pose && B.yeuxA ? B.yeuxA.map(([x, y, r]) => [...sur([x, y]), r * ech * 2]) : B.yeux.map(([x, y, r]) => [...sur(lieu(B, [x, y], pose, 1)), r * ech * 2]); }
  writeFileSync(`${dos}/${id}.json`, JSON.stringify({ pied: sur(B.pied), yeux, w: W, h: Ha, tete: sur(lieu(B, B.tete, 0, 1)), teteA: sur(lieu(B, B.tete, 1, 1)), torse: sur(B.torse), dos: sur(B.dos), ech }));
  // le film : toutes les images des mouvements (poses.mjs du dossier), nommées <id>-<mouvement><n>.png, et où sont l'œil et la tête
  if (film && process.argv[6] !== 'sans') { const J = {}; for (const [nom, poses] of Object.entries(film(B))) { J[nom] = []; for (const [i, q] of poses.entries()) { await p.evaluate((u) => window.dessine(u), { ...par, ...q.uni }); await sharp(await p.screenshot({ omitBackground: true })).flop().png().toFile(`${dos}/${id}-${nom}${i}.png`); J[nom].push({ yeux: B.yeux.map(([x, y, r]) => [...sur(q.tete([x, y])), r * ech * 2]), tete: sur(q.tete(B.tete)), dos: sur(q.corps(B.dos)), tour: q.tour, ...(q.bouche || B.bouche ? { bouche: sur(q.bouche ?? q.tete(B.bouche)) } : {}) }); } } writeFileSync(`${dos}/${id}-film.json`, JSON.stringify(J)); }
  await p.close();
}
clearTimeout(minuteur); process.exit(0);
