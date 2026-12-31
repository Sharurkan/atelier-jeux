// Fait la planche d'animation d'un dieu à partir des images de sa vidéo : fond vert et ombre au sol retirés, images choisies rangées dans une seule image.
// Depuis la racine : node games/roi-des-ombres/outils/mythes/planche-film.mjs <feu> <dossier d'images> [apercu.png]
import sharp from 'sharp'; import { fileURLToPath } from 'node:url';
const DEST = fileURLToPath(new URL('../../assets/mythes/', import.meta.url)), W = 640, N = W * W;
// images : numéros gardés, dans l'ordre (repos d'abord) ; sol : à partir de cette ligne, ce qui n'est pas de la lave est l'ombre au sol.
const FILMS = { feu: { images: [35, 37, 38, 40, 4, 5, 6, 7, 8, 10, 13, 16, 17, 18, 19, 20, 21, 22, 25, 27, 28, 29, 30, 31, 33], sol: 0.885, col: 5 } };
const [, , id, dossier, apercu] = process.argv, F = FILMS[id], IM = [];
for (const n of F.images) {
  const d = await sharp(`${dossier}/${String(n).padStart(3, '0')}.png`).removeAlpha().raw().toBuffer(), o = Buffer.alloc(N * 4);
  const K = [0, 1, 2].map((c) => { const L = []; for (let x = 8; x < W - 8; x += 5) L.push(d[(12 * W + x) * 3 + c]); return L.sort((a, b) => a - b)[L.length >> 1]; }), GK = K[1] - K[0];
  for (let i = 0; i < N; i++) {
    const r = d[i * 3], g = d[i * 3 + 1], b = d[i * 3 + 2], y = (i / W | 0) / W, vert = Math.min(1, Math.max(0, (g - r) / GK));
    let a = Math.max(0, Math.min(1, (1 - vert - 0.14) / 0.72)); // ce qui reste quand on retire la part de fond
    if (y > F.sol && r < g + 26) a = 0; else if (y > F.sol - 0.03 && r < g + 10 && r + g + b < 170 && vert > 0.04) a = 0;
    const x = i % W, bord = Math.min(x, W - 1 - x, i / W | 0); a *= Math.max(0, Math.min(1, (bord - 3) / 10)); if (a < 0.03) continue; // les bords de la vidéo se fondent
    o[i * 4 + 3] = 255 * a; const q = Math.max(a, 0.25); for (let c = 0; c < 3; c++) o[i * 4 + c] = Math.max(0, Math.min(255, (d[i * 3 + c] - (1 - q) * K[c]) / q));
    o[i * 4 + 1] = Math.min(o[i * 4 + 1], o[i * 4] * 0.96 + 4); // plus de reflet vert
  }
  IM.push(o);
}
// le cadre commun : une ligne ou une colonne compte si une image y a au moins 10 points bien visibles (pas une étincelle perdue)
let x0 = W, y0 = W, x1 = 0, y1 = 0; for (const o of IM) { const X = new Uint16Array(W), Y = new Uint16Array(W); for (let i = 0; i < N; i++) if (o[i * 4 + 3] > 150) { X[i % W]++; Y[i / W | 0]++; } for (let j = 0; j < W; j++) { if (X[j] > 9) { x0 = Math.min(x0, j); x1 = Math.max(x1, j); } if (Y[j] > 9) { y0 = Math.min(y0, j); y1 = Math.max(y1, j); } } }
console.log('cadre brut', x0, y0, x1, y1);
const M = 16; x0 = Math.max(0, x0 - M); y0 = Math.max(0, y0 - M); x1 = Math.min(W, x1 + M); y1 = Math.min(W, y1 + M);
const l = x1 - x0, h = y1 - y0, li = Math.ceil(IM.length / F.col), T = [2048, 2048]; // une puissance de deux : la carte graphique en a besoin pour les versions réduites
const X = (i) => Math.round((i % F.col) * T[0] / F.col), Y = (i) => Math.round((i / F.col | 0) * T[1] / li), cl = Math.floor(T[0] / F.col), ch = Math.floor(T[1] / li);
const pieces = await Promise.all(IM.map(async (o, i) => ({ input: await sharp(await sharp(o, { raw: { width: W, height: W, channels: 4 } }).extract({ left: x0, top: y0, width: l, height: h }).png().toBuffer()).resize(cl, ch, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer(), left: X(i), top: Y(i) })));
const P = await sharp({ create: { width: T[0], height: T[1], channels: 4, background: '#0000' } }).composite(pieces).png().toBuffer();
await sharp(P).webp({ quality: 88, alphaQuality: 92 }).toFile(`${DEST}${id}-film.webp`);
// la même mesure que marges.mjs et decoupe-dieux.mjs : où tombe la case dans l'image de 1024
const s = 1240 / W * 974 / 960, r = (v) => Math.round(v * 10) / 10;
console.log(JSON.stringify({ n: IM.length, col: F.col, li, cadre: [r(x0 * s - 170 * 974 / 960 + 25), r(y0 * s - 215 * 974 / 960 + 25), r(l * s), r(h * s)] }), 'planche', T);
if (apercu) await sharp({ create: { width: T[0], height: T[1], channels: 4, background: '#5a3a8a' } }).composite([{ input: P }]).png().toFile(apercu);
