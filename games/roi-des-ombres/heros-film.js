// Le héros en vraie animation : des images tirées d'une vidéo (outils/heros/film). Le film ne montre pas d'arme, il dit où est la main :
// roi.js y pose l'arme choisie. Une tenue sans film garde son corps articulé (articule.js).
// Mémoire : les feuilles sont ouvertes une par une, hors du jeu, le temps d'en tirer les images à la lumière du lieu ; ensuite il ne reste qu'elles.
import { FILMS_HEROS } from './films-heros.js';
import { ici, eclairee } from './lumiere.js';

const URLS = import.meta.glob('./assets/tenues/*-film-*.webp', { eager: true, query: '?url', import: 'default' });
const BORD = 10; // place du contour de lumière autour de chaque image
const POINGS = 37; // rayon de la main, dans l'illustration
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// Trois films ouverts au plus, un par rôle : le héros en combat, son rival, et le héros des grands écrans. Le rival et les grands écrans rendent leur mémoire quand on ne les voit plus.
const films = new Map(), PAUSE = 8000;
const REPOS = 0;

function ouvre(role, S, cerne) {
  const D = FILMS_HEROS[S], ici = performance.now();
  for (const [r, f] of films) if (r !== role && r !== 'heros' && ici - f.vu > PAUSE) { ferme(f); films.delete(r); }
  if (!D) return null;
  let f = films.get(role);
  if (f && f.S !== S && role === 'grand' && ici - f.vu < 100) return null; // deux tenues à la fois sur le même écran : une seule bouge
  if (f?.S !== S) {
    if (f) ferme(f);
    films.set(role, f = { S, role, D, cerne, images: new Array(D.cases.length).fill(null), lieux: new Array(D.cases.length).fill(undefined), utiles: role === 'rival' ? new Set([...D.repos, ...D.coups[0].i]) : null, feuille: null, num: -1, ouvre: false, pret: false, tour: 0, debut: null, appel: null });
  }
  f.vu = ici;
  return f;
}
/** La série d'images qu'il faut : l'épée, les deux dagues ou les grands écrans. */
const serie = (n, { fin, paire }) => `${n}${fin ? 'g' : paire ? 'd' : ''}`;
/** A-t-il un film ? Alors les gestes articulés ne se préparent pas d'avance. */
export const aUnFilm = (n, o) => !!FILMS_HEROS[serie(n, o)];
function charge(f, i) {
  f.ouvre = true; ferme(f);
  fetch(URLS[`./assets/tenues/${f.S}-film-${i}.webp`]).then((r) => r.blob()).then(createImageBitmap).then((b) => { if (films.get(f.role) !== f) return b.close(); f.feuille = b; f.num = i; f.ouvre = false; }, () => { setTimeout(() => { f.ouvre = false; }, 5000); });
}
const ferme = (f) => { f.feuille?.close(); f.feuille = null; f.num = -1; };
/** Cheveux d'argent du rival : la zone des cheveux au repos, déplacée avec son visage. Même teinte que argente (roi.js). */
function argente(c, [, , , , X, Y, mx, my, , , ex, ey], e) {
  const L = c.width, H = Math.min(c.height, Math.ceil((180 + ey - Y) / e) + BORD); if (H < 6) return;
  const g = c.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, L, H), p = d.data, somb = new Uint8Array(L * H);
  for (let i = 0; i < L * H; i++) { const k = i * 4; somb[i] = p[k + 3] > 200 && p[k] - p[k + 2] < 9 && 0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2] < 105 ? 1 : 0; }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < L - 1; x++) {
    const i = y * L + x, k = i * 4, u = X + (x - BORD) * e - ex, v = Y + (y - BORD) * e - ey;
    if (!somb[i] || v < 20 || Math.hypot(u + ex - mx, v + ey - my) < 80 || u < 300 || u > 462 || (v > 112 && u > 438) || v > 180 || (v > 154 && u < 400)) continue;
    let n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) n += somb[i + b * L + a];
    const z = Math.min(1, Math.max(0, (n / 9 - 0.55) / 0.33)), q = z * z * (3 - 2 * z), l = 0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2], w = 74 + l * 2.7;
    p[k] += (Math.min(246, w) - p[k]) * q; p[k + 1] += (Math.min(248, w * 1.03) - p[k + 1]) * q; p[k + 2] += (Math.min(255, w * 1.2) - p[k + 2]) * q;
  }
  g.putImageData(d, 0, 0);
}
/** Une image du film, éclairée par le lieu et cernée de lumière. */
function prepare(f, i, l) {
  const [x, y, w, h] = f.D.cases[i], W = w + BORD * 2, H = h + BORD * 2, brut = toile(W, H);
  brut.getContext('2d').drawImage(f.feuille, x, y, w, h, BORD, BORD, w, h);
  if (f.role !== 'heros') { if (f.role === 'rival') argente(brut, f.D.cases[i], f.D.e); f.lieux[i] = l; f.images[i] = brut; return; } // le rival et les grands écrans : ni lumière du lieu, ni contour
  const net = eclairee(brut), s = toile(W, H), g = s.getContext('2d'); g.drawImage(brut, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = f.cerne; g.fillRect(0, 0, W, H);
  const c = toile(W, H), q = c.getContext('2d');
  for (const [r, a] of [[5, 0.05], [2.2, 0.28]]) { q.globalAlpha = a; for (let k = 0; k < 12; k++) q.drawImage(s, Math.cos(k * Math.PI / 6) * r, Math.sin(k * Math.PI / 6) * r); }
  q.globalAlpha = 1; q.drawImage(net, 0, 0);
  for (const z of [brut, s, net, f.images[i]]) if (z) z.width = z.height = 0; // rendues tout de suite : l'iPhone tarde à le faire
  f.lieux[i] = l; f.images[i] = c;
}
/** Une image de temps en temps, feuille par feuille : le jeu ne saccade pas. Après un changement de lieu, les anciennes servent en attendant. */
function avance(f) {
  if (f.ouvre || (++f.tour % (f.pret ? 3 : 2))) return;
  const l = f.role === 'heros' ? ici() : REPOS, reste = (k) => (!f.utiles || f.utiles.has(k)) && (!f.images[k] || f.lieux[k] !== l);
  if (f.pret && f.dernier === l) return;
  let i = f.feuille ? f.D.cases.findIndex((c, k) => c[12] === f.num && reste(k)) : -1;
  if (i >= 0) return prepare(f, i, l);
  i = f.D.cases.findIndex((c, k) => reste(k));
  if (i >= 0) return charge(f, f.D.cases[i][12]);
  ferme(f); f.pret = true; f.dernier = l;
}

const tour = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)); // b, par le chemin le plus court depuis a
/** Deux images voisines et la part de la seconde. */
function moment(D, k, combo, course, t, appel) {
  if (appel >= 0) { // il lève la main, puis la tient tendue
    const q = appel * 11, l = D.appel.length; if (q < l) return [D.appel[q | 0], D.appel[q | 0], 0];
    const T = D.tient, r = ((q - l) * 0.4) % (T.length * 2 - 2), a = Math.floor(r), va = (z) => T[z < T.length ? z : T.length * 2 - 2 - z]; return [va(a), va((a + 1) % (T.length * 2 - 2)), r - a];
  }
  if (k >= 0) {
    const { i, k: T } = D.coups[combo % D.coups.length];
    if (k < T[0] || k > T[T.length - 1] + 0.035) return null;
    let j = 0; while (j < T.length - 1 && T[j + 1] <= k) j++;
    return [i[j], i[Math.min(j + 1, i.length - 1)], 0]; // un coup est vif : pas de fondu
  }
  const L = course > 0 ? D.course : D.repos, q = (t * (course > 0 ? 13 : 5.2)) % L.length, j = Math.floor(q);
  return [L[j], L[(j + 1) % L.length], course > 0 ? 0 : q - j];
}
/** Écran titre : le film du combat se prépare pendant que le joueur lit. */
export function chauffe(n, cerne, o) { const f = ouvre('heros', serie(n, o), cerne); if (f) avance(f); }
/** Ce qu'il faut dessiner, ou null si le film n'existe pas ou n'est pas encore là. o : { fin (grand écran), paire (deux dagues), rival, appel (« Lève-toi ») } */
export function filme(n, cerne, k, combo, course, t, o) {
  const f = ouvre(o.fin ? 'grand' : o.rival ? 'rival' : 'heros', serie(n, o), cerne);
  if (!f) return null;
  avance(f);
  if (!f.pret) return null;
  if (f.debut === null || t < f.debut) f.debut = t; f.appel = o.appel ? f.appel ?? t : null; // le repos part de la première image, celle de l'illustration : pas d'à-coup
  const u = t - f.debut, m = moment(f.D, k, combo, course, u, o.appel ? Math.max(0, t - f.appel) : -1) ?? moment(f.D, -1, 0, 0, u), a = f.images[m[0]], b = m[2] > 0.02 ? f.images[m[1]] : null;
  const A = f.D.cases[m[0]], B = f.D.cases[m[1]], q = b ? m[2] : 0, r = (j) => A[j] + (B[j] - A[j]) * q;
  const x = r(6), y = r(7), angle = A[8] + tour(0, B[8] - A[8]) * q;
  const gauche = A[16] > 0 ? tenue(r(13), r(14), A[15] + tour(0, B[15] - A[15]) * q, o.fin ? 1 : r(16), 1) : null; // la main gauche, quand elle tient une dague
  return { D: f.D, e: f.D.e, a, b, A, B, q, x, y, gauche, pose: { ecart: [r(10), r(11)], dm: 0 }, main: (long) => tenue(x, y, angle, o.fin ? 1 : r(9), long) };
}
const tenue = (x, y, axe, vu, long) => ({ x, y, X: Math.cos(axe) * long * vu, Y: Math.sin(axe) * long * vu, axe, long: vu });
/** Dessine le corps. main : seulement cette main { x, y }, par-dessus la poignée. */
export function corpsFilme(c, { e, a, b, A, B, q }, main = null) {
  const pose = (img, C) => c.drawImage(img, C[4] - BORD * e, C[5] - BORD * e, img.width * e, img.height * e);
  if (main) { c.save(); c.beginPath(); c.arc(main.x, main.y, POINGS, 0, 7); c.clip(); }
  pose(a, A);
  if (b && !main) { const g = c.globalAlpha; c.globalAlpha = g * q; pose(b, B); c.globalAlpha = g; }
  if (main) c.restore();
}
