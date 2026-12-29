// Le roi : illustration en deux calques (corps, épée) animée par le code.
// Même repère que l'ancien dessin : origine aux pieds, regard vers la droite, yeux à y = -205.
import { halo, flammes } from './trait.js';
import { accorde } from './lumiere.js';
import { fxRng } from '@kit/index.js';
import urlCorps from './assets/roi-corps.webp';
import urlEpee from './assets/roi-epee.webp';
const urls = import.meta.glob('./assets/tenues/*.webp', { eager: true, import: 'default', query: '?url' });

const charge = (u) => { const i = new Image(); i.src = u; return i; };
// Une tenue par rang, du sans-grade (0) au roi (7). feu : couleur des lueurs, f : leur force, lame : taille de l'épée.
const FEUX = [['#000000', 0, 0.62], ['#4fae72', 0.15, 0.72], ['#3fb0ff', 0.45, 0.8], ['#8fc4ff', 0.6, 0.86], ['#a44dff', 0.75, 0.92], ['#ff3f5f', 0.9, 0.96], ['#9a4dff', 1, 1], ['#ff3226', 1, 1]];
const ROIS = FEUX.map(([feu, f, lame], i) => ({
  feu, f, lame,
  corps: charge(i < 7 ? urls[`./assets/tenues/${i}-corps.webp`] : urlCorps),
  epee: charge(i < 7 ? urls[`./assets/tenues/${i}-epee.webp`] : urlEpee),
}));
export const roiPret = Promise.all(ROIS.flatMap((r) => [r.corps.decode(), r.epee.decode()]));

const K = 0.24; // pixels de l'image → unités du jeu
const PX = 420; // milieu des pieds dans l'image
const PY = 992;
const MAIN = [486, 538]; // la main tient l'épée ici
const SOUPLE = 262; // à gauche de cette colonne : cape et cheveux, qui flottent


const braises = Array.from({ length: 12 }, () => ({ x: fxRng.range(-70, 90), v: fxRng.range(0.25, 0.6), d: fxRng.range(0, 1), r: fxRng.range(2, 5) }));

// Angle de l'épée : repos, armé, frappe, retour. Trois frappes différentes à la suite.
const COUPS = [[-2.1, 0.2], [0.45, -1.7], [-2.6, 0.35]];
const doux = (k) => k * k * (3 - 2 * k);
function angle(combo, k) {
  if (k < 0) return 0;
  const [a, b] = COUPS[combo % COUPS.length];
  if (k < 0.28) return a * doux(k / 0.28);
  if (k < 0.5) return a + (b - a) * doux((k - 0.28) / 0.22);
  return b * (1 - doux((k - 0.5) / 0.5));
}

/** o : { tenue (0..7), t, k (coup 0..1 ou <0), combo, course (0..1), aura (couleur), lueur, fin (grand affichage), assis (sur son trône, épée plantée devant lui), jambes (image des jambes pliées) } */
export function dessineRoi(c, o) {
  const { t, k, course = 0, aura = null } = o;
  const { feu, f, lame, ...im } = ROIS[o.tenue ?? 7];
  const corps = o.scene ? accorde(im.corps, true) : im.corps; // en combat, il prend la lumière du lieu
  const epee = o.scene ? accorde(im.epee, true, 0.5) : im.epee;
  const frappe = k >= 0 ? Math.sin(Math.min(1, k * 1.4) * Math.PI) : 0;
  const saut = course * Math.abs(Math.sin(t * 9));
  if (aura) {
    halo(c, 0, -120, 125, aura, 0.4 + 0.06 * Math.sin(t * 2.2), 160);
    c.save(); c.translate(-4, 6); flammes(c, t, 62, 190, aura, 0.3, 9); c.restore();
  }
  c.save();
  c.translate(0, -saut * 7);
  c.rotate(frappe * 0.09 + course * 0.07);
  c.scale(-K, K * (1 + Math.sin(t * 2.4) * 0.006 - frappe * 0.02)); // l'image regarde à gauche
  c.translate(-PX, o.assis ? -869 : -PY);

  // cape et cheveux par colonnes : l'onde grandit vers l'extérieur
  const vent = 1 + course * 1.1 + frappe * 1.2;
  const pas = o.fin ? 2 : 4; // colonnes : plus fines sur les grands écrans du héros
  if (o.assis) {
    // cheveux seulement à gauche : la cape reste derrière le dossier. Puis les jambes pliées.
    for (let x = 60; x < SOUPLE; x += pas) { const e = 1 - x / SOUPLE; c.drawImage(corps, x, 0, Math.min(pas + 1, SOUPLE - x), 330, x, Math.sin(t * 1.6 + x * 0.018) * 10 * e * e, Math.min(pas + 1, SOUPLE - x), 330); }
    c.drawImage(corps, SOUPLE, 0, corps.width - SOUPLE, 530, SOUPLE, 0, corps.width - SOUPLE, 530);
    if (o.jambes) c.drawImage(o.jambes, 408 - 291, 869 + 50 - 623, 582, 623); // sculptées : outils/palais, 88 points par unité
  } else {
  for (let x = 0; x < SOUPLE; x += pas) {
    const e = 1 - x / SOUPLE;
    const dy = Math.sin(t * 2.7 + x * 0.021) * 26 * e * e * vent - course * 40 * e * e;
    const l = Math.min(pas + 1, SOUPLE - x);
    c.drawImage(corps, x, 0, l, 700, x, dy, l, 700);
  }
  c.drawImage(corps, 0, 700, SOUPLE, corps.height - 700, 0, 700, SOUPLE, corps.height - 700);
  c.drawImage(corps, SOUPLE, 0, corps.width - SOUPLE, corps.height, SOUPLE, 0, corps.width - SOUPLE, corps.height);
  }

  // épée, puis la main par-dessus
  c.save();
  c.translate(MAIN[0], MAIN[1]);
  c.rotate(o.assis ? -0.62 : -angle(o.combo ?? 0, k) + Math.sin(t * 2.4) * 0.008);
  c.scale(o.assis ? lame * 0.8 : lame, o.assis ? lame * 0.8 : lame);
  c.translate(-MAIN[0], -MAIN[1]);
  c.drawImage(epee, 0, 0);
  if (f) halo(c, 433, 587, 75, feu, f * (0.55 + 0.25 * Math.sin(t * 3.1)));
  if (f) halo(c, 110, 925, 120, feu, f * (0.35 + 0.2 * Math.sin(t * 2.3 + 1) + frappe * 0.4));
  c.restore();
  if (o.assis) { // tout l'avant-bras passe devant les jambes
    c.save(); c.beginPath(); c.moveTo(452, 330); c.lineTo(466, 420); c.lineTo(456, 490); c.lineTo(446, 520); c.lineTo(446, 588); c.lineTo(570, 588); c.lineTo(570, 330); c.clip();
    c.drawImage(corps, 440, 330, 130, 260, 440, 330, 130, 260);
    c.restore();
  } else { // la main seule, à son contour
    c.save(); c.beginPath(); c.moveTo(520, 478); c.lineTo(463, 478); c.lineTo(475, 496); c.lineTo(488, 510); c.lineTo(493, 540); c.lineTo(520, 556); c.clip();
    c.drawImage(corps, 446, 478, 74, 108, 446, 478, 74, 108);
    c.restore();
  }

  // regard
  const y = f * (0.6 + 0.2 * Math.sin(t * 1.9) + frappe * 0.5 + (o.lueur ?? 0));
  if (f > 0.3) { halo(c, 369, 133, 26, feu, y, 14); halo(c, 339, 143, 20, feu, y * 0.8, 11); }
  c.restore();

  if (f > 0.5) for (const b of braises) {
    const q = (t * b.v + b.d) % 1;
    halo(c, b.x + Math.sin(t * 2 + b.d * 9) * 8, -q * 230, b.r, feu, f * Math.sin(q * Math.PI) * 0.9);
  }
}
