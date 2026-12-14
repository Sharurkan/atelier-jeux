// Vrai sol pour la version PC : relief laser (MNT 1 m du SPW, lissé, un point tous les 5 m) et photo aérienne nettoyée
// (maisons, arbres et ombres effacés d'après le relevé laser, couleurs ramenées en hiver). Licence CC-BY 4.0, voir CREDITS.
//   node games/petit-train/outils/sol-reel.mjs relief | photo | loin
// -> assets/sol/relief.bin (dégonflé dans le jeu), assets/sol/<i>_<j>.webp (1152 m), assets/sol/loin.webp, assets/sol/index.json
import fs from 'node:fs';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { lambert } from './laser.mjs';
import { liste, cadreImage } from './spw.mjs';
const sharp = createRequire(import.meta.url)('sharp');
sharp.concurrency(1); sharp.cache(false);
const ICI = (f) => fileURLToPath(new URL(f, import.meta.url)), S = ICI('../assets/sol/');
const LAT = 50.4536, LON = 3.9425, KX = Math.cos((LAT * Math.PI) / 180) * 111320, KY = 110540;
const chemin = JSON.parse(fs.readFileSync(ICI('./brut/spw/chemin.json'))), VOIE = chemin.map(([la, lo]) => [(lo - LON) * KX, (la - LAT) * KY]);
const C = JSON.parse(fs.readFileSync(ICI('./brut/spw/laser/cadre.json'))), K = new Map(C.carres.map((k, i) => [k, i]));
const lire = (n) => { const b = fs.readFileSync(ICI(`./brut/spw/laser/${n}.bin`)); return new Int16Array(b.buffer, b.byteOffset, b.length / 2); };
const val = (T, i, j) => { const k = K.get((i >> 8) + (j >> 8) * 1000); return k === undefined ? -32768 : T[k * 65536 + (j & 255) * 256 + (i & 255)]; };
// E, N -> pixel du relevé : affine par carré de 1 km (erreur < 5 cm)
const AF = new Map();
function px(E, N) {
  const a = Math.floor(E / 1000), b = Math.floor(N / 1000), k = a * 10007 + b;
  let A = AF.get(k);
  if (!A) { const f = (e, n) => { const [x, y] = lambert(LAT + n / KY, LON + e / KX); return [x - C.x0, C.y0 - y]; }, o = f(a * 1000, b * 1000), u = f(a * 1000 + 1000, b * 1000), v = f(a * 1000, b * 1000 + 1000); AF.set(k, (A = [o[0], o[1], (u[0] - o[0]) / 1000, (u[1] - o[1]) / 1000, (v[0] - o[0]) / 1000, (v[1] - o[1]) / 1000])); }
  const e = E - a * 1000, n = N - b * 1000;
  return [A[0] + A[2] * e + A[4] * n, A[1] + A[3] * e + A[5] * n];
}
const dVoie = (E, N) => { let m = 1e18; for (const p of VOIE) { const d = (p[0] - E) ** 2 + (p[1] - N) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
const quoi = process.argv[2], idx = fs.existsSync(S + 'index.json') ? JSON.parse(fs.readFileSync(S + 'index.json')) : {};
const index = () => fs.writeFileSync(S + 'index.json', JSON.stringify(idx));

// entiers 16 bits prédits par leurs voisins, octets séparés puis compressés
function range(T, w) {
  const n = T.length, b = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) { const x = i % w, y = (i / w | 0) % w, g = x ? T[i - 1] : 0, h = y ? T[i - w] : 0, d = x && y ? T[i - w - 1] : 0, v = (T[i] - (x && y ? g + h - d : g || h)) | 0, z = ((v << 1) ^ (v >> 31)) & 65535; b[i] = z & 255; b[n + i] = z >> 8; }
  return zlib.deflateRawSync(b, { level: 9 });
}

if (quoi === 'relief') {
  const mnt = lire('mnt'), PAS = 5, COTE = 64; // carrés de 320 m
  const T = new Set();
  for (const [E, N] of VOIE) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const i = Math.floor(E / 320) + a, j = Math.floor(N / 320) + b; if (Math.hypot((i + 0.5) * 320 - E, (j + 0.5) * 320 - N) < 900) T.add(i * 10007 + j); }
  const L = [...T].map((k) => { const i = Math.round(k / 10007); return [i, k - i * 10007]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const out = new Int16Array(L.length * 4096), ok = [];
  let trous = 0;
  L.forEach(([ti, tj], q) => {
    for (let b = 0; b < COTE; b++) for (let a = 0; a < COTE; a++) {
      const [x, y] = px((ti * COTE + a) * PAS, (tj * COTE + b) * PAS), X = Math.floor(x), Y = Math.floor(y);
      let s = 0, p = 0;
      for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const v = val(mnt, X + i, Y + j); if (v > -30000) { const w = Math.exp(-(i * i + j * j) / 11); s += v * w; p += w; } }
      if (p < 0.5) trous++;
      out[q * 4096 + b * COTE + a] = p < 0.5 ? -32768 : Math.round((s / p) * 5); // 2 cm
    }
  });
  for (let q = 0; q < L.length; q++) { let m = 0, n = 0; for (let i = 0; i < 4096; i++) { const v = out[q * 4096 + i]; if (v > -32768) { m += v; n++; } } m = n ? Math.round(m / n) : -32768; if (n) for (let i = 0; i < 4096; i++) if (out[q * 4096 + i] === -32768) out[q * 4096 + i] = out[q * 4096 + i - 1] > -32768 && i % 64 ? out[q * 4096 + i - 1] : m; if (n > 3000) ok.push(q); }
  const O2 = new Int16Array(ok.length * 4096); ok.forEach((q, i) => O2.set(out.subarray(q * 4096, q * 4096 + 4096), i * 4096));
  const z = range(O2, 64); fs.writeFileSync(S + 'relief.bin', z);
  // au loin : relief SRTM tous les 60 m, recalé sur le laser
  const H = [3, 4].map((l) => fs.readFileSync(ICI(`./brut/N50E00${l}.hgt`))), n = Math.sqrt(H[0].length / 2);
  const srtm = (E, N) => { const la = LAT + N / KY, lo = LON + E / KX, h = H[lo >= 4 ? 1 : 0], x = (lo - Math.floor(lo)) * (n - 1), y = (51 - la) * (n - 1), i = Math.min(n - 2, Math.floor(x)), j = Math.min(n - 2, Math.floor(y)), r = (a, b) => { const v = h.readInt16BE((b * n + a) * 2); return v < -100 ? 30 : v; }, u = x - i, v = y - j; return (r(i, j) * (1 - u) + r(i + 1, j) * u) * (1 - v) + (r(i, j + 1) * (1 - u) + r(i + 1, j + 1) * u) * v; };
  const xs = VOIE.map((p) => p[0]), ys = VOIE.map((p) => p[1]), P = 60, e0 = Math.floor((Math.min(...xs) - 7000) / P), n0 = Math.floor((Math.min(...ys) - 7000) / P), w = Math.ceil((Math.max(...xs) + 7000) / P) - e0, h = Math.ceil((Math.max(...ys) + 7000) / P) - n0;
  const A = new Float32Array(w * h), B = new Float32Array(w * h), ec = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const E = (e0 + i) * P, N = (n0 + j) * P; let s = 0, m = 0; for (const [a, b] of [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]]) { s += srtm(E + a, N + b); m++; } A[j * w + i] = s / m; const [x, y] = px(E, N); const v = val(mnt, Math.floor(x), Math.floor(y)); B[j * w + i] = v > -30000 ? v / 10 - s / m : NaN; if (v > -30000) ec.push(v / 10 - s / m); }
  ec.sort((a, b) => a - b); const biais = ec[ec.length >> 1];
  const F = new Int16Array(w * h); let x = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { // écart moyen voisin, qui s'éteint vers le biais général
    let s = biais * 0.02, p = 0.02; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const q = B[(j + b) * w + i + a]; if (i + a >= 0 && i + a < w && j + b >= 0 && j + b < h && q === q) { const g = Math.exp(-(a * a + b * b) / 10); s += q * g; p += g; } } F[x++] = Math.round((A[j * w + i] + s / p) * 10); }
  const pad = Math.max(w, h), G = new Int16Array(pad * pad); for (let j = 0; j < h; j++) G.set(F.subarray(j * w, j * w + w), j * pad);
  fs.writeFileSync(S + 'relief-loin.bin', range(G, pad));
  Object.assign(idx, { pas: PAS, cote: COTE, carres: ok.map((q) => L[q]), loin: { pas: P, e0, n0, n: pad } }); index();
  console.log(ok.length, 'carrés', trous, 'trous', z.length >> 10, 'Ko ; loin', w, h, fs.statSync(S + 'relief-loin.bin').size >> 10, 'Ko, biais', biais.toFixed(2));
}

const lin = new Float32Array(256).map((_, i) => ((i / 255 + 0.055) / 1.055) ** 2.4); for (let i = 0; i < 11; i++) lin[i] = i / 255 / 12.92;
const srgb = (v) => Math.max(0, Math.min(255, 255 * (v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
// photo de printemps -> sol d'hiver : colza jaune éteint, verts ternis
function hiver(c) {
  let [r, g, b] = c;
  const l = 0.25 * r + 0.65 * g + 0.1 * b, jaune = Math.max(0, Math.min(1, (Math.min(r, g) - b * 2.2) / (l + 0.01) * 1.6 - 0.35)) * Math.min(1, l * 6);
  r += (l * 0.5 - r) * jaune * 0.8; g += (l * 0.55 - g) * jaune * 0.8; b += (l * 0.26 - b) * jaune * 0.8;
  const vert = Math.max(0, Math.min(1, (g - Math.max(r, b)) / (g + 0.01) * 4)), L2 = 0.25 * r + 0.65 * g + 0.1 * b;
  r += (L2 * 0.92 - r) * vert * 0.45; g += (L2 * 1.05 - g) * vert * 0.35; b += (L2 * 0.55 - b) * vert * 0.35;
  return [r, g, b];
}
if (quoi === 'photo') {
  const mns = lire('mns'), mnt = lire('mnt'), PX = 1.5, N = 768, M = 96, W = N + 2 * M, COTE = N * PX;
  const T = new Set();
  for (const [E, No] of VOIE) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const i = Math.floor((E + a * 620) / COTE), j = Math.floor((No + b * 620) / COTE); T.add(i + ',' + j); }
  const L = [...T].map((k) => k.split(',').map(Number)), zones = new Map(liste(chemin).map((t) => [t, cadreImage(t)]));
  const IM = new Map(), im = async (t) => { if (!IM.has(t)) { if (IM.size > 5) IM.delete(IM.keys().next().value); const f = ICI(`./brut/spw/ortho-${t}.png`); IM.set(t, fs.existsSync(f) ? await sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true }) : null); } return IM.get(t); };
  let ko = 0; const faits = [];
  for (const [ti, tj] of L) {
    const e0 = ti * COTE - M * PX, n0 = (tj + 1) * COTE + M * PX; // ligne 0 au nord
    const c = new Float32Array(W * W * 3), p = new Float32Array(W * W);
    // photo
    const la1 = LAT + n0 / KY, la0 = LAT + (n0 - W * PX) / KY, lo0 = LON + e0 / KX, lo1 = LON + (e0 + W * PX) / KX;
    for (const [t, q] of zones) {
      if (q[0] > lo1 || q[2] < lo0 || q[1] > la1 || q[3] < la0) continue;
      const I = await im(t); if (!I) continue; const { data, info } = I, iw = info.width, ih = info.height;
      for (let y = 0; y < W; y++) { const la = LAT + (n0 - (y + 0.5) * PX) / KY, v = ((q[3] - la) / (q[3] - q[1])) * ih - 0.5; if (v < 0 || v > ih - 2) continue; const yi = Math.floor(v), fv = v - yi;
        for (let x = 0; x < W; x++) { const k = y * W + x; if (p[k]) continue; const u = ((LON + (e0 + (x + 0.5) * PX) / KX - q[0]) / (q[2] - q[0])) * iw - 0.5; if (u < 0 || u > iw - 2) continue; const xi = Math.floor(u), fu = u - xi, o = (yi * iw + xi) * 3; if (data[o] + data[o + 1] + data[o + 2] > 758 || data[o] + data[o + 1] + data[o + 2] < 4) continue;
          for (let z = 0; z < 3; z++) c[k * 3 + z] = (lin[data[o + z]] * (1 - fu) + lin[data[o + 3 + z]] * fu) * (1 - fv) + (lin[data[o + iw * 3 + z]] * (1 - fu) + lin[data[o + iw * 3 + 3 + z]] * fu) * fv; p[k] = 1; } }
    }
    const vus = p.reduce((a, b) => a + b, 0); if (vus < W * W * 0.3) continue;
    // hauteurs au-dessus du sol, élargies, et ombre portée vers le nord (soleil du sud, ombre ≈ 0,9 h)
    const h = new Float32Array(W * W);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const [a, b] = px(e0 + (x + 0.5) * PX, n0 - (y + 0.5) * PX), i = Math.floor(a), j = Math.floor(b), s = val(mns, i, j), t = val(mnt, i, j); h[y * W + x] = s > -30000 && t > -30000 ? Math.max(0, (s - t) / 10) : 0; }
    const bois = new Float32Array(W * W);
    for (let x = 0; x < W; x++) { let o = 0; for (let y = W - 1; y >= 0; y--) { const k = y * W + x; o = Math.max(o - PX / 0.9, h[k] > 1.3 ? h[k] : 0); if (o > 0.4) bois[k] = 1; } }
    const masque = new Uint8Array(W * W);
    for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; if (bois[k] || bois[k - 1] || bois[k + 1] || bois[k - W] || bois[k + W]) masque[k] = 1; }
    for (let k = 0; k < W * W; k++) if (masque[k]) p[k] = 0;
    // trous remplis par le voisinage : pyramide descendante puis montante
    const P = [[c.map((v, i) => v * p[i / 3 | 0]), p, W]];
    while (P[P.length - 1][2] > 4) { const [a, q, w] = P[P.length - 1], n = w + 1 >> 1, b = new Float32Array(n * n * 3), r = new Float32Array(n * n);
      for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = (y >> 1) * n + (x >> 1); r[j] += q[i]; for (let z = 0; z < 3; z++) b[j * 3 + z] += a[i * 3 + z]; }
      for (let j = 0; j < n * n; j++) { const m = r[j]; if (m > 1) { r[j] = 1; for (let z = 0; z < 3; z++) b[j * 3 + z] /= m; } } P.push([b, r, n]); }
    let haut = P[P.length - 1]; haut = haut[0].map((v, i) => v / Math.max(1e-3, haut[1][i / 3 | 0]));
    for (let l = P.length - 2; l >= 0; l--) { const [a, q, w] = P[l], n = P[l + 1][2], o = new Float32Array(w * w * 3);
      for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = y * w + x, u = Math.max(0, Math.min(n - 1.001, (x - 0.5) / 2)), v = Math.max(0, Math.min(n - 1.001, (y - 0.5) / 2)), xi = Math.floor(u), yi = Math.floor(v), fu = u - xi, fv = v - yi, j = (yi * n + xi) * 3;
        for (let z = 0; z < 3; z++) { const m = (haut[j + z] * (1 - fu) + haut[j + 3 + z] * fu) * (1 - fv) + (haut[j + n * 3 + z] * (1 - fu) + haut[j + n * 3 + 3 + z] * fu) * fv; o[i * 3 + z] = a[i * 3 + z] + m * (1 - q[i]); } } haut = o; }
    // part boisée sur ~25 m : le sol des bois est en feuilles mortes
    const D = 8, G = Math.ceil(W / D), dens = new Float32Array(G * G); for (let k = 0; k < W * W; k++) dens[((k / W | 0) / D | 0) * G + ((k % W) / D | 0)] += (h[k] > 2.5 ? 1 : 0) / (D * D);
    const lisse = dens.map((_, k) => { let s = 0, n = 0; const x = k % G, y = k / G | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (x + a >= 0 && x + a < G && y + b >= 0 && y + b < G) { s += dens[k + b * G + a]; n++; } return s / n; });
    const out = Buffer.alloc(N * N * 3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x + M, Y = y + M, i = (Y * W + X) * 3; let q = hiver([haut[i], haut[i + 1], haut[i + 2]]);
      const u = Math.max(0, Math.min(G - 1.001, (X - D / 2) / D)), v = Math.max(0, Math.min(G - 1.001, (Y - D / 2) / D)), xi = u | 0, yi = v | 0, fu = u - xi, fv = v - yi, d = (lisse[yi * G + xi] * (1 - fu) + lisse[yi * G + xi + 1] * fu) * (1 - fv) + (lisse[yi * G + G + xi] * (1 - fu) + lisse[yi * G + G + xi + 1] * fu) * fv, b = Math.max(0, Math.min(1, (d - 0.35) / 0.35));
      const o = [0.085, 0.06, 0.036]; for (let z = 0; z < 3; z++) out[(y * N + x) * 3 + z] = srgb(q[z] + (o[z] - q[z]) * b * 0.85); }
    const inf = await sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 62 }).toFile(S + `${ti}_${tj}.webp`);
    ko += inf.size / 1024; faits.push([ti, tj]); if (faits.length % 10 === 0) console.log(faits.length, '/', L.length, Math.round(ko), 'Ko');
  }
  Object.assign(idx, { photo: COTE, photos: faits }); index(); console.log('fini', faits.length, 'photos', Math.round(ko), 'Ko');
}

if (quoi === 'loin') { // toute la région à 8 m par pixel
  const { e0, n0, pas } = idx.loin, xs = VOIE.map((p) => p[0]), ys = VOIE.map((p) => p[1]), W = Math.max(...xs) + 7000 - e0 * pas, H = Math.max(...ys) + 7000 - n0 * pas, P = 10, w = Math.round(W / P), h = Math.round(H / P), B = 2000, M = [];
  const f0 = ICI('./brut/spw/loin-');
  for (let y = 0; y < h; y += B) for (let x = 0; x < w; x += B) {
    const bw = Math.min(B, w - x), bh = Math.min(B, h - y), f = f0 + x + '_' + y + '.png';
    if (!fs.existsSync(f)) {
      const E = e0 * pas + x * P, Nh = n0 * pas + H - y * P, bb = [LON + E / KX, LAT + (Nh - bh * P) / KY, LON + (E + bw * P) / KX, LAT + Nh / KY];
      // le serveur garde des degrés carrés : image demandée au bon rapport, sans déformation
      const bwD = bb[2] - bb[0], bhD = bb[3] - bb[1], sy = Math.round((bw * bhD) / bwD);
      const r = await fetch('https://geoservices.wallonie.be/arcgis/rest/services/IMAGERIE/ORTHO_2025_PRINTEMPS/MapServer/export', { method: 'POST', body: new URLSearchParams({ bbox: bb.join(), bboxSR: 4326, imageSR: 4326, size: `${bw},${sy}`, format: 'jpgpng', f: 'image', transparent: 'false' }) });
      const t = r.headers.get('content-type'); if (!r.ok || !t.startsWith('image')) throw new Error(r.status + ' ' + (await r.text()).slice(0, 200));
      fs.writeFileSync(f, await sharp(Buffer.from(await r.arrayBuffer())).resize(bw, bh, { fit: 'fill' }).removeAlpha().png().toBuffer()); console.log(x, y, bw, bh); await new Promise((z) => setTimeout(z, 1500));
    }
    M.push({ input: f, left: x, top: y });
  }
  const { data } = await sharp({ create: { width: w, height: h, channels: 3, background: '#4d5038' } }).composite(M).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < w * h; i++) { const o = i * 3; let a = data[o], b = data[o + 1], c = data[o + 2]; if (a + b + c > 752 || a + b + c < 6) { a = 84; b = 92; c = 62; } const q = hiver([lin[a], lin[b], lin[c]]); for (let z = 0; z < 3; z++) data[o + z] = srgb(q[z]); }
  const r = await sharp(data, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 45 }).toFile(S + 'loin.webp');
  idx.vue = { e: e0 * pas, n: n0 * pas, w: w * P, h: h * P }; index(); console.log('loin', w, h, r.size >> 10, 'Ko');
}
