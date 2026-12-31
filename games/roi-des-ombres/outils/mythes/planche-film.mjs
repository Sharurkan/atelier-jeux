// Fait la planche d'animation d'un dieu à partir de ses deux vidéos : fond retiré, images choisies rangées dans une seule image de 2048 x 2048 (5 x 5 cases).
// Depuis la racine : node games/roi-des-ombres/outils/mythes/planche-film.mjs <feu|air|terre|eau|mort|vie> [apercu.png]
import sharp from 'sharp'; import { fileURLToPath } from 'node:url'; import { CADRES } from './marges.mjs';
const DEST = fileURLToPath(new URL('../../assets/mythes/', import.meta.url)), FILMS = '.snaps/dieux-films/', COL = 5, T = 2048;
// fondu : [x de début, x de fin], là où l'image d'origine coupe net à droite.
// repos, coup, retour : [dossier, numéros des images gardées], dans l'ordre de la planche ; d'abord les images de repos, puis l'attaque.
const LENT = [0, 3, 6, 9, 12, 15, 18, 21];
export const CHOIX = {
  feu: { repos: ['feu-repos-3', LENT], coup: ['feu-coup-23', [3, 5, 7, 8, 9, 11, 13, 16, 18, 19, 20, 21, 30, 31, 33, 35, 38]] },
  air: { repos: ['air-repos-3', [0, 2, 4, 6, 8, 10, 11, 12]], coup: ['air-coup-7', [2, 5, 8, 11, 13, 15, 17, 20, 21, 22, 24, 27, 29, 31, 33, 36, 39]] },
  terre: { repos: ['terre-repos-3', LENT], coup: ['terre-coup-7', [3, 6, 8, 10, 12, 15, 18, 19, 20, 21, 22, 23, 25, 28, 30, 32, 35]] },
  eau: { repos: ['eau-repos-3', LENT], coup: ['eau-part-5', [2, 4, 6, 7, 8, 9, 11, 13, 15, 17, 20, 28]], retour: ['eau-retour-23', [9, 12, 15, 18, 21]] }, // le dragon quitte son dos, puis se reforme
  mort: { fondu: [525, 572], repos: ['mort-repos-3', LENT], coup: ['mort-coup-5', [3, 5, 6, 7, 8, 10, 12, 14, 16, 17, 18, 19, 21, 24, 29, 31, 34]] },
  vie: { repos: ['vie-repos-3', LENT], coup: ['vie-coup-5', [2, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 34, 37]] },
};
const [, , id, apercu] = process.argv, F = CHOIX[id], C = CADRES[id], IM = [];
let W = 0, N = 0;
const dom = parseInt(C.fond.slice(5, 7), 16) > parseInt(C.fond.slice(3, 5), 16) ? 2 : 1, a1 = 0, a2 = 3 - dom; // la couleur forte du fond : vert ou bleu
for (const [dossier, L] of [F.repos, F.coup, F.retour ?? ['', []]]) for (const n of L) {
  const { data: d, info } = await sharp(`${FILMS}${dossier}/${String(n).padStart(3, '0')}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true }); W = info.width; N = W * W;
  const K = [0, 1, 2].map((c) => { const L = []; for (let x = 8; x < W - 8; x += 5) L.push(d[(10 * W + x) * 3 + c]); return L.sort((a, b) => a - b)[L.length >> 1]; }), GK = K[dom] - Math.max(K[a1], K[a2]), o = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    const p = [d[i * 3], d[i * 3 + 1], d[i * 3 + 2]], part = Math.max(0, Math.min(1, (p[dom] - Math.max(p[a1], p[a2])) / GK)); // la part de fond dans ce point
    const x = i % W, y = i / W | 0, bord = Math.min(x, W - 1 - x, y, W - 1 - y), a = Math.max(0, Math.min(1, (1 - part - 0.1) / 0.84)) * Math.max(0, Math.min(1, (bord - 2) / 8)) * (F.fondu ? Math.max(0, Math.min(1, (F.fondu[1] - x) / (F.fondu[1] - F.fondu[0]))) : 1);
    if (a < 0.03) continue;
    const q = Math.max(a, 0.2), v = p.map((c, j) => Math.max(0, Math.min(255, (c - (1 - q) * K[j]) / q))); v[dom] = Math.min(v[dom], Math.max(v[a1], v[a2]) + (a > 0.97 ? 14 : 2)); // plus de reflet du fond
    for (let c = 0; c < 3; c++) o[i * 4 + c] = v[c]; o[i * 4 + 3] = 255 * a;
  }
  // les miettes : ce qui est petit et loin du corps s'en va
  const vu = new Uint8Array(N); for (let s = 0; s < N; s++) if (!vu[s] && o[s * 4 + 3] > 12) { const P = [s]; vu[s] = 1; for (let k = 0; k < P.length; k++) { const i = P[k], x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !vu[j] && o[j * 4 + 3] > 12) { vu[j] = 1; P.push(j); } } if (P.length < 40) for (const i of P) o[i * 4 + 3] = 0; }
  IM.push(o);
}
if (IM.length !== COL * COL) throw new Error(`Il faut ${COL * COL} images, il y en a ${IM.length}`);
let x0 = W, y0 = W, x1 = 0, y1 = 0; for (const o of IM) for (let i = 0; i < N; i++) if (o[i * 4 + 3] > 90) { const x = i % W, y = i / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
const M = 14; x0 = Math.max(0, x0 - M); y0 = Math.max(0, y0 - M); x1 = Math.min(W, x1 + M); y1 = Math.min(W, y1 + M);
const l = x1 - x0, h = y1 - y0, cote = Math.floor(T / COL), P = (n) => Math.round(n * T / COL);
const pieces = await Promise.all(IM.map(async (o, i) => ({ input: await sharp(await sharp(o, { raw: { width: W, height: W, channels: 4 } }).extract({ left: x0, top: y0, width: l, height: h }).png().toBuffer()).resize(cote, cote, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer(), left: P(i % COL), top: P(i / COL | 0) })));
const planche = await sharp({ create: { width: T, height: T, channels: 4, background: '#0000' } }).composite(pieces).png().toBuffer();
await sharp(planche).webp({ quality: 88, alphaQuality: 92 }).toFile(`${DEST}${id}-film.webp`);
const s = C.cote / W, r = (v) => Math.round(v * 10) / 10; // où tombe une case dans l'image de 1024
console.log(id, 'cadre:', JSON.stringify([r(x0 * s + C.x), r(y0 * s + C.y), r(l * s), r(h * s)]), 'repos:', F.repos[1].length, 'brut:', x0, y0, x1, y1);
if (apercu) await sharp({ create: { width: T, height: T, channels: 4, background: '#8a7a9a' } }).composite([{ input: planche }]).png().toFile(apercu);
