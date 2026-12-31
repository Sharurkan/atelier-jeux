// Range les images choisies des vidéos du héros dans des feuilles de deux lignes (ouvertes une par une dans le jeu), sans le fond ni le bâton rose, et écrit où sont la main, l'arme et les yeux.
// Depuis la racine : node games/roi-des-ombres/outils/heros/film/planche.mjs 5 [apercu.png] : écrit assets/tenues/5-film-0.webp… et films-heros.js
import sharp from 'sharp'; import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { baton, rose } from './suivre.mjs'; import { CADRE } from './depart.mjs';
const JEU = fileURLToPath(new URL('../../../', import.meta.url)), LARGE = 2048;
// repos et course : numéros des images, en boucle. coups : [image, moment du coup] ; l'impact des règles tombe à 0,38.
// mains : corrections [x, y, degrés, longueur vue] quand le bâton est trop flou (image de 640).
const FILMS = { 5: { dossier: '.snaps/heros-films/b/5-', repos: ['repos-3', [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30]], course: ['course-3', [18, 19, 20, 21, 22, 23, 24, 25, 26]], coups: [
  ['haut-11', [[5, 0.03], [8, 0.07], [11, 0.12], [14, 0.18], [17, 0.25], [20, 0.31], [21, 0.335], [22, 0.36], [23, 0.39], [25, 0.46], [29, 0.6], [33, 0.72], [36, 0.82], [39, 0.92]]],
  ['taille-5', [[6, 0.03], [8, 0.07], [12, 0.13], [14, 0.2], [17, 0.28], [20, 0.335], [21, 0.38], [23, 0.45], [27, 0.56], [29, 0.66], [32, 0.76], [35, 0.85], [38, 0.93]]],
  ['estoc-5', [[9, 0.03], [12, 0.07], [13, 0.11], [15, 0.17], [17, 0.24], [18, 0.29], [19, 0.345], [20, 0.38], [22, 0.45], [25, 0.55], [28, 0.65], [31, 0.75], [34, 0.84], [37, 0.93]]]],
  mains: { 'haut-11': { 17: [305, 151, 37], 21: [171, 307, -79] }, 'taille-5': { 20: [244, 292, -59, 0.6], 29: [199, 367, -156] }, 'estoc-5': { 19: [157, 319, -140], 20: [150, 315, -174], 22: [150, 310, -175], 25: [148, 311, -175] } } } };
const [, , n, apercu] = process.argv, F = FILMS[n], W = 640, N = W * W, E = CADRE.cote / W, r1 = (v) => Math.round(v * 10) / 10;

async function image(film, i) {
  const { data: d } = await sharp(`${F.dossier}${film}/${String(i).padStart(3, '0')}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const m = F.mains[film]?.[i], q = m ? { x: m[0], y: m[1], a: m[2] * Math.PI / 180, vu: m[3] ?? 1 } : { ...baton(d, W, null), vu: 1 };
  if (q.x === undefined) console.log('⚠️ pas de bâton', film, i);
  const K = [0, 1, 2].map((c) => { const L = []; for (let x = 4; x < W - 4; x += 3) L.push(d[(8 * W + x) * 3 + c]); return L.sort((a, b) => a - b)[L.length >> 1]; }), GK = K[1] - Math.max(K[0], K[2]);
  const o = Buffer.alloc(N * 4), trou = new Uint8Array(N), ux = Math.cos(q.a), uy = Math.sin(q.a);
  for (let j = 0; j < N; j++) {
    const p = [d[j * 3], d[j * 3 + 1], d[j * 3 + 2]], x = j % W, y = j / W | 0, t = (x - q.x) * ux + (y - q.y) * uy, e = Math.abs((x - q.x) * uy - (y - q.y) * ux), s = Math.max(...p) - Math.min(...p);
    if (rose(...p) > 14 && p[0] > 70 && p[2] > 55 && e < 60) { trou[j] = 1; continue; } // le bâton et ses reflets
    const clair = (p[0] + p[1] + p[2]) / 3 > 120;
    if (clair && t > 22 && e < 45 && !(p[0] > p[1] + 18 && p[1] > p[2])) { trou[j] = 1; continue; } // les traînées pâles autour
    const part = Math.max(0, Math.min(1, (p[1] - Math.max(p[0], p[2])) / GK)), a = Math.max(0, Math.min(1, (1 - part - 0.1) / 0.84)); if (a < 0.04) continue;
    const z = Math.max(a, 0.2), v = p.map((c, k) => Math.max(0, Math.min(255, (c - (1 - z) * K[k]) / z))); v[1] = Math.min(v[1], Math.max(v[0], v[2]) + (a > 0.97 ? 8 : 0));
    for (let c = 0; c < 3; c++) o[j * 4 + c] = v[c]; o[j * 4 + 3] = 255 * a;
  }
  // Là où le bâton passait devant le corps, on prolonge le tissu des deux côtés ; ailleurs, du vide.
  const vx = -uy, vy = ux, copie = Buffer.from(o);
  for (let j = 0; j < N; j++) if (trou[j]) { const x = j % W, y = j / W | 0, B = []; for (const s of [-1, 1]) for (let k = 1; k < 16; k++) { const X = Math.round(x + vx * k * s), Y = Math.round(y + vy * k * s); if (X < 0 || Y < 0 || X >= W || Y >= W) break; const l = Y * W + X; if (!trou[l]) { const X2 = Math.min(W - 1, Math.max(0, Math.round(X + vx * s * 2))), Y2 = Math.min(W - 1, Math.max(0, Math.round(Y + vy * s * 2))), l2 = Y2 * W + X2; if (copie[l2 * 4 + 3] > 200) B.push([l2, k]); break; } }
    if (B.length === 2) { const f = B[1][1] / (B[0][1] + B[1][1]); for (let c = 0; c < 3; c++) o[j * 4 + c] = copie[B[0][0] * 4 + c] * f + copie[B[1][0] * 4 + c] * (1 - f); o[j * 4 + 3] = 255; } }
  // Les fantômes du bâton : des traits pâles et fins, seuls dans le vide
  const plein = Buffer.from(o), clair = (j) => (plein[j * 4] + plein[j * 4 + 1] + plein[j * 4 + 2]) / 3, peau = (j) => plein[j * 4] > plein[j * 4 + 1] + 18 && plein[j * 4 + 1] > plein[j * 4 + 2];
  for (let y = 7; y < W - 7; y++) for (let x = 7; x < W - 7; x++) { const j = y * W + x; if (!plein[j * 4 + 3] || clair(j) < 85 || peau(j) || Math.hypot(x - q.x, y - q.y) > 190) continue; let s = 0; for (let b = -7; b <= 7; b += 2) for (let a = -7; a <= 7; a += 2) { const l = j + b * W + a; if (plein[l * 4 + 3] > 120 && clair(l) < 85) s++; } if (s < 12) o[j * 4 + 3] = 0; }
  // En courant, la jambe floue prend la couleur du fond : on lui rend son noir
  if (film.startsWith('course')) for (let j = N * 0.62 | 0; j < N; j++) if (o[j * 4 + 3] && clair(j) > 70 && !peau(j)) { const g = clair(j), v = 26 + (g - 70) * 0.25; for (let c = 0; c < 3; c++) o[j * 4 + c] = v; }
  // Les miettes : tout ce qui n'est pas relié au corps
  const vu = new Uint8Array(N); let corps = null; const T = [];
  for (let s = 0; s < N; s++) if (!vu[s] && o[s * 4 + 3] > 20) { const P = [s]; vu[s] = 1; for (let k = 0; k < P.length; k++) { const c = P[k], x = c % W, y = c / W | 0; for (const l of [x > 0 ? c - 1 : -1, x < W - 1 ? c + 1 : -1, y > 0 ? c - W : -1, y < W - 1 ? c + W : -1]) if (l >= 0 && !vu[l] && o[l * 4 + 3] > 20) { vu[l] = 1; P.push(l); } } T.push(P); if (!corps || P.length > corps.length) corps = P; }
  for (const P of T) if (P !== corps && (P.length < 260 || P.reduce((v, l) => v + o[l * 4] + o[l * 4 + 1] + o[l * 4 + 2], 0) / P.length > 240)) for (const l of P) o[l * 4 + 3] = 0; // petites, ou pâles
  for (let j = 0; j < N; j++) if (o[j * 4 + 3] <= 20) o[j * 4 + 3] = 0;
  let x0 = W, y0 = W, x1 = 0, y1 = 0; for (let j = 0; j < N; j++) if (o[j * 4 + 3] > 40) { const x = j % W, y = j / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  // Le visage : la peau, tout en haut du corps
  let sx = 0, sy = 0, sn = 0; for (let y = y0; y < y0 + 120; y++) for (let x = 0; x < W; x++) { const j = (y * W + x) * 4; if (o[j + 3] > 200 && o[j] > 170 && o[j] > o[j + 1] + 18 && o[j + 1] > o[j + 2] + 2 && o[j + 1] > 110) { sx += x; sy += y; sn++; } }
  return { o, x0, y0, l: x1 - x0 + 1, h: y1 - y0 + 1, q, visage: sn > 25 ? [sx / sn, sy / sn] : null };
}
const I = [], ajoute = async (film, L) => { const a = I.length; for (const i of L) I.push({ nom: `${film} ${i}`, ...await image(film, i) }); return Array.from(L, (_, k) => a + k); };
const repos = await ajoute(...F.repos), course = await ajoute(...F.course), coups = []; for (const [film, L] of F.coups) coups.push({ i: await ajoute(film, L.map((e) => e[0])), k: L.map((e) => e[1]) });
// Rangement par hauteur, en lignes. Deux lignes par feuille.
let X = 0, Y = 0, ligne = 0, rang = 0; const debuts = [0]; for (const c of [...I].sort((a, b) => b.h - a.h)) { if (X + c.l + 4 > LARGE) { X = 0; Y += ligne + 4; ligne = 0; if (++rang % 2 === 0) debuts.push(Y); } c.X = X; c.Y = Y; c.feuille = debuts.length - 1; X += c.l + 4; ligne = Math.max(ligne, c.h); }
const haut = Y + ligne, pieces = await Promise.all(I.map(async (c) => ({ input: await sharp(c.o, { raw: { width: W, height: W, channels: 4 } }).extract({ left: c.x0, top: c.y0, width: c.l, height: c.h }).png().toBuffer(), left: c.X, top: c.Y })));
const planche = await sharp({ create: { width: LARGE, height: haut, channels: 4, background: '#0000' } }).composite(pieces).png().toBuffer();
for (const [i, y] of debuts.entries()) await sharp(planche).extract({ left: 0, top: y, width: LARGE, height: (debuts[i + 1] ?? haut) - y }).webp({ quality: 90, alphaQuality: 94 }).toFile(`${JEU}assets/tenues/${n}-film-${i}.webp`);
const ref = I[repos[0]].visage; let der = ref; // l'écart du visage depuis la pose de repos : ses yeux le suivent
const cases = I.map((c) => { if (c.visage && Math.hypot(c.visage[0] - ref[0], c.visage[1] - ref[1]) < 170) der = c.visage; return [c.X, c.Y - debuts[c.feuille], c.l, c.h, r1(c.x0 * E + CADRE.x), r1(c.y0 * E + CADRE.y), r1(c.q.x * E + CADRE.x), r1(c.q.y * E + CADRE.y), Math.round(c.q.a * 1000) / 1000, c.q.vu, r1((der[0] - ref[0]) * E), r1((der[1] - ref[1]) * E), c.feuille]; });
writeFileSync(`${JEU}films-heros.js`, `// Écrit par outils/heros/film/planche.mjs, ne pas modifier à la main.
// cases : [x, y, largeur, hauteur dans la planche, x, y dans l'illustration, main x, y, angle de l'arme, longueur vue, écart du visage x, y, feuille]. e : taille d'un point.
export const FILMS_HEROS = { ${n}: ${JSON.stringify({ e: E, feuilles: debuts.length, repos, course, coups, cases })} };\n`);
console.log(I.length, 'images,', LARGE, 'x', haut, '; en mémoire', (I.reduce((s, c) => s + c.l * c.h * 4, 0) / 1048576).toFixed(1), 'Mo');
if (apercu) await sharp({ create: { width: LARGE, height: haut, channels: 4, background: '#b8a0c8' } }).composite([{ input: planche }, { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${LARGE}" height="${haut}">${I.map((c) => { const x = c.X + c.q.x - c.x0, y = c.Y + c.q.y - c.y0; return `<line x1="${x}" y1="${y}" x2="${x + Math.cos(c.q.a) * 90}" y2="${y + Math.sin(c.q.a) * 90}" stroke="#06f" stroke-width="3"/><circle cx="${x}" cy="${y}" r="7" fill="none" stroke="#ff0" stroke-width="3"/>${c.visage ? `<circle cx="${c.X + c.visage[0] - c.x0}" cy="${c.Y + c.visage[1] - c.y0}" r="4" fill="#0f0"/>` : ''}<text x="${c.X + 4}" y="${c.Y + 22}" font-size="20" fill="#000">${c.nom}</text>`; }).join('')}</svg>`) }]).png().toFile(apercu);
