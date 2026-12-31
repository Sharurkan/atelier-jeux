// Range une grande image dans le format que la carte graphique lit directement : quatre fois moins de mémoire, sans perdre en taille.
// S3TC (DXT5) sur ordinateur, ETC2 sur tablette et téléphone. Tourne dans un travailleur à part : le jeu ne saccade pas.
// Reçoit { n, url, etc } ; renvoie { n, cote, niveaux: [Uint8Array, …] } du plus grand au plus petit, couleurs prémultipliées, ou { n, erreur }.
const V = new Uint8Array(64); // le carré de 4 × 4 points en cours, ligne par ligne

/** Trois bits par point : où il se place entre la plus forte et la plus faible opacité. */
function alphaDXT(o, p) {
  let mi = 255, ma = 0; for (let i = 3; i < 64; i += 4) { const a = V[i]; if (a < mi) mi = a; if (a > ma) ma = a; }
  o[p] = ma; o[p + 1] = mi; let lo = 0, hi = 0;
  if (ma > mi) for (let i = 0; i < 16; i++) { const q = Math.round((ma - V[i * 4 + 3]) * 7 / (ma - mi)), c = q === 0 ? 0 : q === 7 ? 1 : q + 1; if (i < 8) lo |= c << (i * 3); else hi |= c << ((i - 8) * 3); }
  o[p + 2] = lo; o[p + 3] = lo >> 8; o[p + 4] = lo >> 16; o[p + 5] = hi; o[p + 6] = hi >> 8; o[p + 7] = hi >> 16;
}
const vers565 = (r, g, b) => (Math.round(r * 31 / 255) << 11) | (Math.round(g * 63 / 255) << 5) | Math.round(b * 31 / 255);
const borne = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const RANG = [0, 2, 3, 1]; // de la première couleur à la seconde
/** Deux couleurs, et deux mélanges : on les prend aux bouts de l'axe où les points s'étalent le plus. */
function couleurDXT(o, p) {
  let mr = 0, mg = 0, mb = 0; for (let i = 0; i < 64; i += 4) { mr += V[i]; mg += V[i + 1]; mb += V[i + 2]; } mr /= 16; mg /= 16; mb /= 16;
  let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0; for (let i = 0; i < 64; i += 4) { const r = V[i] - mr, g = V[i + 1] - mg, b = V[i + 2] - mb; rr += r * r; rg += r * g; rb += r * b; gg += g * g; gb += g * b; bb += b * b; }
  let x = rr + rg + rb + 1e-3, y = rg + gg + gb + 1.1e-3, z = rb + gb + bb + 0.9e-3;
  for (let k = 0; k < 4; k++) { const a = rr * x + rg * y + rb * z, b = rg * x + gg * y + gb * z, c = rb * x + gb * y + bb * z, m = Math.max(Math.abs(a), Math.abs(b), Math.abs(c)); if (m < 1e-6) break; x = a / m; y = b / m; z = c / m; }
  const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
  let mi = 1e9, ma = -1e9; for (let i = 0; i < 64; i += 4) { const d = (V[i] - mr) * x + (V[i + 1] - mg) * y + (V[i + 2] - mb) * z; if (d < mi) mi = d; if (d > ma) ma = d; }
  const serre = (ma - mi) / 32; ma -= serre; mi += serre;
  let a = vers565(borne(mr + x * ma), borne(mg + y * ma), borne(mb + z * ma)), b = vers565(borne(mr + x * mi), borne(mg + y * mi), borne(mb + z * mi)), bits = 0;
  if (a < b) { const t = a; a = b; b = t; }
  if (a !== b) {
    const r0 = (a >> 11) * 255 / 31, g0 = ((a >> 5) & 63) * 255 / 63, b0 = (a & 31) * 255 / 31, dr = (b >> 11) * 255 / 31 - r0, dg = ((b >> 5) & 63) * 255 / 63 - g0, db = (b & 31) * 255 / 31 - b0, k = 3 / (dr * dr + dg * dg + db * db);
    for (let i = 0; i < 16; i++) { const q = Math.round(((V[i * 4] - r0) * dr + (V[i * 4 + 1] - g0) * dg + (V[i * 4 + 2] - b0) * db) * k); bits |= RANG[q < 0 ? 0 : q > 3 ? 3 : q] << (i * 2); }
  }
  o[p] = a; o[p + 1] = a >> 8; o[p + 2] = b; o[p + 3] = b >> 8; o[p + 4] = bits; o[p + 5] = bits >> 8; o[p + 6] = bits >> 16; o[p + 7] = bits >>> 24;
}

const EAC = [[-3, -6, -9, -15, 2, 5, 8, 14], [-3, -7, -10, -13, 2, 6, 9, 12], [-2, -5, -8, -13, 1, 4, 7, 12], [-2, -4, -6, -13, 1, 3, 5, 12], [-3, -6, -8, -12, 2, 5, 7, 11], [-3, -7, -9, -11, 2, 6, 8, 10], [-4, -7, -8, -11, 3, 6, 7, 10], [-3, -5, -8, -11, 2, 4, 7, 10], [-2, -6, -8, -10, 1, 5, 7, 9], [-2, -5, -8, -10, 1, 4, 7, 9], [-2, -4, -8, -10, 1, 3, 7, 9], [-2, -5, -7, -10, 1, 4, 6, 9], [-3, -4, -7, -10, 2, 3, 6, 9], [-1, -2, -3, -10, 0, 1, 2, 9], [-4, -6, -8, -9, 3, 5, 7, 8], [-3, -5, -7, -9, 2, 4, 6, 8]];
const choixA = new Uint8Array(16), gardeA = new Uint8Array(16);
function alphaETC(o, p) {
  let mi = 255, ma = 0; for (let i = 3; i < 64; i += 4) { const a = V[i]; if (a < mi) mi = a; if (a > ma) ma = a; }
  if (mi === ma) { o[p] = mi; o[p + 1] = 0x1d; for (let i = 2; i < 8; i++) o[p + i] = i === 2 ? 0x92 : i === 3 ? 0x49 : i === 4 ? 0x24 : i === 5 ? 0x92 : i === 6 ? 0x49 : 0x24; return; } // table 13, écart 0 partout
  let mieux = 1e9, base = 0, tete = 0;
  for (let t = 0; t < 16; t++) {
    const T = EAC[t], m0 = Math.max(1, Math.min(15, Math.round((ma - mi) / (T[7] - T[3]))));
    for (let m = m0; m < Math.min(16, m0 + 2); m++) {
      const b = Math.max(0, Math.min(255, Math.round((ma - T[7] * m + mi - T[3] * m) / 2))); let e = 0;
      for (let i = 0; i < 16 && e < mieux; i++) { const a = V[i * 4 + 3]; let g = 1e9, c = 0; for (let k = 0; k < 8; k++) { const d = borne(b + T[k] * m) - a, q = d * d; if (q < g) { g = q; c = k; } } e += g; choixA[i] = c; }
      if (e < mieux) { mieux = e; base = b; tete = (m << 4) | t; gardeA.set(choixA); }
    }
  }
  o[p] = base; o[p + 1] = tete; let hi = 0, lo = 0; // colonne par colonne, le premier point dans les bits de poids fort
  for (let i = 0; i < 16; i++) { const c = gardeA[(i & 3) * 4 + (i >> 2)]; if (i < 8) hi = (hi << 3) | c; else lo = (lo << 3) | c; }
  o[p + 2] = hi >> 16; o[p + 3] = hi >> 8; o[p + 4] = hi; o[p + 5] = lo >> 16; o[p + 6] = lo >> 8; o[p + 7] = lo;
}
const ETC = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]];
const moitie = [[], []]; // points de chaque moitié : côte à côte, ou l'une sur l'autre
for (let i = 0; i < 16; i++) { const x = i & 3, y = i >> 2; (moitie[0][x >> 1] ??= []).push(i); (moitie[1][y >> 1] ??= []).push(i); }
const M = new Float64Array(6), D8 = new Float64Array(8), S = { e: 0, t: 0 };
/** La meilleure des huit tables pour cette moitié, autour de la couleur r, g, b. */
function table(L, r, g, b) {
  let fixe = 0; for (let j = 0; j < 8; j++) { const i = L[j] * 4, x = V[i] - r, y = V[i + 1] - g, z = V[i + 2] - b, d = (x + y + z) / 3; D8[j] = d < 0 ? -d : d; fixe += x * x + y * y + z * z - 3 * d * d; }
  S.e = 1e12; for (let t = 0; t < 8; t++) { const [a, c] = ETC[t]; let e = 0; for (let j = 0; j < 8; j++) { const u = D8[j] - a, w = D8[j] - c, m = Math.min(u * u, w * w); e += m; } if (e < S.e) { S.e = e; S.t = t; } }
  S.e = S.e * 3 + fixe;
}
function couleurETC(o, p) {
  let mieux = 1e12, tete = 0, F = 0, c0 = 0, c1 = 0, c2 = 0, t0 = 0, t1 = 0, B = null;
  for (let f = 0; f < 2; f++) {
    for (let h = 0; h < 2; h++) { let r = 0, g = 0, b = 0; for (const j of moitie[f][h]) { r += V[j * 4]; g += V[j * 4 + 1]; b += V[j * 4 + 2]; } M[h * 3] = r / 8; M[h * 3 + 1] = g / 8; M[h * 3 + 2] = b / 8; }
    const q = [0, 1, 2, 3, 4, 5].map((k) => Math.round(M[k] * 31 / 255)), dif = [0, 1, 2].every((k) => q[k + 3] - q[k] >= -4 && q[k + 3] - q[k] <= 3);
    const n = dif ? q : [0, 1, 2, 3, 4, 5].map((k) => Math.round(M[k] / 17)), R = n.map((v) => (dif ? (v << 3) | (v >> 2) : v * 17));
    table(moitie[f][0], R[0], R[1], R[2]); const e0 = S.e, a0 = S.t; if (e0 >= mieux) continue;
    table(moitie[f][1], R[3], R[4], R[5]); if (e0 + S.e >= mieux) continue;
    mieux = e0 + S.e; F = f; t0 = a0; t1 = S.t; B = R; tete = dif ? 2 : 0;
    [c0, c1, c2] = [0, 1, 2].map((k) => (dif ? (n[k] << 3) | ((n[k + 3] - n[k]) & 7) : (n[k] << 4) | n[k + 3]));
  }
  o[p] = c0; o[p + 1] = c1; o[p + 2] = c2; o[p + 3] = (t0 << 5) | (t1 << 2) | tete | F;
  let fort = 0, bas = 0;
  for (let h = 0; h < 2; h++) { const [a, c] = ETC[h ? t1 : t0], s = (a + c) / 2, r = B[h * 3], g = B[h * 3 + 1], b = B[h * 3 + 2]; for (const j of moitie[F][h]) { const d = (V[j * 4] - r + V[j * 4 + 1] - g + V[j * 4 + 2] - b) / 3, k = (j & 3) * 4 + (j >> 2); if (d < 0) fort |= 1 << k; if (Math.abs(d) > s) bas |= 1 << k; } }
  o[p + 4] = fort >> 8; o[p + 5] = fort; o[p + 6] = bas >> 8; o[p + 7] = bas;
}

/** d : points RVBA prémultipliés, c : côté. */
export function range(d, c, etc) {
  const nb = Math.max(1, c >> 2), o = new Uint8Array(nb * nb * 16), D = new Uint32Array(d.buffer), vide = new Uint8Array(16);
  V.fill(0); if (etc) { alphaETC(vide, 0); couleurETC(vide, 8); }
  for (let by = 0, p = 0; by < nb; by++) for (let bx = 0; bx < nb; bx++, p += 16) {
    let plein = 0;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const i = Math.min(c - 1, by * 4 + y) * c + Math.min(c - 1, bx * 4 + x), v = D[i], k = (y * 4 + x) * 4; plein |= v; V[k] = v; V[k + 1] = v >> 8; V[k + 2] = v >> 16; V[k + 3] = v >>> 24; }
    if (!plein) { if (etc) o.set(vide, p); continue; } // rien ici : plus de la moitié d'une planche
    if (etc) { alphaETC(o, p); couleurETC(o, p + 8); } else { alphaDXT(o, p); couleurDXT(o, p + 8); }
  }
  return o;
}
function demi(d, c) { const m = c >> 1, o = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const i = (y * 2 * c + x * 2) * 4, j = (y * m + x) * 4; for (let k = 0; k < 4; k++) o[j + k] = (d[i + k] + d[i + 4 + k] + d[i + c * 4 + k] + d[i + c * 4 + 4 + k] + 2) >> 2; } return o; }

if (typeof WorkerGlobalScope !== 'undefined') {
  let file = Promise.resolve(); // une planche à la fois : elle prend 16 Mo le temps du calcul
  self.onmessage = ({ data: { n, url, etc } }) => { file = file.then(async () => {
    try {
      const b = await createImageBitmap(await (await fetch(url)).blob()); let c = b.width; if (b.height !== c || c & (c - 1)) throw new Error('taille');
      const g = new OffscreenCanvas(c, c).getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); b.close();
      let d = new Uint8Array(g.getImageData(0, 0, c, c).data.buffer); g.canvas.width = 1;
      for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a < 255) { d[i] = (d[i] * a + 127) / 255; d[i + 1] = (d[i + 1] * a + 127) / 255; d[i + 2] = (d[i + 2] * a + 127) / 255; } }
      const cote = c, niveaux = []; for (;;) { niveaux.push(range(d, c, etc)); if (c === 1) break; d = demi(d, c); c >>= 1; }
      self.postMessage({ n, cote, niveaux }, niveaux.map((x) => x.buffer));
    } catch (e) { self.postMessage({ n, erreur: String(e) }); }
  }); };
}
