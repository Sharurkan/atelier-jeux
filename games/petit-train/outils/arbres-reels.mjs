// Chaque arbre du couloir, d'après le relevé laser du SPW (hauteur = surface - sol) : sommets des houppiers, hors maisons et voies.
// La photo infrarouge distingue les arbres toujours verts (pin, lierre, laurier) : sombres dans le proche infrarouge.
//   node games/petit-train/outils/arbres-reels.mjs  ->  assets/arbres-reels.bin
// Format : par case de 256 m (E, N du jeu) : i16 case E, i16 case N, u16 nombre, puis (u8 E, u8 N, u8 hauteur × 5, u8 drapeaux).
// drapeaux : bits 0-1 vert (0..3), bit 2 rangée régulière, bit 3 étroit, bits 4-5 densité autour (0..3), bit 6 large
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { lambert, cadre as lireCadre } from './laser.mjs';
import { cadreImage as cadreTuile, DLA, DLO, N as NT } from './spw.mjs';
const sharp = createRequire(import.meta.url)('sharp');
sharp.concurrency(1);
const L = new URL('./brut/spw/laser/', import.meta.url), S = new URL('./brut/spw/', import.meta.url);
const C = lireCadre(), lire = (n) => { const b = fs.readFileSync(new URL(n + '.bin', L)); return new Int16Array(b.buffer, b.byteOffset, b.length / 2); };
const mns = lire('mns'), mnt = lire('mnt'), K = new Map(C.carres.map((k, i) => [k, i]));
const l = JSON.parse(fs.readFileSync(new URL('../assets/ligne.json', import.meta.url))), O = l.origin, KX = Math.cos((O.lat * Math.PI) / 180) * 111320, { fe, fn } = l.rot;
const bin = fs.readFileSync(new URL('../assets/ligne.bin', import.meta.url)), arr = (n) => { const e = l.index.find((q) => q.name === n); return new Float32Array(bin.buffer.slice(bin.byteOffset + e.off, bin.byteOffset + e.off + e.len * 4)); };
// jeu (x, z) -> indices (colonne, ligne) du relevé
const px = (E, N) => { const [X, Y] = lambert(O.lat + N / 110540, O.lon + E / KX); return [X - C.x0, C.y0 - Y]; };
const jeu = (x, z) => [x * fn - z * fe, -x * fe - z * fn];
const masque = new Uint8Array(mns.length), idx = (i, j) => { const k = K.get((i >> 8) + (j >> 8) * 1000); return k === undefined ? -1 : k * 65536 + (j & 255) * 256 + (i & 255); };
// maisons (avec un bord de 1,3 m)
const B = arr('buildings');
for (let q = 0; q < B.length; q += 8) {
  const [x, z, w, d, an] = B.subarray(q + 1, q + 6), c = Math.cos(an), s = Math.sin(an), a = w / 2 + 1.3, b = d / 2 + 1.3, nu = Math.ceil(a * 2.5), nv = Math.ceil(b * 2.5);
  const P = (p, r) => px(...jeu(x + c * p - s * r, z + s * p + c * r)), o = P(0, 0), u = P(1, 0), v = P(0, 1);
  for (let i = -nu; i <= nu; i++) for (let j = -nv; j <= nv; j++) { const p = (i / nu) * a, r = (j / nv) * b, k = idx(Math.floor(o[0] + (u[0] - o[0]) * p + (v[0] - o[0]) * r), Math.floor(o[1] + (u[1] - o[1]) * p + (v[1] - o[1]) * r)); if (k >= 0) masque[k] = 1; }
}
// voies : caténaire et trains (5 m de chaque côté)
const V = arr('voies');
for (let q = 0; q + 5 < V.length; q += 5) {
  const L2 = Math.hypot(V[q + 5] - V[q], V[q + 6] - V[q + 1]);
  if (L2 > 60) continue;
  const n = Math.ceil(L2 / 2);
  for (let t = 0; t < n; t++) { const [i, j] = px(...jeu(V[q] + ((V[q + 5] - V[q]) * t) / n, V[q + 1] + ((V[q + 6] - V[q + 1]) * t) / n)); for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const k = idx(Math.floor(i) + a, Math.floor(j) + b); if (k >= 0) masque[k] = 1; } }
}
console.log('masque prêt');
const H = new Float32Array(mns.length);
for (let i = 0; i < H.length; i++) H[i] = mns[i] > -30000 && mnt[i] > -30000 && !masque[i] ? Math.max(0, (mns[i] - mnt[i]) / 10) : 0;
const h = (i, j) => { const k = idx(i, j); return k < 0 ? 0 : H[k]; };
// images infrarouges
const IR = new Map();
async function ir(la, lo) {
  const t = `${Math.floor(la / DLA)}_${Math.floor(lo / DLO)}`;
  if (!IR.has(t)) { const f = new URL(`ir-${t}.png`, S); IR.clear(); IR.set(t, fs.existsSync(f) ? await sharp(fs.readFileSync(f)).removeAlpha().raw().toBuffer() : null); }
  return [IR.get(t), cadreTuile(t)];
}
const cases = new Map();
let total = 0;
const hv = new Array(12).fill(0), verts = [0, 0, 0, 0];
for (const key of C.carres) {
  const ci = (key % 1000) * 256, cj = Math.floor(key / 1000) * 256, cand = [];
  for (let j = cj; j < cj + 256; j++) for (let i = ci; i < ci + 256; i++) {
    const v = h(i, j);
    if (v < 1.3 || v > 42) continue;
    let max = true, rug = 0, vo = 0;
    for (let a = -1; a <= 1 && max; a++) for (let b = -1; b <= 1; b++) { const q = h(i + a, j + b); if (q > v || (q === v && (b < 0 || (b === 0 && a < 0)))) { max = false; break; } }
    if (!max) continue;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const q = h(i + a, j + b); if (q > 0.6) vo++; rug += Math.abs(q - (h(i + a - 1, j + b) + h(i + a + 1, j + b) + h(i + a, j + b - 1) + h(i + a, j + b + 1)) / 4); }
    if (vo < 5 || rug / 25 < (v < 3 ? 0.12 : 0.35)) continue; // pylône, poteau, toit, bâche
    cand.push([v, i, j, vo]);
  }
  cand.sort((a, b) => b[0] - a[0]);
  const pris = new Map(), gar = [];
  for (const c of cand) {
    const r = c[0] < 4 ? 1.9 : 1.1 + 0.17 * c[0], g = 8, gi = Math.floor(c[1] / g), gj = Math.floor(c[2] / g);
    let ok = true;
    for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) for (const q of pris.get((gi + a) * 100000 + gj + b) || []) if (Math.hypot(q[1] - c[1], q[2] - c[2]) < r) { ok = false; break; }
    if (!ok) continue;
    const k = gi * 100000 + gj;
    if (!pris.has(k)) pris.set(k, []);
    pris.get(k).push(c); gar.push(c);
  }
  // géographie locale du carré (affine)
  const inv = (() => { // indices -> E, N
    const E0 = 0, p = [[0, 0], [1000, 0], [0, 1000]]; // repère E, N autour du centre du carré
    const X = C.x0 + ci + 128, Y = C.y0 - cj - 128;
    let E = 0, N = 0;
    for (let t = 0; t < 12; t++) { const [a, b] = lambert(O.lat + N / 110540, O.lon + E / KX); E += X - a; N += Y - b; }
    const o = px(E, N), u = px(E + 100, N), v = px(E, N + 100), a = (u[0] - o[0]) / 100, b = (v[0] - o[0]) / 100, c = (u[1] - o[1]) / 100, d = (v[1] - o[1]) / 100, D = a * d - b * c;
    return (i, j) => { const x = i - o[0], y = j - o[1]; return [E + (d * x - b * y) / D, N + (-c * x + a * y) / D]; };
  })();
  for (const c of gar) {
    const [v, i, j] = c, [E, N] = inv(i + 0.5, j + 0.5);
    // forme : part du disque couverte à mi-hauteur
    const r = Math.max(2, v * 0.22);
    let d = 0, n = 0;
    for (let a = -Math.ceil(r); a <= r; a++) for (let b = -Math.ceil(r); b <= r; b++) if (a * a + b * b <= r * r) { n++; if (h(i + a, j + b) > v * 0.42) d++; }
    const proches = gar.filter((q) => q !== c && Math.abs(q[1] - i) < 22 && Math.abs(q[2] - j) < 22 && q[0] > 3);
    const pareils = proches.filter((q) => Math.abs(q[0] - v) < 0.09 * v).length;
    const regulier = v > 15 && proches.length >= 3 && pareils / proches.length > 0.62;
    const la = O.lat + N / 110540, lo = O.lon + E / KX;
    let pir = 255;
    const [im, cd] = await ir(la, lo);
    if (im) {
      const X = Math.floor(((lo - cd[0]) / (cd[2] - cd[0])) * NT), Y = Math.floor(((cd[3] - la) / (cd[3] - cd[1])) * NT);
      let R = 0, G = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const o = (Math.min(NT - 1, Math.max(0, Y + b)) * NT + Math.min(NT - 1, Math.max(0, X + a))) * 3; R += im[o]; G += im[o + 1]; }
      const nd = (R - G) / (R + G + 1);
      hv[Math.max(0, Math.min(11, Math.floor(nd * 15 + 2)))]++;
      pir = Math.round(R / 9);
    }
    const cE = Math.floor(E / 256), cN = Math.floor(N / 256), kk = cE + ',' + cN;
    if (!cases.has(kk)) cases.set(kk, []);
    cases.get(kk).push([Math.floor(E - cE * 256), Math.floor(N - cN * 256), Math.min(255, Math.round(v * 5)), (regulier ? 4 : 0) | (d / n < 0.5 ? 8 : 0) | (Math.min(3, Math.floor(proches.length / 5)) << 4) | (d / n > 0.93 ? 64 : 0), pir]);
    total++;
  }
}
// photo prise en feuilles (printemps 2025) : les conifères et le lierre y sont les plus sombres dans le proche infrarouge
const PIR = [...cases.values()].flat().filter((q) => q[2] > 20).map((q) => q[4]).sort((a, b) => a - b), seuil = (p) => PIR[Math.floor(PIR.length * p)];
const S1 = seuil(0.05), S2 = seuil(0.1), S3 = seuil(0.2);
for (const t of cases.values()) for (const q of t) { const v = q[4] <= S1 ? 3 : q[4] <= S2 ? 2 : q[4] <= S3 ? 1 : 0; q[3] |= v; verts[v]++; q.length = 4; }
console.log('proche infrarouge, seuils', S1, S2, S3, 'médiane', seuil(0.5));
const out = [];
for (const [k, t] of cases) { const [e, n] = k.split(',').map(Number), b = Buffer.alloc(6 + t.length * 4); b.writeInt16LE(e, 0); b.writeInt16LE(n, 2); b.writeUInt16LE(t.length, 4); t.forEach((q, i) => b.set(q, 6 + i * 4)); out.push(b); }
const tout = Buffer.concat(out);
fs.writeFileSync(new URL('../assets/arbres-reels.bin', import.meta.url), tout);
console.log(total, 'arbres', Math.round(tout.length / 1024), 'Ko ; verdure', verts, 'ndvi', hv.join(' '));
