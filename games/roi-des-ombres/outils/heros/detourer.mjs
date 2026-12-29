// Détoure une illustration du héros et sépare l'épée. node outils/heros/detourer.mjs <n> : écrit assets/tenues/<n>-corps.webp et <n>-epee.webp
import sharp from 'sharp'; import { TENUES } from './tenues.mjs';
const n = process.argv[2], T = TENUES[n], ICI = new URL('.', import.meta.url).pathname, A = ICI + '../../assets/tenues/';
const m0 = await sharp(`${ICI}sources/${T.source ?? n}.webp`).metadata(), W = m0.width, H = m0.height, svg = (s) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${s}</svg>`);
const SRC = `${ICI}sources/${T.source ?? n}.webp`, C = T.morceau;
const calques = C ? [{ input: svg(C.avant) }, { input: await sharp(await sharp(SRC).extract({ left: C.x, top: C.y, width: C.l, height: C.h }).ensureAlpha().toBuffer()).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${C.l}" height="${C.h}"><path transform="translate(${-C.x - C.dx} ${-C.y - C.dy})" d="${T.lame}"/></svg>`), blend: 'dest-in' }]).png().toBuffer(), left: C.x + C.dx, top: C.y + C.dy }] : [];
const d = await sharp(await sharp(SRC).composite([...calques, { input: svg((T.gommes ?? '') + (T.dessus ?? '')) }]).png().toBuffer()).removeAlpha().raw().toBuffer(), N = W * H, F = new Uint8Array(N);
// 1. fond, halo et ombre au sol : de proche en proche depuis les bords
const PEINT = T.protege && await sharp(svg(T.dessus)).ensureAlpha().extractChannel(3).raw().toBuffer(); // protege : ce qui est peint n'est jamais pris pour le fond (violets vifs)
const fond = (i) => { if (PEINT?.[i] > 200) return false; const r = d[i * 3], g = d[i * 3 + 1], b = d[i * 3 + 2]; return (g - r > 20 && g > 50) || b - r > 62 || (g - r > 13 && g >= b - 4 && g > 34) || (i / W > T.ombre && g - r > 7 && g > 38); };
const S = [], met = (x, y, sur) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (!F[i] && (sur || fond(i))) { F[i] = 1; S.push(i); } };
for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) { met(x, k, 1); met(x, H - 1 - k, 1); } for (let y = 0; y < H; y++) for (let k = 0; k < 2; k++) { met(k, y, fond((y * W) + 3)); met(W - 1 - k, y, 1); }
for (const [x, y] of T.graines) met(x, y);
while (S.length) { const i = S.pop(), x = i % W, y = (i / W) | 0; met(x + 1, y); met(x - 1, y); met(x, y + 1); met(x, y - 1); }
// 2. îlots oubliés : on ne garde que les grandes pièces
const V = new Uint8Array(N); for (let s = 0; s < N; s++) if (!F[s] && !V[s]) { const P = [s]; V[s] = 1; for (let q = 0; q < P.length; q++) { const i = P[q], x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !F[j] && !V[j]) { V[j] = 1; P.push(j); } } if (P.length < 400) for (const i of P) F[i] = 1; }
// 2 bis. la lame, blanche sur vert pâle, suit un contour tracé à la main
const trace = (t) => sharp(svg(t)).ensureAlpha().extractChannel(3).raw().toBuffer(), LAME = T.lame && await trace(`<path d="${T.lame}"/>`), AUTOUR = T.lame && await trace(`<polygon points="${T.autour}"/>`);
if (LAME) for (let i = 0; i < N; i++) if (AUTOUR[i] > 127) F[i] = LAME[i] > 127 ? 0 : 1;
// 3. bord doux : le trait noir se mélange au fond ; sa part se lit dans la clarté
const lum = (i) => .3 * d[i * 3] + .59 * d[i * 3 + 1] + .11 * d[i * 3 + 2]; const o = Buffer.alloc(N * 4);
const pres = (i, R, v) => { const x = i % W, y = (i / W) | 0; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && F[Y * W + X] === v) return true; } return false; };
for (let i = 0; i < N; i++) {
  const x = i % W, y = (i / W) | 0; let [r, g, b] = [d[i * 3], d[i * 3 + 1], d[i * 3 + 2]], a = 1;
  if (F[i]) {
    a = 0; const [x0, y0, x1, y1] = T.fins, fin = x > x0 && x < x1 && y > y0 && y < y1;
    if ((fin || y < T.ombre) && pres(i, fin ? 14 : 2, 0)) { let s = 0, c = 0; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const j = i + v * W + u; if (j >= 0 && j < N && F[j]) { const l = lum(j); if (l > s) s = l; c++; } } a = c ? 1 - lum(i) / s : 0; a = Math.max(0, Math.min(1, (a - (fin ? .10 : .16)) * 1.25)); if (b - g > 25) a *= .4; r = 14; g = 14; b = 19; }
  } else if (pres(i, 2, 1)) { g = Math.min(g, (r + b) / 2 + 3); b = Math.min(b, Math.max(r, g) + 34); }
  o[i * 4] = r; o[i * 4 + 1] = g; o[i * 4 + 2] = b; o[i * 4 + 3] = 255 * a;
}
// teinte : un habit gris prend une couleur, sauf sous les pièces peintes par-dessus
for (const t of [T.teinte ?? []].flat()) { const Z = await trace(`<path d="${t.zone}"/>`), S2 = await trace(T.dessus); for (let i = 0; i < N; i++) { const l = lum(i), p = (Z[i] / 255) * (1 - S2[i] / 255) * Math.max(0, Math.min(1, (l - 34) / 16)) * Math.max(0, Math.min(1, (185 - l) / 30)) * (!t.peau && d[i * 3] - d[i * 3 + 2] > 12 ? 0 : 1); if (p) for (let c = 0; c < 3; c++) o[i * 4 + c] += (l * t.coul[c] - o[i * 4 + c]) * p; } }
// 3 bis. accord avec les monstres : contour lissé, trait d'encre, ombres indigo et couleurs un peu plus franches
const plein = Buffer.alloc(N); for (let i = 0; i < N; i++) plein[i] = F[i] ? 0 : 255;
const flou = await sharp(plein, { raw: { width: W, height: H, channels: 1 } }).blur(1.6).extractChannel(0).raw().toBuffer(), pas = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, ENCRE = [15, 13, 30];
for (let i = 0; i < N; i++) {
  const x = i % W, y = (i / W) | 0, [x0, y0, x1, y1] = T.fins, fin = x > x0 && x < x1 && y > y0 && y < y1, v = flou[i] / 255, k = i * 4;
  const l = (.3 * o[k] + .59 * o[k + 1] + .11 * o[k + 2]) / 255, nuit = (1 - l) ** 2 * (T.accord ?? 1);
  for (let c = 0; c < 3; c++) { let w = o[k + c]; w = l * 255 + (w - l * 255) * 1.16; w += nuit * [3, 2, 22][c] + (1 - Math.abs(2 * l - 1)) * [-5, -1, 13][c] * (T.accord ?? 1); if (!fin) w = ENCRE[c] + (w - ENCRE[c]) * pas(.55, .92, v); o[k + c] = Math.max(0, Math.min(255, w)); }
  if (!fin) o[k + 3] = 255 * pas(.18, .5, v);
}
// 4. l'épée d'un côté, le corps de l'autre
const M = await sharp(svg(T.epee.map((p) => `<polygon points="${p}" fill="#fff"/>`).join(''))).blur(.5).ensureAlpha().extractChannel(3).raw().toBuffer(); const corps = Buffer.from(o), lame = Buffer.from(o);
for (let i = 0; i < N; i++) { corps[i * 4 + 3] = o[i * 4 + 3] * (1 - M[i] / 255); lame[i * 4 + 3] = o[i * 4 + 3] * M[i] / 255; }
const raw = { raw: { width: W, height: H, channels: 4 } }, L = Math.round(W * T.ech), Ha = Math.round(H * T.ech), [p, q, e] = T.manche;
const cadre = async (buf, f, rigide, pivot = T.prise) => {
  const k = T.pose ? 2 : 1, l = Math.round(W * T.ech * k), h = Math.round(H * T.ech * k), x = T.dx * k, y = T.dy * k, g = Math.max(0, -x), v = Math.max(0, -y), CW = 706 * k, CH = 1022 * k;
  const im = await sharp(buf).resize(l, h, { kernel: 'lanczos3' }).extract({ left: g, top: v, width: Math.min(l - g, CW - Math.max(0, x)), height: Math.min(h - v, CH - Math.max(0, y)) }).png().toBuffer();
  let r = sharp({ create: { width: CW, height: CH, channels: 4, background: '#0000' } }).composite([{ input: im, left: Math.max(0, x), top: Math.max(0, y) }]);
  if (T.pose) { // chaque point d'arrivée cherche son point de départ, de proche en proche ; l'épée suit la main sans se tordre
    const s = await r.raw().toBuffer(), z = Buffer.alloc(CW * CH * 4), [mx, my] = pivot, [ax, ay] = T.pose(mx, my), at = [0, 0, 0, 0];
    for (let Y = 0; Y < CH; Y++) for (let X = 0; X < CW; X++) {
      const tx = X / 2, ty = Y / 2; let px = tx, py = ty;
      if (rigide) { px = mx + (tx - ax) / (T.echelle ?? 1); py = my + (ty - ay) / (T.echelle ?? 1); } else for (let n = 0; n < 14; n++) { const [qx, qy] = T.pose(px, py); px += (tx - qx) * .9; py += (ty - qy) * .9; }
      px *= 2; py *= 2; const x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0; if (x0 < 0 || y0 < 0 || x0 >= CW - 1 || y0 >= CH - 1) continue; at.fill(0);
      for (const [ox, oy, p] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) { const i = ((y0 + oy) * CW + x0 + ox) * 4, w = s[i + 3] * p; at[0] += s[i] * w; at[1] += s[i + 1] * w; at[2] += s[i + 2] * w; at[3] += w; }
      const i = (Y * CW + X) * 4; if (at[3] > .5) for (let c = 0; c < 3; c++) z[i + c] = at[c] / at[3]; z[i + 3] = at[3];
    }
    r = sharp(await sharp(z, { raw: { width: CW, height: CH, channels: 4 } }).resize(706, 1022).png().toBuffer());
  }
  await r.webp({ quality: 90, alphaQuality: 96 }).toFile(f);
};
if (T.pose) console.log('prise et poing à reporter dans roi.js :', JSON.stringify([T.prise, ...T.poing].map(([x, y]) => T.pose(x, y).map(Math.round))));
await cadre(await sharp(corps, raw).png().toBuffer(), `${A}${n}-corps.webp`);
await cadre(await sharp(svg(`<polyline points="${p} ${q}" stroke="#141318" stroke-width="${e}" fill="none"/>`)).composite([{ input: await sharp(lame, raw).png().toBuffer() }]).png().toBuffer(), `${A}${n}-epee.webp`, true);
if (T.second) {
  for (const p of ['bras', 'dague']) await cadre(await sharp(svg(T.second[p])).png().toBuffer(), `${A}${n}-${p}.webp`, true, [T.second.coude[0] * T.ech + T.dx, T.second.coude[1] * T.ech + T.dy]);
  const [cx, cy] = T.second.coude, [ax, ay] = T.pose(cx * T.ech + T.dx, cy * T.ech + T.dy); console.log('second bras (coude, main, poing) :', JSON.stringify([T.second.coude, T.second.main, ...T.second.poing].map(([x, y]) => [Math.round(ax + (x - cx) * T.ech * T.echelle), Math.round(ay + (y - cy) * T.ech * T.echelle)])));
}

if (T.assemble) await (await import('./assembler.mjs')).assemble(+n);
