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
const FEUX = [['#000000', 0, 1], ['#4fae72', 0.15, 1], ['#3fb0ff', 0.45, 1], ['#8fc4ff', 0.6, 1], ['#a44dff', 0.75, 1], ['#ff3f5f', 0.9, 1], ['#9a4dff', 1, 1], ['#ff3226', 1, 1]];
// Réglages propres à une illustration. souple : à gauche de cette colonne, cape et cheveux flottent. main : prise de l'épée. poing : contour de la main, redessinée par-dessus l'épée. avant : avant-bras devant les jambes, assis. lueurs : halos de l'arme (x, y, rayon). yeux : halos du regard. second : l'autre bras, qui frappe aussi.
const ROI = { souple: 262, main: [486, 538], poing: [[520, 478], [463, 478], [475, 496], [488, 510], [493, 540], [520, 556]], avant: [[452, 330], [466, 420], [456, 490], [446, 520], [446, 588], [570, 588], [570, 330]], lueurs: [[433, 587, 75], [110, 925, 120]], yeux: [[369, 133, 26], [339, 143, 20]], second: null };
const COUPE = { 0: { souple: 0, main: [302, 622], poing: [[274, 597], [292, 614], [296, 623], [303, 633], [306, 643], [324, 640], [329, 617], [326, 605], [312, 615], [305, 613], [306, 597]], avant: [[270, 480], [326, 480], [328, 648], [270, 648]], lueurs: [], yeux: [] }, 1: { souple: 0, main: [290, 616], poing: [[265, 590], [281, 608], [284, 617], [289, 627], [290, 637], [309, 634], [320, 611], [318, 599], [303, 609], [295, 607], [298, 590]], avant: [[250, 470], [318, 470], [320, 645], [250, 645]], lueurs: [[262, 645, 60], [195, 750, 70]], yeux: [] }, 2: { souple: 0, main: [290, 591], poing: [[262, 560], [280, 581], [284, 592], [290, 604], [292, 616], [312, 612], [320, 585], [317, 570], [302, 582], [294, 580], [296, 560]], avant: [[262, 440], [318, 440], [315, 620], [262, 620]], lueurs: [[258, 612, 60], [120, 840, 95]], yeux: [[381, 143, 18]] }, 3: { souple: 0, main: [287, 583], poing: [[259, 551], [277, 573], [281, 584], [287, 596], [289, 608], [310, 604], [318, 577], [315, 562], [300, 574], [291, 572], [293, 551]], avant: [[250, 440], [318, 440], [318, 612], [250, 612]], lueurs: [[255, 605, 65], [115, 840, 105]], yeux: [[379, 126, 20]] }, 4: { souple: 0, main: [286, 579], poing: [[257, 547], [276, 569], [280, 580], [286, 592], [288, 605], [309, 601], [317, 573], [314, 557], [298, 570], [290, 568], [292, 547]], avant: [[250, 430], [316, 430], [318, 610], [250, 610]], lueurs: [[255, 605, 60], [170, 730, 85]], yeux: [[368, 119, 22]], second: { coude: [517, 415], main: [510, 561], poing: [[490, 519], [475, 538], [477, 554], [490, 566], [497, 582], [510, 590], [525, 576], [537, 563], [541, 543], [533, 523]] } }, 5: { souple: 250, main: [285, 575], poing: [[256, 543], [274, 565], [279, 576], [285, 588], [287, 601], [308, 597], [316, 569], [313, 553], [297, 566], [289, 564], [291, 543]], avant: [[250, 430], [316, 430], [318, 610], [250, 610]], lueurs: [[262, 601, 50], [120, 820, 105]], yeux: [[383, 108, 22]], second: null }, 6: { yeux: [[370, 141, 21]], second: null } };
const ROIS = FEUX.map(([feu, f, lame], i) => ({
  feu, f, lame, ...ROI, ...COUPE[i],
  corps: charge(i < 7 ? urls[`./assets/tenues/${i}-corps.webp`] : urlCorps),
  epee: charge(i < 7 ? urls[`./assets/tenues/${i}-epee.webp`] : urlEpee),
  ...(COUPE[i]?.second && { bras: charge(urls[`./assets/tenues/${i}-bras.webp`]), dague: charge(urls[`./assets/tenues/${i}-dague.webp`]) }),
}));
export const roiPret = Promise.all(ROIS.flatMap((r) => [r.corps, r.epee, r.bras, r.dague].filter(Boolean).map((im) => im.decode())));

// Cheveux d'argent : le rival porte les tenues du héros, il ne doit pas avoir l'air de son jumeau. Fait une fois par tenue.
const argents = new Map();
function argente(img) {
  let c = argents.get(img);
  if (c) return c;
  c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const L = c.width, H = 180, d = g.getImageData(0, 0, L, H), p = d.data, somb = new Uint8Array(L * H);
  for (let i = 0; i < L * H; i++) { const k = i * 4; somb[i] = p[k + 3] > 200 && p[k] - p[k + 2] < 9 && 0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2] < 105 ? 1 : 0; }
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < L - 3; x++) {
    const i = y * L + x, k = i * 4;
    if (!somb[i] || x > 462 || (y > 112 && x > 438) || (y > 154 && x < 400)) continue; // la peau, l'habit (col, pointes d'épaule) et l'ombre du menton restent
    let n = 0; // part de cheveux autour : les traits fins et le contour restent à l'encre
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) n += somb[i + b * L + a];
    const q = doux(Math.min(1, Math.max(0, (n / 49 - 0.55) / 0.33)));
    const l = 0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2], v = 74 + l * 2.7;
    p[k] += (Math.min(246, v) - p[k]) * q; p[k + 1] += (Math.min(248, v * 1.03) - p[k + 1]) * q; p[k + 2] += (Math.min(255, v * 1.2) - p[k + 2]) * q;
  }
  g.putImageData(d, 0, 0);
  argents.set(img, c);
  return c;
}

const K = 0.24; // pixels de l'image → unités du jeu
const PX = 420; // milieu des pieds dans l'image
const PY = 992;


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

// Second bras : il part un peu après l'épée. Angles de l'avant-bras puis de la dague dans la main : armé, frappe.
const COUPS2 = [[-0.5, 0.95, -0.3, 1.15], [-0.35, 0.7, 0.2, 0.75], [-0.6, 1.1, -0.4, 0.95]];
const RETARD = 0.16;
function mouvement(a, b, k) {
  const q = (k - RETARD) / (1 - RETARD);
  if (q <= 0) return 0;
  if (q < 0.26) return a * doux(q / 0.26);
  if (q < 0.48) return a + (b - a) * doux((q - 0.26) / 0.22);
  return b * (1 - doux((q - 0.48) / 0.52));
}

/** o : { tenue (0..7), t, k (coup 0..1 ou <0), combo, course (0..1), aura (couleur), lueur, fin (grand affichage), argent (cheveux du rival), assis (sur son trône, épée plantée devant lui), jambes (image des jambes pliées) } */
export function dessineRoi(c, o) {
  const { t, k, course = 0, aura = null } = o;
  const { feu, f, lame, souple: SOUPLE, main: MAIN, poing, avant, lueurs, yeux, second, ...im } = ROIS[o.tenue ?? 7];
  const corps = o.scene ? accorde(im.corps, true) : o.argent ? argente(im.corps) : im.corps; // en combat, il prend la lumière du lieu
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
    if (o.jambes) c.drawImage(o.jambes, 408 - 291, 869 + 50 - 623, 582, 623); // outils/heros/assis.mjs, au point près
  } else {
  for (let x = 0; x < SOUPLE; x += pas) {
    const e = 1 - x / SOUPLE;
    const dy = Math.sin(t * 2.7 + x * 0.021) * 26 * e * e * vent - course * 40 * e * e;
    const l = Math.min(pas + 1, SOUPLE - x);
    c.drawImage(corps, x, 0, l, 700, x, dy, l, 700);
  }
  if (SOUPLE) c.drawImage(corps, 0, 700, SOUPLE, corps.height - 700, 0, 700, SOUPLE, corps.height - 700);
  c.drawImage(corps, SOUPLE, 0, corps.width - SOUPLE, corps.height, SOUPLE, 0, corps.width - SOUPLE, corps.height);
  }

  // épée, puis la main par-dessus
  c.save();
  c.translate(MAIN[0], MAIN[1]);
  c.rotate(o.assis ? -0.62 : -angle(o.combo ?? 0, k) + Math.sin(t * 2.4) * 0.008);
  c.scale(o.assis ? lame * 0.8 : lame, o.assis ? lame * 0.8 : lame);
  c.translate(-MAIN[0], -MAIN[1]);
  c.drawImage(epee, 0, 0);
  if (f) lueurs.forEach(([x, y, l], i) => halo(c, x, y, l, feu, i ? f * (0.35 + 0.2 * Math.sin(t * 2.3 + 1) + frappe * 0.4) : f * (0.55 + 0.25 * Math.sin(t * 3.1))));
  c.restore();
  if (o.assis) { // tout l'avant-bras passe devant les jambes
    c.save(); c.beginPath(); for (const [px, py] of avant) c.lineTo(px, py); c.clip();
    c.drawImage(corps, 0, 0);
    c.restore();
  } else { // la main seule, à son contour
    c.save(); c.beginPath(); for (const [px, py] of poing) c.lineTo(px, py); c.clip();
    c.drawImage(corps, 0, 0);
    c.restore();
  }

  if (second) { // avant-bras autour du coude, dague autour de la main, puis le poing par-dessus ; assis, la dague est rangée
    const bras = o.scene ? accorde(im.bras, true) : im.bras;
    const [a, b, d, e] = COUPS2[(o.combo ?? 0) % COUPS2.length];
    const { coude, main, poing: poing2 } = second;
    c.save();
    c.translate(coude[0], coude[1]); c.rotate(o.assis ? 0.06 : mouvement(a, b, k) + Math.sin(t * 2.4 + 0.6) * 0.012); c.translate(-coude[0], -coude[1]);
    c.drawImage(bras, 0, 0);
    if (!o.assis) {
      c.save(); c.translate(main[0], main[1]); c.rotate(mouvement(d, e, k)); c.translate(-main[0], -main[1]);
      c.drawImage(o.scene ? accorde(im.dague, true, 0.5) : im.dague, 0, 0);
      c.restore();
      c.beginPath(); for (const [px, py] of poing2) c.lineTo(px, py); c.clip();
      c.drawImage(bras, 0, 0);
    }
    c.restore();
  }

  // regard
  const y = f * (0.6 + 0.2 * Math.sin(t * 1.9) + frappe * 0.5 + (o.lueur ?? 0));
  if (f > 0.3) yeux.forEach(([x, z, l], i) => halo(c, x, z, l, feu, i ? y * 0.8 : y, l * 0.54));
  c.restore();

  if (f > 0.5) for (const b of braises) {
    const q = (t * b.v + b.d) % 1;
    halo(c, b.x + Math.sin(t * 2 + b.d * 9) * 8, -q * 230, b.r, feu, f * Math.sin(q * Math.PI) * 0.9);
  }
}
