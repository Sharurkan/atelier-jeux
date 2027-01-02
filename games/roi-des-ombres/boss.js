// Monstres en images, animés par le code. L'ombre est la même image, recolorée la première fois qu'on la voit.
// Un monstre absent d'ici garde son dessin de monstres.js.
import { halo } from './trait.js';
import { accorde, oublie } from './lumiere.js';
import { FORMES_OMBRE } from './formes.js';
import urlNeant from './assets/neant.webp';
import urlNeantAttaque from './assets/neant-attaque.webp';
import { FICHES_MONSTRES } from './fiches.js';
import { FILM_NEANT } from './fiche-neant.js';
import { TAILLES, HEROS } from './tailles.js';

export { HEROS };

const FILMS = import.meta.glob('./assets/monstres/films/*.webp', { eager: true, query: '?url', import: 'default' });
const DIEUX = import.meta.glob('./assets/mythes/*.webp', { eager: true, query: '?url', import: 'default' });
const URLS = import.meta.glob('./assets/monstres/*.webp', { eager: true, query: '?url', import: 'default' });

// k : échelle ; pied : point posé au sol sous l'origine ; yeux ; souple : [début, fin] de la partie qui ondule ;
// bond : pixels parcourus vers le héros quand il attaque ; attaque : seconde pose (même cadre) ; clair : éclaircit l'image avant d'en faire une ombre ; net : œil déjà dessiné, on ne fait que l'entourer d'une lueur.
const FICHES = {
  neant: { id: 'neant', film: FILM_NEANT, url: urlNeant, attaque: urlNeantAttaque, k: 0.3, pied: [370, 864], yeux: [[171, 304, 8]], yeuxA: [[88, 376, 8]], oeil: '#ff4df0', souple: [600, 900], onde: 9, bond: 70, clair: 1.5, gueule: [-84, 134], net: 1 },
};

for (const [id, f] of Object.entries(FICHES_MONSTRES)) FICHES[id] = { ...f, id, clair: 1.3, url: f.mythe ? DIEUX[`./assets/mythes/${f.mythe}.webp`] : URLS[`./assets/monstres/${id}.webp`], attaque: URLS[`./assets/monstres/${id}-attaque.webp`] };

const SEUILS = [0, 0.35, 0.7, 1];
const tables = new Map();
/** La couleur d'ombre de chaque clarté (0 à 255), calculée une fois : recolorer une image revient à lire cette table. */
function table(rampe, clair) {
  const cle = `${rampe.join()}/${clair}`;
  let T = tables.get(cle);
  if (T) return T;
  tables.set(cle, T = new Uint32Array(256));
  for (let v = 0; v < 256; v++) {
    const l = Math.min(1, (clair * v) / 255);
    let n = 1;
    while (n < 3 && l > SEUILS[n]) n++;
    const A = rampe[n - 1], B = rampe[n], q = (l - SEUILS[n - 1]) / (SEUILS[n] - SEUILS[n - 1]), c = (j) => Math.round(A[j] + (B[j] - A[j]) * q);
    T[v] = c(0) | (c(1) << 8) | (c(2) << 16);
  }
  return T;
}
/** x, y, w, h : le morceau de l'image à prendre. Lu directement dans l'image, sans passer par la carte graphique : c'est l'attente la plus longue. */
function enOmbre(img, rampe, clair = 1, x = 0, y = 0, w = img.width, h = img.height) {
  const s = document.createElement('canvas');
  s.width = w; s.height = h;
  const g = s.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, x, y, w, h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), p = new Uint32Array(d.data.buffer), T = table(rampe, clair);
  for (let i = 0; i < p.length; i++) {
    const v = p[i];
    if (v >>> 24) p[i] = (v & 0xff000000) | T[((v & 255) * 77 + ((v >>> 8) & 255) * 151 + ((v >>> 16) & 255) * 28) >>> 8];
  }
  g.putImageData(d, 0, 0);
  return s;
}

export const bossPrets = Promise.all(Object.values(FICHES).map(async (f) => {
  const charge = async (url) => { const img = new Image(); img.src = url; await img.decode(); return img; };
  f.img = await charge(f.url);
  if (f.attaque) f.imgA = await charge(f.attaque);
  // hauteur réelle du dessin, du sommet au sol, sans la marge transparente
  const m = document.createElement('canvas');
  m.width = 48; m.height = 96;
  const g = m.getContext('2d', { willReadFrequently: true });
  g.drawImage(f.img, 0, 0, 48, 96);
  const p = g.getImageData(0, 0, 48, 96).data;
  let n = 3;
  while (n < p.length && p[n] < 60) n += 4;
  f.haut = (f.pied[1] - (Math.floor(n / 4 / 48) / 96) * f.img.height) * f.k;
  f.ombres = new Map();
}));

/** Image recolorée d'une ombre, faite à la demande : on ne garde en mémoire que les formes vues. */
function ombre(f, forme, mord) {
  const { rampe } = FORMES_OMBRE[forme];
  const cle = (mord ? 'a' : 'r') + rampe[2];
  let img = f.ombres.get(cle);
  if (!img) f.ombres.set(cle, img = enOmbre(mord ? f.imgA : f.img, rampe, f.clair));
  img.vu = temps;
  return img;
}

const reculs = new WeakMap();
function recule(img, force) {
  let c = reculs.get(img);
  if (c) return c;
  c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = force; g.fillStyle = '#54488a'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.drawImage(img, 0, 0);
  reculs.set(img, c);
  return c;
}

// Monstres qui bougent pour de vrai : une planche d'images par monstre (repos, course, attaque), chargée quand il entre en scène.
const VITE = { repos: 7, course: 16 }; // images par seconde
const COUPE = [[-0.84, 0], [-0.62, 1], [-0.42, 2], [-0.1, 3], [0.14, 4], [0.7, 5], [0.92, 6]]; // attaque : jusqu'à quel moment du coup dure chaque image (0 : les dégâts tombent)
const COUPE_SOUFFLE = [...COUPE.slice(0, 4), [0.5, 4], [0.78, 5], [0.92, 6]]; // un dragon garde la gueule ouverte tant que le feu sort
// Mémoire : sans tri, chaque monstre croisé gardait toutes ses images, et l'iPhone finissait par recharger la page en pleine partie.
// Ce qu'on ne voit plus est rendu ; la planche, elle, ne sert qu'à découper. Le temps ne compte que quand des monstres se dessinent : un retour dans le jeu ne vide rien.
const OUBLI = 30000, GARDE_PLANCHE = 3000; // millisecondes
let temps = 0, avant = 0, tri = 0;
const rends = (c) => { oublie(c); c.width = c.height = 0; }; // sans attendre le ramasse-miettes, lent à rendre les toiles sur iPhone
const films = Object.values(FICHES).filter((f) => f.film);
for (const { film: F } of films) { F.cases = Object.assign([], { n: 0, suivante: 0, vu: 0 }); F.ombres = new Map(); }
function range() {
  const t = performance.now();
  temps += Math.min(250, t - avant); avant = t;
  if (temps < tri) return;
  tri = temps + 1000;
  for (const f of Object.values(FICHES)) for (const [cle, c] of f.ombres ?? []) if (temps - c.vu > OUBLI) { rends(c); f.ombres.delete(cle); }
  for (const { film: F } of films) {
    let finie = true;
    for (const L of [F.cases, ...F.ombres.values()]) {
      if (L.n && temps - L.vu > OUBLI) { L.forEach(rends); L.length = L.n = L.suivante = 0; }
      if (L.n && L.n < F.im.length) finie = false;
    }
    if (F.planche && finie && temps - F.ouverte > GARDE_PLANCHE) { F.planche.close(); F.planche = null; F.demande = false; }
  }
}
const imageCoup = (u, f) => { const n = f.film.suites.attaque[1]; if (n > 7) return Math.max(0, Math.min(n - 1, Math.floor((u + 1) / 1.92 * n))); /* mouvement continu : images à intervalles égaux */ for (const q of f.id === 'ver' || f.id === 'neant' ? COUPE_SOUFFLE : COUPE) if (u < q[0]) return q[1]; return 6; };
export const enFilm = (id) => !!FICHES[id]?.film;
/** Numéro de l'image du film à montrer, ou -1 (portrait, planche pas encore chargée). */
function numero(f, o) {
  const F = f.film;
  if (!F || o.pose === undefined) return -1;
  range();
  const L = cases(F, o);
  L.vu = temps;
  if (!F.planche && L.n < F.im.length) {
    if (!F.demande) { F.demande = true; fetch(FILMS[`./assets/monstres/films/${f.id}.webp`]).then((x) => x.blob()).then((x) => createImageBitmap(x)).then((img) => { F.planche = img; F.ouverte = temps; }, () => { F.demande = false; }); }
    return -1;
  }
  if (L.n < F.im.length) { attente = performance.now(); prepare(f, o); return -1; } // l'image fixe reste tant que tout n'est pas prêt
  const u = o.u ?? null;
  if (u !== null && u < 0.92) return F.suites.attaque[0] + imageCoup(u, f);
  const [debut, n] = o.court ? F.suites.course : F.suites.repos;
  return debut + (Math.floor(Math.max(0, o.t) * (o.court ? VITE.course : VITE.repos)) % n);
}
/** Écran titre : les images de l'équipe se préparent avant le premier combat. */
export const chauffe = (id, forme) => { const f = FICHES[id]; if (f) numero(f, { pose: 0, t: 0, ombre: true, forme }); };
/** Où sont la tête [x, hauteur, penchant] et le dos (décalage) sur l'image montrée ; null pour une image fixe. */
export const reperes = (id, o) => { const f = FICHES[id]; const i = f ? numero(f, o) : -1; return i < 0 ? null : f.film.im[i]; };
function decoupe(F, i) {
  const c = document.createElement('canvas'); c.width = F.w; c.height = F.h;
  c.getContext('2d').drawImage(F.planche, (i % F.col) * F.w, Math.floor(i / F.col) * F.h, F.w, F.h, 0, 0, F.w, F.h);
  return c;
}
function cases(F, o) {
  if (!o.ombre) return F.cases;
  const c = FORMES_OMBRE[o.forme ?? 0].rampe[2];
  let L = F.ombres.get(c);
  if (!L) { L = Object.assign([], { n: 0, suivante: 0, vu: temps }); F.ombres.set(c, L); }
  return L;
}
let dernier = 0;
let attente = -1e9; // dernière fois qu'un monstre pas encore prêt a demandé son tour : il passe avant ceux qui bougent déjà
/** Prépare une seule image à la fois, tous monstres confondus : pas d'à-coup quand une troupe entre en scène. */
function prepare(f, o) {
  if (performance.now() - dernier < 10) return;
  const L = cases(f.film, o);
  vignette(f, L.suivante, o);
  L.suivante = (L.suivante + 1) % f.film.im.length;
  dernier = performance.now();
}
function vignette(f, i, o) {
  const F = f.film;
  const L = cases(F, o);
  if (!L[i]) { L.n++; F.ouverte = temps; L[i] = o.ombre ? enOmbre(F.planche, FORMES_OMBRE[o.forme ?? 0].rampe, f.clair, (i % F.col) * F.w, Math.floor(i / F.col) * F.h, F.w, F.h) : decoupe(F, i); }
  return accorde(L[i], !!o.ombre, o.ombre ? 0.6 : 1);
}
/** Un clignement (o.clin de 0 à 1) : la paupière descend sur l'œil, un trait la souligne. */
function paupiere(c, yeux, o) {
  const [r0, g0, b0] = o.ombre ? FORMES_OMBRE[o.forme ?? 0].rampe[1] : [26, 20, 40];
  for (const [x, y, r] of yeux) {
    const h = r * 1.7;
    c.save();
    c.beginPath(); c.ellipse(x, y, r * 2.1, h, 0, 0, 7); c.clip();
    c.fillStyle = `rgb(${r0},${g0},${b0})`;
    c.fillRect(x - r * 2.2, y - h, r * 4.4, h * 2 * o.clin);
    c.fillStyle = '#05030c';
    c.fillRect(x - r * 2.2, y - h + h * 2 * o.clin - r * 0.45, r * 4.4, r * 0.45);
    c.restore();
  }
}
function dessineFilm(c, f, id, i, o) {
  const F = f.film;
  let img = vignette(f, i, o);
  F.vu = true;
  if (performance.now() - attente > 100) prepare(f, o); // après un changement de monde, la lumière des autres images se refait une à une
  if (o.calme) img = recule(img, TAILLES[id] > 1.05 ? 0.85 : 0.35);
  c.save();
  c.scale(F.k, F.k);
  c.translate(-F.pied[0], -F.pied[1]);
  c.drawImage(img, 0, 0);
  if (o.flash > 0.12) {
    const g = c.globalAlpha;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = g * Math.min(0.75, o.flash);
    c.drawImage(img, 0, 0);
    c.globalAlpha = g;
    c.globalCompositeOperation = 'source-over';
  }
  const dessine = f.net && !o.ombre;
  const v = (0.75 + 0.2 * Math.sin(o.t * 2.4) + (o.pose ?? 0) * 0.5) * (dessine ? 0.45 : 1);
  const oeil = o.ombre && o.forme % 3 ? FORMES_OMBRE[o.forme].oeil : f.oeil;
  if (o.clin > 0) paupiere(c, F.im[i][0], o);
  const vif = o.clin > 0.5 ? 0 : v;
  if (vif) for (const [x, y, r] of F.im[i][0]) { halo(c, x, y, r * 2.4, oeil, vif, r * 1.6); if (!dessine) halo(c, x, y, r * 0.7, '#ffffff', vif); }
  c.restore();
}

export const enImage = (id) => !!FICHES[id];
/** Décalage du milieu de l'image par rapport au point posé au sol (0 pour un dessin). */
export const milieu = (id) => { const f = FICHES[id]; return f ? f.milieu ?? (f.img.width / 2 - f.pied[0]) * f.k : 0; };

export const taille = (id) => TAILLES[id] ?? 0.8;
/** Échelle à donner à l'image pour que le monstre ait sa taille (null pour un dessin). */
export const echelleVraie = (id) => { const f = FICHES[id]; return f ? (TAILLES[id] * HEROS) / f.haut : null; };
export const largeur = (id) => { const f = FICHES[id]; return f ? f.img.width * f.k : 150; };

/** Gueule du monstre quand il attaque, depuis le point posé au sol : [x (négatif = devant), hauteur]. */
const GUEULE = [-20, 90];
export const gueule = (id, u = null) => { const f = FICHES[id]; const q = u !== null && f?.film?.vu && f.film.im[f.film.suites.attaque[0] + imageCoup(u, f)][3]; return q || gueuleFixe(id); }; // u : moment du coup, pour suivre le mouvement
const gueuleFixe = (id) => { const f = FICHES[id]; return f ? f.gueule ??= [(f.yeux[0][0] - f.pied[0]) * f.k - f.haut * 0.05, (f.pied[1] - f.yeux[0][1]) * f.k - f.haut * 0.05] : GUEULE; };

/** Même chose au repos, pour les portraits. */
/** Hauteur du corps, dans le même repère que visage(). */
export const hauteur = (id) => FICHES[id]?.haut ?? 150;
export const visage = (id) => { const f = FICHES[id]; return f ? [(f.yeux[0][0] - f.pied[0]) * f.k - f.haut * 0.05, (f.pied[1] - f.yeux[0][1]) * f.k - f.haut * 0.05] : GUEULE; };

/** Le monstre montre-t-il sa pose d'attaque ? */
export const enAttaque = (id, o) => !!FICHES[id]?.imgA && (o.pose !== undefined ? o.pose > 0 : (o.a ?? 0) > 0.12 && o.a < 0.85);

/** Demi-largeur au sol, pour l'ombre portée. */
export const assise = (id) => { const f = FICHES[id]; return f ? Math.min(96, f.img.width * f.k * 0.3) : 52; };

/** Même repère que dessineMonstre : origine au sol, regard vers la gauche. o : { t, a, ombre } */
export function dessineBoss(c, id, o) {
  const f = FICHES[id];
  const image = numero(f, o);
  if (image >= 0) { dessineFilm(c, f, id, image, o); return; }
  const enScene = o.pose !== undefined; // en combat, combat.js déplace le monstre : ici on ne change que la pose
  const mord = enAttaque(id, o);
  let img = o.ombre ? ombre(f, o.forme ?? 0, mord) : mord ? f.imgA : f.img;
  if (enScene) img = accorde(img, !!o.ombre, o.ombre ? 0.6 : 1); // les ombres du joueur sont retournées à l'écran
  if (o.calme) img = recule(img, TAILLES[id] > 1.05 ? 0.85 : 0.35); // au repos, elle s'efface derrière le héros ; elle s'allume pour frapper
  const { t } = o;
  const w = img.width;
  const h = img.height;
  const a = enScene ? 0 : Math.sin((o.a ?? 0) * Math.PI); // élan 0..1..0
  const [s0, s1] = f.souple;
  c.save();
  c.scale(f.k, f.k);
  c.translate(-a * f.bond, 0);
  c.rotate(-a * 0.05);
  c.scale(1 + a * 0.05, 1 + Math.sin(t * 2.1) * 0.012 - a * 0.04);
  c.translate(-f.pied[0], -f.pied[1]);
  if (o.leger) c.drawImage(img, 0, 0); // sans ondulation : une seule image
  else c.drawImage(img, 0, 0, s0, h, 0, 0, s0, h);
  const pas = o.ombre ? 6 : 3;
  for (let x = o.leger ? w : s0; x < w; x += pas) {
    const e = Math.min(1, (x - s0) / (s1 - s0));
    const l = Math.min(pas + 1, w - x);
    c.drawImage(img, x, 0, l, h, x, Math.sin(t * 2.8 - x * 0.018) * f.onde * e * e, l, h);
  }
  if (o.flash > 0.12) { // touché : l'image s'éclaire
    const g = c.globalAlpha;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = g * Math.min(0.75, o.flash);
    c.drawImage(img, 0, 0);
    c.globalAlpha = g;
    c.globalCompositeOperation = 'source-over';
  }
  const dessine = f.net && !o.ombre;
  const v = (0.75 + 0.2 * Math.sin(t * 2.4) + (a + (o.pose ?? 0)) * 0.5) * (dessine ? 0.45 : 1);
  const oeil = o.ombre && o.forme % 3 ? FORMES_OMBRE[o.forme].oeil : f.oeil ?? '#ff2a2a';
  const yeux = (mord && f.yeuxA) || f.yeux;
  if (o.clin > 0) paupiere(c, yeux, o);
  if (!(o.clin > 0.5)) for (const [x, y, r] of yeux) { halo(c, x, y, r * 2.4, oeil, v, r * 1.6); if (!dessine) halo(c, x, y, r * 0.7, f.oeil ? '#ffffff' : '#ffd0c0', v); }
  c.restore();
}
