// Déroule le corps du dragon du Roi des abysses (la boucle derrière son épaule) en une bande droite qui se répète sans couture : assets/mythes/eau-peau.webp.
// Depuis la racine : node games/roi-des-ombres/outils/mythes/peau.mjs : tête à gauche, dos en haut.
import sharp from 'sharp'; import { fileURLToPath } from 'node:url';
const A = fileURLToPath(new URL('../../assets/mythes/', import.meta.url)), L = 256, H = 136, S = 2; // 2 points par pixel de l'image
const { data: d } = await sharp(A + 'eau.webp').ensureAlpha().raw().toBuffer({ resolveWithObject: true }), o = Buffer.alloc(L * S * 2 * H * S * 4);
const lit = (x, y, c) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, p = (i, j) => { const k = ((Y + j) * 1024 + X + i) * 4; return d[k + c] * (c < 3 ? d[k + 3] / 255 : 1); }; return (p(0, 0) * (1 - u) + p(1, 0) * u) * (1 - v) + (p(0, 1) * (1 - u) + p(1, 1) * u) * v; };
for (let i = 0; i < L * S; i++) for (let j = 0; j < H * S; j++) {
  const q = i / S, a = -2.75 + (q + 52) * 2.63 / 400, r = 245 - (j / S - 8 + 0.117 * q), x = 795 + r * Math.cos(a), y = 310 + r * Math.sin(a), f = lit(x, y, 3), g = j / S > 122 ? 0 : 1;
  for (const X of [i, L * S * 2 - 1 - i]) { const k = (j * L * S * 2 + X) * 4; for (let c = 0; c < 3; c++) o[k + c] = f ? Math.min(255, lit(x, y, c) * 255 / f) : 0; o[k + 3] = f * g; }
}
await sharp(o, { raw: { width: L * S * 2, height: H * S, channels: 4 } }).webp({ quality: 90 }).toFile(A + 'eau-peau.webp');
if (process.argv[2]) await sharp(A + 'eau-peau.webp').flatten({ background: '#888' }).png().toFile(process.argv[2]);
