// Range les images d'un monstre qui bouge dans une planche. node film.mjs <dossier des rendus> <id>
// Lit <id>-film.json (écrit par sculpteur.mjs), écrit assets/monstres/films/<id>.webp et la ligne « film » de sa fiche.
import sharp from 'sharp'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { FICHES_MONSTRES as F } from '../../fiches.js'; import { BETES as LOUPS } from '../loup/betes.mjs'; import { PANTINS } from './pantins.mjs'; import { BETES as ARAIGNEES } from '../araignee/betes.mjs'; import { BETES as PILLEUR } from '../pilleur/betes.mjs';
const [, , S, id] = process.argv, J = new URL('../../', import.meta.url).pathname, b = { ...PANTINS, ...LOUPS, ...ARAIGNEES, ...PILLEUR }[id], j = JSON.parse(readFileSync(`${S}/${id}.json`)), film = JSON.parse(readFileSync(`${S}/${id}-film.json`));
const DENS = (F[id].k < .42 ? .65 : .785) / F[id].k, COL = 5, // un peu moins fin que l'image fixe, pour la mémoire de la tablette
  r = b.u * DENS / j.ech, im = [], suites = {};
for (const [nom, L] of Object.entries(film)) { suites[nom] = [im.length, L.length]; L.forEach((q, i) => im.push({ ...q, f: `${S}/${id}-${nom}${i}.png` })); }
let B = [1e9, 1e9, 0, 0];
for (const q of im) { const { data, info } = await sharp(q.f).raw().toBuffer({ resolveWithObject: true }), c = [1e9, 1e9, 0, 0]; for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 8) { c[0] = Math.min(c[0], x); c[1] = Math.min(c[1], y); c[2] = Math.max(c[2], x); c[3] = Math.max(c[3], y); } if (c[0] < 2 || c[1] < 2 || c[2] > info.width - 3 || c[3] > info.height - 3) console.log('coupé au bord :', q.f, c); B = [Math.min(B[0], c[0]), Math.min(B[1], c[1]), Math.max(B[2], c[2]), Math.max(B[3], c[3])]; }
const L = Math.max(0, B[0] - 6), T = Math.max(0, B[1] - 6), W = Math.min(j.w, B[2] + 7) - L, H = Math.min(j.h, B[3] + 7) - T, w = Math.round(W * r), h = Math.round(H * r);
const cases = await Promise.all(im.map(async (q, i) => ({ input: await sharp(q.f).extract({ left: L, top: T, width: W, height: H }).flop().resize(w, h, { fit: 'fill' }).png().toBuffer(), left: (i % COL) * w, top: Math.floor(i / COL) * h })));
mkdirSync(J + 'assets/monstres/films', { recursive: true });
const m = await sharp({ create: { width: w * COL, height: h * Math.ceil(im.length / COL), channels: 4, background: '#0000' } }).composite(cases).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${J}assets/monstres/films/${id}.webp`);
const P = ([x, y]) => [Math.round((W - (x - L)) * r), Math.round((y - T) * r)], k = +(1 / DENS).toFixed(4), pied = P(j.pied), G = (q) => { const a = P(q); return [Math.round((a[0] - pied[0]) * k), Math.round((pied[1] - a[1]) * k)]; }, dos0 = G(j.dos);
// une image : yeux [x, y, rayon], tête [x, hauteur, penchant], de combien le dos a bougé, et d'où part ce qu'elle crache
F[id].film = { k, pied, w, h, col: COL, suites, im: im.map((q) => { const d = G(q.dos); return [q.yeux.map(([x, y, e]) => [...P([x, y]), Math.max(3, Math.round(e * r * .55))]), [...G(q.tete), +q.tour.toFixed(2)], [d[0] - dos0[0], d[1] - dos0[1]], ...(q.bouche ? [G(q.bouche)] : [])]; }) };
writeFileSync(J + 'fiches.js', '// Écrit par outils/bestiaire/exporter.mjs (et film.mjs pour « film »), ne pas modifier à la main.\nexport const FICHES_MONSTRES = {\n' + Object.entries(F).map(([i, f]) => `  ${i}: ${JSON.stringify(f)},`).join('\n') + '\n};\n');
console.log(id, im.length, 'images', w, 'x', h, Math.round(m.size / 1000), 'ko');
