// Range les images choisies des vidéos du héros dans des feuilles de deux lignes (ouvertes une par une dans le jeu), sans le fond ni le bâton rose, et écrit où sont la main, l'arme et les yeux.
// Depuis la racine : node games/roi-des-ombres/outils/heros/film/planche.mjs <tenue> [apercu.png] : écrit assets/tenues/<tenue>-film-0.webp… et sa part de films-heros.js
import sharp from 'sharp'; import { writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { suivre, rose } from './suivre.mjs'; import { CADRE, LONG } from './depart.mjs';
const JEU = fileURLToPath(new URL('../../../', import.meta.url)), LARGE = 2048, VIDEOS = '.snaps/heros-films/c/', POSES = '.snaps/heros-films/poses/';
const [, , n, apercu] = process.argv, W = 640, N = W * W, E = CADRE.cote / W, r1 = (v) => Math.round(v * 10) / 10, FONCE = n > 3 && n < 8, VESTE = n === '1', VIOLET = n === '4' || n === '6'; // tissus noirs ; veste verte, comme le fond
// Graine de chaque vidéo : 5, 6 pour la course, sauf celles qu'il a fallu retourner.
const GRAINES = { 5: { 'haut-1': 31, 'haut-1b': 31, repos: 31 }, 4: { course: 9, boucle: 9 }, 6: { course: 9, boucle: 9 }, 7: { course: 9, boucle: 9 } }, graine = (q) => GRAINES[n]?.[q] ?? (q === 'course' || q === 'boucle' ? 6 : 5);
const EVITE = { 2: { 'haut-1': [9, 10, 11, 12, 13, 14, 15] }, 0: { 'taille-2': [14, 15], 'haut-3': [4] }, }, FACE = [11, 12, 13, 14]; // images abîmées par le flou ; et la taille quand l'arme pointe vers nous
// Un coup : [vidéo, nombre d'images, de l'instant, à l'instant]. L'impact des règles tombe à 0,38. Les images sont prises là où l'arme bouge.
const COUPS = [
  [['haut-1', 3, 0.03, 0.11], ['haut-1b', 3, 0.15, 0.25], ['haut-2', 5, 0.28, 0.37], ['haut-3', 5, 0.5, 0.92]],
  [['taille-1', 5, 0.03, 0.25], ['taille-2', 3, 0.31, 0.38], ['taille-3', 5, 0.5, 0.92]],
  [['estoc-1', 4, 0.03, 0.24], ['estoc-2', 4, 0.31, 0.385], ['estoc-3', 5, 0.5, 0.92]]];
const mains = JSON.parse(readFileSync(`${POSES}${n}-mains.json`)), lues = {};

/** Une vidéo : ses images et la main sur chacune. */
async function video(q) {
  if (lues[q]) return lues[q];
  const dos = `${VIDEOS}${n}-${q}-${graine(q)}/`, L = readdirSync(dos).filter((x) => /^\d+\.png$/.test(x)).sort(), images = await Promise.all(L.map((x) => sharp(dos + x).removeAlpha().raw().toBuffer()));
  const coup = q.split('-')[0]; let debut = mains.repos, fin = null;
  if (q === 'haut-1') fin = mains['haut-leve']; else if (q === 'haut-1b') { debut = mains['haut-leve']; fin = mains['haut-arme']; } else if (q.endsWith('-1')) fin = mains[coup + '-arme']; else if (q.endsWith('-2')) { debut = mains[coup + '-arme']; fin = mains[coup + '-frappe']; } else if (q.endsWith('-3')) { debut = mains[coup + '-frappe']; fin = mains.repos; }
  if (q === 'boucle') { const c = await video('course'), m = c.main[c.main.length - 1]; debut = fin = [m.x, m.y, m.a]; }
  return (lues[q] = { images, main: suivre(images, W, LONG / E, debut, fin) });
}
/** Les nb images qui partagent le mouvement en parts égales. */
async function choix(q, nb) {
  const { main: M, images } = await video(q), C = [0]; for (let i = 1; i < images.length; i++) C.push(C[i - 1] + 0.4 + Math.hypot(M[i].x - M[i - 1].x, M[i].y - M[i - 1].y) / 8 + Math.abs(Math.atan2(Math.sin(M[i].a - M[i - 1].a), Math.cos(M[i].a - M[i - 1].a))) * 8);
  const T = C[C.length - 1], L = []; for (let k = 1; k <= nb; k++) { let m = -1; for (let i = 0; i < C.length; i++) if (i > (L[L.length - 1] ?? 0) && !EVITE[n]?.[q]?.includes(i) && !(q === 'taille-2' && FACE.includes(i)) && (m < 0 || Math.abs(C[i] - T * k / nb) + (M[i].devine ? 3 : 0) < Math.abs(C[m] - T * k / nb) + (M[m].devine ? 3 : 0))) m = i; if (m >= 0) L.push(m); } return L;
}
let ref0 = null; // le visage au repos
async function image(film, i) {
  const V = await video(film), d = V.images[i], q = V.main[i];
  const K = [0, 1, 2].map((c) => { const L = []; for (let x = 4; x < W - 4; x += 3) L.push(d[(8 * W + x) * 3 + c]); return L.sort((a, b) => a - b)[L.length >> 1]; }), GK = K[1] - Math.max(K[0], K[2]);
  const o = Buffer.alloc(N * 4), trou = new Uint8Array(N), ux = Math.cos(q.a), uy = Math.sin(q.a);
  // Une veste verte n'est pas du fond : seul ce qui touche le fond peut devenir transparent
  const bord = new Uint8Array(N); if (VESTE) for (let j = 0; j < N; j++) if (Math.hypot(d[j * 3] - K[0], d[j * 3 + 1] - K[1], d[j * 3 + 2] - K[2]) < 45) { const x = j % W, y = j / W | 0; for (let b = -4; b <= 4; b++) for (let c = -4; c <= 4; c++) if (x + c >= 0 && y + b >= 0 && x + c < W && y + b < W) bord[(y + b) * W + x + c] = 1; }
  for (let j = 0; j < N; j++) {
    const p = [d[j * 3], d[j * 3 + 1], d[j * 3 + 2]], x = j % W, y = j / W | 0, t = (x - q.x) * ux + (y - q.y) * uy, e = Math.abs((x - q.x) * uy - (y - q.y) * ux), s = Math.max(...p) - Math.min(...p);
    const R = rose(...p); if ((R > 14 && p[0] > 70 && p[2] > 55 && e < 60) || (R > 45 && p[0] > 110)) { trou[j] = 1; continue; } // le bâton et ses reflets
    const clair = (p[0] + p[1] + p[2]) / 3 > 120;
    if (FONCE && clair && t > 22 && e < 45 && !(p[0] > p[1] + 18 && p[1] > p[2])) { trou[j] = 1; continue; } // les traînées pâles autour
    const part = Math.max(0, Math.min(1, (p[1] - Math.max(p[0], p[2])) / GK)), a = VESTE && !bord[j] ? 1 : Math.max(0, Math.min(1, (1 - part - 0.1) / 0.84)); if (a < 0.04) continue;
    const z = Math.max(a, 0.2), v = p.map((c, k) => Math.max(0, Math.min(255, (c - (1 - z) * K[k]) / z))); if (!VESTE || bord[j]) v[1] = Math.min(v[1], Math.max(v[0], v[2]) + (a > 0.97 ? 8 : 0));
    for (let c = 0; c < 3; c++) o[j * 4 + c] = v[c]; o[j * 4 + 3] = 255 * a;
  }
  // Là où le bâton passait devant le corps, on prolonge le tissu des deux côtés ; ailleurs, du vide.
  const vx = -uy, vy = ux, copie = Buffer.from(o);
  for (let j = 0; j < N; j++) if (trou[j]) { const x = j % W, y = j / W | 0, B = []; for (const s of [-1, 1]) for (let k = 1; k < 28; k++) { const X = Math.round(x + vx * k * s), Y = Math.round(y + vy * k * s); if (X < 0 || Y < 0 || X >= W || Y >= W) break; const l = Y * W + X; if (!trou[l]) { const X2 = Math.min(W - 1, Math.max(0, Math.round(X + vx * s * 2))), Y2 = Math.min(W - 1, Math.max(0, Math.round(Y + vy * s * 2))), l2 = Y2 * W + X2; if (copie[l2 * 4 + 3] > 200) B.push([l2, k]); break; } }
    if (B.length === 1 && B[0][1] <= 10 && copie[B[0][0] * 4] + copie[B[0][0] * 4 + 1] + copie[B[0][0] * 4 + 2] < 330) B.push(B[0]); // au bord du corps : la moitié du bâton redevient tissu
    if (B.length === 2) { const f = B[1][1] / (B[0][1] + B[1][1]); for (let c = 0; c < 3; c++) o[j * 4 + c] = copie[B[0][0] * 4 + c] * f + copie[B[1][0] * 4 + c] * (1 - f); o[j * 4 + 3] = 255; if (FONCE) { const m = (o[j * 4] + o[j * 4 + 1] + o[j * 4 + 2]) / 3; if (m > 38) for (let c = 0; c < 3; c++) o[j * 4 + c] *= 38 / m; } } }
  // Les fantômes du bâton : des traits pâles et fins, seuls dans le vide
  const plein = Buffer.from(o), clair = (j) => (plein[j * 4] + plein[j * 4 + 1] + plein[j * 4 + 2]) / 3, peau = (j) => plein[j * 4] > plein[j * 4 + 1] + 18 && plein[j * 4 + 1] > plein[j * 4 + 2];
  for (let y = 7; y < W - 7; y++) for (let x = 7; x < W - 7; x++) { const j = y * W + x; if (!plein[j * 4 + 3] || clair(j) < 85 || (peau(j) && ((x - q.x) * ux + (y - q.y) * uy < 45 || Math.abs((x - q.x) * uy - (y - q.y) * ux) > 14)) || Math.hypot(x - q.x, y - q.y) > 190) continue; let s = 0; for (let b = -7; b <= 7; b += 2) for (let a = -7; a <= 7; a += 2) { const l = j + b * W + a; if (plein[l * 4 + 3] > 120 && (!FONCE || clair(l) < 85)) s++; } if (s < 12) o[j * 4 + 3] = 0; }
  // Le long de l'arme, hors du corps : une traînée est plus étroite qu'un bras
  { const p2 = Buffer.from(o); for (let y = 15; y < W - 15; y++) for (let x = 15; x < W - 15; x++) { const j = y * W + x, t = (x - q.x) * ux + (y - q.y) * uy; if (!p2[j * 4 + 3] || t < 26 || t > 260 || Math.abs((x - q.x) * uy - (y - q.y) * ux) > 50 || clair(j) < 85) continue; let s = 0; for (let b = -15; b <= 15; b += 3) for (let a = -15; a <= 15; a += 3) if (p2[(j + b * W + a) * 4 + 3] > 120) s++; if (s < 52) o[j * 4 + 3] = 0; } }
  // Les reflets roses du bâton sur la main et les vêtements
  for (let j = 0; j < N; j++) { const k = j * 4, r = o[k], g = o[k + 1], b = o[k + 2]; if (!o[k + 3] || (VIOLET && b > r) || Math.min(r, b) - g < 5) continue; const x = j % W - q.x, y = (j / W | 0) - q.y; if (Math.hypot(x, y) > 60 && Math.abs(x * uy - y * ux) > 40) continue; o[k] = Math.min(r, g * 1.12 + 2); o[k + 2] = Math.min(b, g * 1.04 + 2); }
  // Le liseré clair que le fond laisse au bord des tissus noirs
  if (FONCE) for (let tour = 0; tour < 3; tour++) { const p3 = Buffer.from(o); for (let j = W; j < N - W; j++) { const k = j * 4; if (!p3[k + 3] || clair(j) < 95 || Math.max(p3[k], p3[k + 1], p3[k + 2]) - Math.min(p3[k], p3[k + 1], p3[k + 2]) > 50) continue; if (Math.min(p3[k - 1], p3[k + 7], p3[k - W * 4 + 3], p3[k + W * 4 + 3]) < 40) o[k + 3] = 0; } }
  // Les halos clairs et verdâtres accrochés au corps
  for (let tour = 0; tour < 45; tour++) { const p4 = Buffer.from(o); let n4 = 0; for (let j = W; j < N - W; j++) { const k = j * 4, g = d[j * 3 + 1]; const vert = g - Math.max(d[j * 3], d[j * 3 + 2]) >= 5 && d[j * 3] + g + d[j * 3 + 2] >= 375, pale = film === 'boucle' && n === '3' && clair(j) > 115 && Math.max(d[j * 3], d[j * 3 + 1], d[j * 3 + 2]) - Math.min(d[j * 3], d[j * 3 + 1], d[j * 3 + 2]) < 60 && Math.hypot(j % W - q.x, (j / W | 0) - q.y) < 170 && (j / W | 0) > 340 && (j / W | 0) < 480; if (!p4[k + 3] || !(vert || pale)) continue; if (Math.min(p4[k - 1], p4[k + 7], p4[k - W * 4 + 3], p4[k + W * 4 + 3]) < 40) { o[k + 3] = 0; n4++; } } if (!n4) break; }
  // En courant, la jambe floue prend la couleur du fond : on lui rend son noir
  if (n === '5' && film === 'boucle') for (let j = N * 0.62 | 0; j < N; j++) if (o[j * 4 + 3] && clair(j) > 70 && !peau(j)) { const g = clair(j), v = 26 + (g - 70) * 0.25; for (let c = 0; c < 3; c++) o[j * 4 + c] = v; }
  // Les miettes : tout ce qui n'est pas relié au corps
  const vu = new Uint8Array(N); let corps = null; const T = [];
  for (let s = 0; s < N; s++) if (!vu[s] && o[s * 4 + 3] > 20) { const P = [s]; vu[s] = 1; for (let k = 0; k < P.length; k++) { const c = P[k], x = c % W, y = c / W | 0; for (const l of [x > 0 ? c - 1 : -1, x < W - 1 ? c + 1 : -1, y > 0 ? c - W : -1, y < W - 1 ? c + W : -1]) if (l >= 0 && !vu[l] && o[l * 4 + 3] > 20) { vu[l] = 1; P.push(l); } } T.push(P); if (!corps || P.length > corps.length) corps = P; }
  for (const P of T) if (P !== corps && (P.length < 260 || P.reduce((v, l) => v + o[l * 4] + o[l * 4 + 1] + o[l * 4 + 2], 0) / P.length > 240)) for (const l of P) o[l * 4 + 3] = 0; // petites, ou pâles
  for (let j = 0; j < N; j++) if (o[j * 4 + 3] <= 20) o[j * 4 + 3] = 0;
  let x0 = W, y0 = W, x1 = 0, y1 = 0; for (let j = 0; j < N; j++) if (o[j * 4 + 3] > 40) { const x = j % W, y = j / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  // Le visage : la peau, tout en haut du corps
  let sx = 0, sy = 0, sn = 0; for (let y = ref0 ? 0 : y0; y < (ref0 ? 400 : y0 + 120); y++) for (let x = 0; x < W; x++) { const j = (y * W + x) * 4; if (o[j + 3] > 200 && o[j] > 170 && o[j] > o[j + 1] + 18 && o[j + 1] > o[j + 2] + 2 && o[j + 1] > 110) { if (ref0 && Math.hypot(x - ref0[0], y - ref0[1]) > 120) continue; sx += x; sy += y; sn++; } }
  const visage = sn > 25 ? [sx / sn, sy / sn] : null; ref0 ??= visage; return { o, x0, y0, l: x1 - x0 + 1, h: y1 - y0 + 1, q, visage };
}
const I = [], ajoute = async (film, L) => { const a = I.length; for (const i of L) I.push({ nom: `${film} ${i}`, ...await image(film, i) }); return Array.from(L, (_, k) => a + k); };
const repos = await ajoute('repos', [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30]), course = await ajoute('boucle', [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22]), coups = [];
for (const P of COUPS) { const i = [], k = []; for (const [q, nb, a, b] of P) { const L = await choix(q, nb); i.push(...await ajoute(q, L)); L.forEach((_, j) => k.push(Math.round((a + (b - a) * (L.length > 1 ? j / (L.length - 1) : 1)) * 1000) / 1000)); } coups.push({ i, k }); }
// Rangement par hauteur, en lignes. Deux lignes par feuille.
let X = 0, Y = 0, ligne = 0, rang = 0; const debuts = [0]; for (const c of [...I].sort((a, b) => b.h - a.h)) { if (X + c.l + 4 > LARGE) { X = 0; Y += ligne + 4; ligne = 0; if (++rang % 2 === 0) debuts.push(Y); } c.X = X; c.Y = Y; c.feuille = debuts.length - 1; X += c.l + 4; ligne = Math.max(ligne, c.h); }
const haut = Y + ligne, pieces = await Promise.all(I.map(async (c) => ({ input: await sharp(c.o, { raw: { width: W, height: W, channels: 4 } }).extract({ left: c.x0, top: c.y0, width: c.l, height: c.h }).png().toBuffer(), left: c.X, top: c.Y })));
const planche = await sharp({ create: { width: LARGE, height: haut, channels: 4, background: '#0000' } }).composite(pieces).png().toBuffer();
for (const x of readdirSync(`${JEU}assets/tenues`)) if (x.startsWith(`${n}-film-`)) rmSync(`${JEU}assets/tenues/${x}`);
for (const [i, y] of debuts.entries()) await sharp(planche).extract({ left: 0, top: y, width: LARGE, height: (debuts[i + 1] ?? haut) - y }).webp({ quality: 90, alphaQuality: 94 }).toFile(`${JEU}assets/tenues/${n}-film-${i}.webp`);
const ref = I[repos[0]].visage; let der = ref; // l'écart du visage depuis la pose de repos : ses yeux le suivent
const cases = I.map((c) => { if (c.visage && Math.hypot(c.visage[0] - ref[0], c.visage[1] - ref[1]) < 170) der = c.visage; return [c.X, c.Y - debuts[c.feuille], c.l, c.h, r1(c.x0 * E + CADRE.x), r1(c.y0 * E + CADRE.y), r1(c.q.x * E + CADRE.x), r1(c.q.y * E + CADRE.y), Math.round(c.q.a * 1000) / 1000, c.q.vu, r1((der[0] - ref[0]) * E), r1((der[1] - ref[1]) * E), c.feuille]; });
const { FILMS_HEROS } = await import('../../../films-heros.js'); FILMS_HEROS[n] = { e: E, feuilles: debuts.length, repos, course, coups, cases };
writeFileSync(`${JEU}films-heros.js`, `// Écrit par outils/heros/film/planche.mjs, ne pas modifier à la main.
// cases : [x, y, largeur, hauteur dans la planche, x, y dans l'illustration, main x, y, angle de l'arme, longueur vue, écart du visage x, y, feuille]. e : taille d'un point.
export const FILMS_HEROS = {
${Object.entries(FILMS_HEROS).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},\n`).join('')}};\n`);
console.log(I.length, 'images,', LARGE, 'x', haut, '; en mémoire', (I.reduce((s, c) => s + c.l * c.h * 4, 0) / 1048576).toFixed(1), 'Mo');
if (apercu) await sharp({ create: { width: LARGE, height: haut, channels: 4, background: '#b8a0c8' } }).composite([{ input: planche }, { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${LARGE}" height="${haut}">${I.map((c) => { const x = c.X + c.q.x - c.x0, y = c.Y + c.q.y - c.y0; return `<line x1="${x}" y1="${y}" x2="${x + Math.cos(c.q.a) * 90}" y2="${y + Math.sin(c.q.a) * 90}" stroke="#06f" stroke-width="3"/><circle cx="${x}" cy="${y}" r="7" fill="none" stroke="#ff0" stroke-width="3"/>${c.visage ? `<circle cx="${c.X + c.visage[0] - c.x0}" cy="${c.Y + c.visage[1] - c.y0}" r="4" fill="#0f0"/>` : ''}<text x="${c.X + 4}" y="${c.Y + 22}" font-size="20" fill="#000">${c.nom}</text>`; }).join('')}</svg>`) }]).png().toFile(apercu);
