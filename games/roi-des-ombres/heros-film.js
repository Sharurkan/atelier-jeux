// Le héros en vraie animation : des images tirées d'une vidéo (outils/heros/film). Le film ne montre pas d'arme, il dit où est la main :
// roi.js y pose l'arme choisie. Une tenue sans film garde son corps articulé (articule.js).
// Mémoire : les feuilles sont ouvertes une par une, hors du jeu, le temps d'en tirer les images à la lumière du lieu ; ensuite il ne reste qu'elles.
import { FILMS_HEROS } from './films-heros.js';
import { ici, eclairee } from './lumiere.js';

const URLS = import.meta.glob('./assets/tenues/*-film-*.webp', { eager: true, query: '?url', import: 'default' });
const BORD = 10; // place du contour de lumière autour de chaque image
const POSE = 16; // rayon de la main, en points de la planche
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let F = null; // le film de la tenue portée, un seul à la fois

function ouvre(n, cerne) {
  const D = FILMS_HEROS[n];
  if (!D) return null;
  if (F?.n !== n) F = { n, D, cerne, images: new Array(D.cases.length).fill(null), lieux: new Array(D.cases.length).fill(undefined), feuille: null, num: -1, ouvre: false, pret: false, tour: 0 };
  return F;
}
/** Cette tenue a-t-elle un film ? Alors les gestes articulés ne se préparent pas d'avance. */
export const aUnFilm = (n) => !!FILMS_HEROS[n];
function charge(f, i) {
  f.ouvre = true; ferme(f);
  fetch(URLS[`./assets/tenues/${f.n}-film-${i}.webp`]).then((r) => r.blob()).then(createImageBitmap).then((b) => { if (F !== f) return b.close(); f.feuille = b; f.num = i; f.ouvre = false; }, () => { setTimeout(() => { f.ouvre = false; }, 5000); });
}
const ferme = (f) => { f.feuille?.close(); f.feuille = null; f.num = -1; };
/** Une image du film, éclairée par le lieu et cernée de lumière. */
function prepare(f, i, l) {
  const [x, y, w, h] = f.D.cases[i], W = w + BORD * 2, H = h + BORD * 2, brut = toile(W, H);
  brut.getContext('2d').drawImage(f.feuille, x, y, w, h, BORD, BORD, w, h);
  const net = eclairee(brut), s = toile(W, H), g = s.getContext('2d'); g.drawImage(brut, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = f.cerne; g.fillRect(0, 0, W, H);
  const c = toile(W, H), q = c.getContext('2d');
  for (const [r, a] of [[5, 0.05], [2.2, 0.28]]) { q.globalAlpha = a; for (let k = 0; k < 12; k++) q.drawImage(s, Math.cos(k * Math.PI / 6) * r, Math.sin(k * Math.PI / 6) * r); }
  q.globalAlpha = 1; q.drawImage(net, 0, 0);
  f.lieux[i] = l; f.images[i] = c;
}
/** Une image de temps en temps, feuille par feuille : le jeu ne saccade pas. Après un changement de lieu, les anciennes servent en attendant. */
function avance(f) {
  if (f.ouvre || ++f.tour % 3) return;
  const l = ici(), reste = (k) => !f.images[k] || f.lieux[k] !== l;
  if (f.pret && f.dernier === l) return;
  let i = f.feuille ? f.D.cases.findIndex((c, k) => c[12] === f.num && reste(k)) : -1;
  if (i >= 0) return prepare(f, i, l);
  i = f.D.cases.findIndex((c, k) => reste(k));
  if (i >= 0) return charge(f, f.D.cases[i][12]);
  ferme(f); f.pret = true; f.dernier = l;
}

const tour = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)); // b, par le chemin le plus court depuis a
/** Deux images voisines et la part de la seconde. */
function moment(D, k, combo, course, t) {
  if (k >= 0) {
    const { i, k: T } = D.coups[combo % D.coups.length];
    if (k < T[0] || k > T[T.length - 1] + 0.035) return null;
    let j = 0; while (j < T.length - 1 && T[j + 1] <= k) j++;
    return [i[j], i[Math.min(j + 1, i.length - 1)], 0]; // un coup est vif : pas de fondu
  }
  const L = course > 0 ? D.course : D.repos, q = (t * (course > 0 ? 13 : 5.2)) % L.length, j = Math.floor(q);
  return [L[j], L[(j + 1) % L.length], course > 0 ? 0 : q - j];
}
/** Ce qu'il faut dessiner, ou null si cette tenue n'a pas de film ou s'il n'est pas encore là. */
export function filme(n, cerne, k, combo, course, t) {
  const f = ouvre(n, cerne);
  if (!f) return null;
  avance(f);
  if (!f.pret) return null;
  const m = moment(f.D, k, combo, course, t) ?? moment(f.D, -1, 0, 0, t), a = f.images[m[0]], b = m[2] > 0.02 ? f.images[m[1]] : null;
  const A = f.D.cases[m[0]], B = f.D.cases[m[1]], q = b ? m[2] : 0, r = (j) => A[j] + (B[j] - A[j]) * q;
  const x = r(6), y = r(7), angle = A[8] + (tour(A[8], B[8]) - A[8]) * q;
  return { D: f.D, e: f.D.e, a, b, A, B, q, x, y, pose: { ecart: [r(10), r(11)], dm: 0 }, main: (long) => tenue(x, y, angle, r(9), long) };
}
const tenue = (x, y, axe, vu, long) => ({ x, y, X: Math.cos(axe) * long * vu, Y: Math.sin(axe) * long * vu, axe, long: vu });
/** Où est la main à l'instant k du coup, sans à-coup entre deux images : pour la traînée de la lame. */
export function mainFilmee({ D }, combo, k, long = 420) {
  const { i, k: T } = D.coups[combo % D.coups.length];
  let j = 0; while (j < T.length - 2 && T[j + 1] <= k) j++;
  const q = Math.max(0, Math.min(1, (k - T[j]) / (T[j + 1] - T[j]))), C = [-1, 0, 1, 2].map((d) => D.cases[i[Math.max(0, Math.min(i.length - 1, j + d))]]), a0 = C[1][8];
  const angles = C.map((c) => tour(a0, c[8])); // une courbe par quatre images : l'arc est rond
  const courbe = ([a, b, c, d]) => b + 0.5 * q * (c - a + q * (2 * a - 5 * b + 4 * c - d + q * (3 * (b - c) + d - a)));
  return tenue(courbe(C.map((c) => c[6])), courbe(C.map((c) => c[7])), courbe(angles), C[1][9] + (C[2][9] - C[1][9]) * q, long);
}
/** Dessine le corps. main : seulement sa main, par-dessus la poignée. */
export function corpsFilme(c, { e, a, b, A, B, q, x, y }, main = false) {
  const pose = (img, C) => c.drawImage(img, C[4] - BORD * e, C[5] - BORD * e, img.width * e, img.height * e);
  if (main) { c.save(); c.beginPath(); c.arc(x, y, POSE * e, 0, 7); c.clip(); }
  pose(a, A);
  if (b && !main) { const g = c.globalAlpha; c.globalAlpha = g * q; pose(b, B); c.globalAlpha = g; }
  if (main) c.restore();
}
