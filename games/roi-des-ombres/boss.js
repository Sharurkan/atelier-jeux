// Boss en illustrations, animés par le code. L'ombre d'un boss est la même image, recolorée une fois au chargement.
// Un boss absent d'ici garde son dessin de monstres.js.
import { halo } from './trait.js';
import { FORMES_OMBRE } from './formes.js';
import urlCroc from './assets/croc.webp';

// k : échelle ; pied : point posé au sol sous l'origine ; yeux ; souple : [début, fin] de la partie qui ondule ;
// bond : pixels parcourus vers le héros quand il attaque.
const FICHES = {
  croc: { url: urlCroc, k: 0.33, pied: [232, 386], yeux: [[88, 135, 16]], souple: [545, 720], onde: 16, bond: 60 },
};

const SEUILS = [0, 0.35, 0.7, 1];
function enOmbre(img, rampe) {
  const s = document.createElement('canvas');
  s.width = img.width; s.height = img.height;
  const g = s.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, s.width, s.height);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const l = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255;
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
  f.img = new Image();
  f.img.src = f.url;
  await f.img.decode();
  const faites = new Map(); // les trois formes corrompues partagent la même image
  f.ombres = FORMES_OMBRE.map(({ rampe }) => { if (!faites.has(rampe)) faites.set(rampe, enOmbre(f.img, rampe)); return faites.get(rampe); });
}));

export const enImage = (id) => !!FICHES[id];
/** Décalage du milieu de l'image par rapport au point posé au sol (0 pour un dessin). */
export const milieu = (id) => { const f = FICHES[id]; return f ? (f.img.width / 2 - f.pied[0]) * f.k : 0; };

/** Même repère que dessineMonstre : origine au sol, regard vers la gauche. o : { t, a, ombre } */
export function dessineBoss(c, id, o) {
  const f = FICHES[id];
  const img = o.ombre ? f.ombres[o.forme ?? 0] : f.img;
  const { t } = o;
  const w = img.width;
  const h = img.height;
  const a = Math.sin((o.a ?? 0) * Math.PI); // élan 0..1..0
  const [s0, s1] = f.souple;
  c.save();
  c.scale(f.k, f.k);
  c.translate(-a * f.bond, 0);
  c.rotate(-a * 0.05);
  c.scale(1 + a * 0.05, 1 + Math.sin(t * 2.1) * 0.012 - a * 0.04);
  c.translate(-f.pied[0], -f.pied[1]);
  c.drawImage(img, 0, 0, s0, h, 0, 0, s0, h);
  const pas = o.ombre ? 6 : 3;
  for (let x = s0; x < w; x += pas) {
    const e = Math.min(1, (x - s0) / (s1 - s0));
    const l = Math.min(pas + 1, w - x);
    c.drawImage(img, x, 0, l, h, x, Math.sin(t * 2.8 - x * 0.018) * f.onde * e * e, l, h);
  }
  const v = 0.75 + 0.2 * Math.sin(t * 2.4) + a * 0.5;
  const oeil = o.ombre && o.forme ? FORMES_OMBRE[o.forme].oeil : '#ff2a2a';
  for (const [x, y, r] of f.yeux) { halo(c, x, y, r * 2.4, oeil, v, r * 1.6); halo(c, x, y, r * 0.7, '#ffd0c0', v); }
  c.restore();
}
