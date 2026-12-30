// Pile de matières de Vroum Ville : 25 carreaux de 512 px empilés (couleur) et leur relief (R, G : normale ; B : rugosité).
// Les 22 premières couches viennent de games/petit-train (textures Poly Haven CC0, voir CREDITS.txt), les autres sont faites ici.
//   node games/vroum-ville/outils/matieres.mjs   (depuis la racine)
import sharp from 'sharp';
sharp.concurrency(2);
const P = 'games/petit-train/assets/', A = 'games/vroum-ville/assets/', T = 512, N = 25;
const brut = async (s) => (await s.removeAlpha().raw().toBuffer());
const coul = Buffer.alloc(T * T * 3 * N, 128), rel = Buffer.alloc(T * T * 3 * N, 128);
(await brut(sharp(P + 'facades-couleur.webp'))).copy(coul);
(await brut(sharp(P + 'facades-relief.webp'))).copy(rel);

const couche = (i) => ({ c: coul.subarray(i * T * T * 3, (i + 1) * T * T * 3), r: rel.subarray(i * T * T * 3, (i + 1) * T * T * 3) });
let g = 7;
const alea = () => { g = (g + 0x6d2b79f5) >>> 0; let t = g; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const M = T - 1;
// normale et rugosité tirées d'une hauteur
function relief(h, out, force, rug) {
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const dx = (h[y * T + ((x + 1) & M)] - h[y * T + ((x - 1) & M)]) * force, dy = (h[((y + 1) & M) * T + x] - h[((y - 1) & M) * T + x]) * force, l = Math.hypot(dx, dy, 1), o = (y * T + x) * 3;
    out[o] = 127.5 - (dx / l) * 127.5; out[o + 1] = 127.5 + (dy / l) * 127.5; out[o + 2] = 255 * rug(h[y * T + x]);
  }
}
// 22 : bitume. Gravillons gris serrés dans un liant sombre ; moyenne de 0,5 : la teinte est donnée par le jeu
{
  const h = new Float32Array(T * T).fill(0.1), v = new Float32Array(T * T).fill(0.36);
  for (let i = 0; i < 24000; i++) {
    const x = alea() * T, y = alea() * T, r = 1 + alea() * alea() * 3.6, t = 0.4 + alea() * 0.3 + (alea() < 0.05 ? 0.2 : 0), e = 0.7 + alea() * 0.3, H = 0.35 + alea() * 0.5;
    for (let j = -Math.ceil(r); j <= r; j++) for (let k = -Math.ceil(r); k <= r; k++) {
      const d = Math.hypot(k * e, j) / r; if (d > 1) continue;
      const o = ((Math.round(y) + j) & M) * T + ((Math.round(x) + k) & M), z = H * Math.sqrt(1 - d * d * 0.8);
      if (z > h[o]) { h[o] = z; v[o] = t * (0.85 + 0.15 * (1 - d)); }
    }
  }
  const { c, r } = couche(22); let s = 0; for (const q of v) s += q; s /= v.length;
  for (let i = 0; i < T * T; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = Math.max(0, Math.min(255, 128 + (v[i] - s) * 330));
  relief(h, r, 1.5, (z) => 0.92 - z * 0.22);
}
// 23 : herbe, 24 : terre et gravier. Détail gris-coloré autour de 0,5, teinté par le jeu
for (const [i, src, y0, contraste, sat] of [[23, 'sols-couleur.webp', 0, 1.9, 0.5], [24, 'ballast-couleur.webp', 0, 1.25, 0.35]]) {
  const n = await sharp(P + src).metadata(), b = await brut(sharp(P + src).extract({ left: 0, top: y0, width: n.width, height: n.width }).resize(T, T));
  const { c, r } = couche(i), m = [0, 0, 0], h = new Float32Array(T * T);
  for (let k = 0; k < b.length; k++) m[k % 3] += b[k] / (T * T);
  for (let k = 0; k < T * T; k++) {
    const l = (b[k * 3] / m[0] + b[k * 3 + 1] / m[1] + b[k * 3 + 2] / m[2]) / 3; h[k] = l;
    for (let q = 0; q < 3; q++) c[k * 3 + q] = Math.max(0, Math.min(255, 128 * (1 + ((b[k * 3 + q] / m[q] - l) * sat + l - 1) * contraste)));
  }
  relief(h, r, 1.6, () => 0.95);
}
const ecrit = async (b, f, q) => { const i = await sharp(b, { raw: { width: T, height: T * N, channels: 3 } }).webp({ quality: q, effort: 5 }).toFile(A + f); console.log(f, Math.round(i.size / 1024), 'Ko'); };
await ecrit(coul, 'matieres-couleur.webp', 82);
await ecrit(rel, 'matieres-relief.webp', 80);
await sharp(A + 'matieres-couleur.webp').extract({ left: 0, top: 22 * T, width: T, height: 3 * T }).png().toFile('.snaps/m.png');
