// Monstres en images, animés par le code. L'ombre est la même image, recolorée la première fois qu'on la voit.
// Un monstre absent d'ici garde son dessin de monstres.js.
import { halo } from './trait.js';
import { accorde } from './lumiere.js';
import { FORMES_OMBRE } from './formes.js';
import urlNeant from './assets/neant.webp';
import urlNeantAttaque from './assets/neant-attaque.webp';
import { FICHES_MONSTRES } from './fiches.js';
import { TAILLES, HEROS } from './tailles.js';

export { HEROS };

const URLS = import.meta.glob('./assets/monstres/*.webp', { eager: true, query: '?url', import: 'default' });

// k : échelle ; pied : point posé au sol sous l'origine ; yeux ; souple : [début, fin] de la partie qui ondule ;
// bond : pixels parcourus vers le héros quand il attaque ; attaque : seconde pose (même cadre) ; clair : éclaircit l'image avant d'en faire une ombre ; net : œil déjà dessiné, on ne fait que l'entourer d'une lueur.
const FICHES = {
  neant: { url: urlNeant, attaque: urlNeantAttaque, k: 0.3, pied: [370, 864], yeux: [[171, 304, 8]], yeuxA: [[88, 376, 8]], oeil: '#ff4df0', souple: [600, 900], onde: 9, bond: 70, clair: 1.5, gueule: [-84, 134], net: 1 },
};

for (const [id, f] of Object.entries(FICHES_MONSTRES)) FICHES[id] = { ...f, clair: 1.3, url: URLS[`./assets/monstres/${id}.webp`], attaque: URLS[`./assets/monstres/${id}-attaque.webp`] };

const SEUILS = [0, 0.35, 0.7, 1];
function enOmbre(img, rampe, clair = 1) {
  const s = document.createElement('canvas');
  s.width = img.width; s.height = img.height;
  const g = s.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, s.width, s.height);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const l = Math.min(1, (clair * (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2])) / 255);
    let n = 1;
    while (n < 3 && l > SEUILS[n]) n++;
    const A = rampe[n - 1];
    const B = rampe[n];
    const q = (l - SEUILS[n - 1]) / (SEUILS[n] - SEUILS[n - 1]);
    for (let j = 0; j < 3; j++) p[i + j] = A[j] + (B[j] - A[j]) * q;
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
  const cle = (mord ? 'a' : 'r') + rampe[2]; // les trois formes corrompues partagent la même image
  let img = f.ombres.get(cle);
  if (!img) f.ombres.set(cle, img = enOmbre(mord ? f.imgA : f.img, rampe, f.clair));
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

export const enImage = (id) => !!FICHES[id];
/** Décalage du milieu de l'image par rapport au point posé au sol (0 pour un dessin). */
export const milieu = (id) => { const f = FICHES[id]; return f ? f.milieu ?? (f.img.width / 2 - f.pied[0]) * f.k : 0; };

export const taille = (id) => TAILLES[id] ?? 0.8;
/** Échelle à donner à l'image pour que le monstre ait sa taille (null pour un dessin). */
export const echelleVraie = (id) => { const f = FICHES[id]; return f ? (TAILLES[id] * HEROS) / f.haut : null; };
export const largeur = (id) => { const f = FICHES[id]; return f ? f.img.width * f.k : 150; };

/** Gueule du monstre quand il attaque, depuis le point posé au sol : [x (négatif = devant), hauteur]. */
const GUEULE = [-20, 90];
export const gueule = (id) => { const f = FICHES[id]; return f ? f.gueule ??= [(f.yeux[0][0] - f.pied[0]) * f.k - f.haut * 0.05, (f.pied[1] - f.yeux[0][1]) * f.k - f.haut * 0.05] : GUEULE; };

/** Même chose au repos, pour les portraits. */
export const visage = (id) => { const f = FICHES[id]; return f ? [(f.yeux[0][0] - f.pied[0]) * f.k - f.haut * 0.05, (f.pied[1] - f.yeux[0][1]) * f.k - f.haut * 0.05] : GUEULE; };

/** Le monstre montre-t-il sa pose d'attaque ? */
export const enAttaque = (id, o) => !!FICHES[id]?.imgA && (o.pose !== undefined ? o.pose > 0 : (o.a ?? 0) > 0.12 && o.a < 0.85);

/** Demi-largeur au sol, pour l'ombre portée. */
export const assise = (id) => { const f = FICHES[id]; return f ? Math.min(96, f.img.width * f.k * 0.3) : 52; };

/** Même repère que dessineMonstre : origine au sol, regard vers la gauche. o : { t, a, ombre } */
export function dessineBoss(c, id, o) {
  const f = FICHES[id];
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
  const oeil = o.ombre && o.forme ? FORMES_OMBRE[o.forme].oeil : f.oeil ?? '#ff2a2a';
  for (const [x, y, r] of (mord && f.yeuxA) || f.yeux) { halo(c, x, y, r * 2.4, oeil, v, r * 1.6); if (!dessine) halo(c, x, y, r * 0.7, f.oeil ? '#ffffff' : '#ffd0c0', v); }
  c.restore();
}
