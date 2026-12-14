// Sols photographiés (Poly Haven, CC0) : pré, terre, paille, feuilles mortes. Aplatis (pas de grosse tache qui se répète)
// puis empilés dans une bande verticale. Le jeu les teinte avec la couleur voulue.
//   node games/petit-train/outils/sols.mjs  ->  assets/sols-couleur.webp, sols-normale.webp
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const sharp = createRequire(import.meta.url)('sharp');
sharp.concurrency(2);
const D = (f) => fileURLToPath(new URL('./brut/mat/' + f, import.meta.url)), A = (f) => fileURLToPath(new URL('../assets/' + f, import.meta.url));
const NOMS = ['leafy_grass', 'farm_soil', 'withered_grass', 'winter_leaves'];
const n = 1024, c = [], m = [];
for (let k = 0; k < NOMS.length; k++) {
  const { data } = await sharp(D(NOMS[k] + '-couleur.jpg')).resize(n, n).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // flou qui boucle : on pave 3 × 3 une petite version
  const p = await sharp(data, { raw: { width: n, height: n, channels: 3 } }).resize(64, 64).png().toBuffer();
  const g = await sharp({ create: { width: 192, height: 192, channels: 3, background: '#000' } }).composite([0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => ({ input: p, left: i * 64, top: j * 64 })))).png().toBuffer();
  const b = await sharp(await sharp(g).blur(6).extract({ left: 64, top: 64, width: 64, height: 64 }).png().toBuffer()).resize(n, n).removeAlpha().raw().toBuffer();
  const moy = [0, 1, 2].map((q) => { let s = 0; for (let i = q; i < data.length; i += 3) s += data[i]; return s / (n * n); });
  for (let i = 0; i < data.length; i++) data[i] = Math.min(255, (data[i] / Math.max(12, b[i])) * 118 * (0.55 + (0.45 * moy[i % 3]) / Math.max(...moy))); // moyenne commune, teinte d'origine en partie gardée
  c.push({ input: await sharp(data, { raw: { width: n, height: n, channels: 3 } }).png().toBuffer(), left: 0, top: k * n });
  m.push({ input: await sharp(D(NOMS[k] + '-normale.jpg')).resize(512, 512).png().toBuffer(), left: 0, top: k * 512 });
}
console.log(await sharp({ create: { width: n, height: n * 4, channels: 3, background: '#000' } }).composite(c).webp({ quality: 68 }).toFile(A('sols-couleur.webp')));
console.log(await sharp({ create: { width: 512, height: 2048, channels: 3, background: '#000' } }).composite(m).webp({ quality: 78 }).toFile(A('sols-normale.webp')));
