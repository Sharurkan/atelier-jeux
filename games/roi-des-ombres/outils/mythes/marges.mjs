// Donne de l'air autour de chaque image de dieu, pour que son arme et ses ailes restent dans le cadre quand il s'anime.
// Depuis la racine : node games/roi-des-ombres/outils/mythes/marges.mjs : écrit outils/mythes/sources/large/<nom>.jpg (768 x 768)
import sharp from 'sharp'; import { mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const S = fileURLToPath(new URL('./sources/', import.meta.url)); mkdirSync(S + 'large', { recursive: true });
for (const n of ['air-1', 'terre-1', 'eau-2', 'feu-1', 'mort-1', 'vie-1']) {
  const T = 1240, d = 960, img = await sharp(S + n + '.webp').resize(d, d).removeAlpha().toBuffer();
  const { data: p } = await sharp(img).raw().toBuffer({ resolveWithObject: true }), L = [[], [], []]; // la couleur du fond : le milieu des pixels du bord haut
  for (let x = 0; x < d; x += 3) for (let y = 4; y < 12; y++) for (let c = 0; c < 3; c++) L[c].push(p[(y * d + x) * 3 + c]);
  const [r, g, b] = L.map((l) => l.sort((a, z) => a - z)[l.length >> 1]);
  // les bords se fondent dans la marge
  const m = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${d}" height="${d}"><defs><filter id="f"><feGaussianBlur stdDeviation="9"/></filter></defs><rect x="22" y="22" width="${d - 44}" height="${d - 44}" fill="#fff" filter="url(#f)"/></svg>`);
  const doux = await sharp(img).ensureAlpha().composite([{ input: m, blend: 'dest-in' }]).png().toBuffer();
  await sharp({ create: { width: T, height: T, channels: 3, background: { r, g, b } } }).composite([{ input: doux, left: 170, top: 215 }]).png().toBuffer().then((x) => sharp(x).resize(768, 768).jpeg({ quality: 95 }).toFile(`${S}large/${n}.jpg`));
}
