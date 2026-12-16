// Noël à l'écran : Viggo et Harry, la luge, le portail, la neige, l'aurore, l'image de l'invitation. Dessin seulement.
import { createRng } from '@kit/index.js';
import { P, accessoires, dessinerPipoute, dessinerLoup } from './personnages.js';
import { image, halo } from './decor.js';
import { dessinerGarcon } from './oracle.js';
import { TENUE_NOEL, habiller } from './maison.js';
import { AMPOULES, sapinDecore } from './noel-decor.js';

const { rond, lisse, peindre, remplir, ombrer, ligne, etoile } = accessoires;
const TAU = Math.PI * 2;

/** Viggo ou Harry sur l'étage : pieds en (55, 108), ~95 de haut. */
export const imageGarcon = (qui, joie, noel = true) => image(110, 114, (c) => {
  c.globalAlpha = 0.28; remplir(c, rond(55, 109, 17, 3.4), P.encre); c.globalAlpha = 1;
  dessinerGarcon(c, 55, 108, 0.37, qui, { joie, noel });
}, 3);
/** La luge des deux frères, tournée à droite, ~150 de large. Patins en (75, 112). */
export const imageLuge = () => image(160, 120, (c) => {
  dessinerGarcon(c, 52, 108, 0.36, 'viggo', { joie: true, noel: true, baguetteA: -1 }); dessinerGarcon(c, 100, 108, 0.36, 'harry', { joie: true, noel: true });
  for (const [k, w] of [[P.encre, 8], [P.miel, 4]]) ligne(c, [[14, 108], [60, 111], [124, 110], [146, 100], [146, 88], [136, 86]], k, w);
  ombrer(c, lisse([[16, 78, 1], [34, 86], [112, 86], [136, 76, 1], [126, 102, 1], [26, 102, 1]]), '#d23c46', () => { remplir(c, lisse([[20, 94], [80, 97], [130, 90], [130, 110], [20, 110]]), '#8f1f2c'); ligne(c, [[22, 84], [70, 91], [130, 82]], P.miel, 3); });
}, 3);

// ---------- Le portail ----------
/** La couronne du portail, 340 x 340, centrée. */
export const imageCouronne = () => image(340, 340, (c) => {
  c.translate(170, 170);
  const r = createRng(24);
  for (const k of [P.encre, 0]) for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, q = 140 + (i % 2) * 8, o = rond(Math.cos(a) * q, Math.sin(a) * q, k ? 19 : 16); remplir(c, o, k || (i % 3 ? '#3f8a5c' : '#22583f')); }
  for (let i = 0; i < 110; i++) { const a = r.range(0, TAU), q = r.range(128, 160); c.save(); c.translate(Math.cos(a) * q, Math.sin(a) * q); c.rotate(r.range(0, 6)); ligne(c, [[0, -6], [0, 6]], r.chance(0.5) ? '#7fc08a' : '#22583f', 2.4); c.restore(); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, x = Math.cos(a) * 145, y = Math.sin(a) * 145; c.save(); c.translate(x, y); halo(c, 26, 'rgba(255,235,170,0.7)'); c.restore(); peindre(c, rond(x, y, 8), AMPOULES[i % 5], P.encre, 2.6); remplir(c, rond(x - 2, y - 2.6, 2.3), '#ffffff'); }
}, 2);
/** r : rayon. retour : vers l'arbre de lune, sinon vers Noël. couronne : image de imageCouronne. */
export function dessinerPortail(c, x, y, r, t, retour, couronne) {
  if (r < 1) return;
  c.save(); c.translate(x, y);
  const g = c.createRadialGradient(0, 0, r * 0.05, 0, 0, r);
  g.addColorStop(0, '#fffaf0'); g.addColorStop(0.45, retour ? '#ffe9a8' : '#dff0fb'); g.addColorStop(1, retour ? '#8f6cb8' : '#5fa0c8');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineCap = 'round';
  for (let k = 0; k < 5; k++) { c.lineWidth = r * 0.03; c.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, a = k * 1.2566 - t * 2.2 + u * 2.6, q = r * (0.14 + u * 0.8); if (i) c.lineTo(Math.cos(a) * q, Math.sin(a) * q); else c.moveTo(Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); }
  c.rotate(t * 0.35);
  const s = r / 140; c.drawImage(couronne.c, -170 * s, -170 * s, 340 * s, 340 * s);
  c.restore();
}

// ---------- Neige et aurore ----------
const FLOCONS = (() => { const r = createRng(25); return Array.from({ length: 70 }, () => [r.range(0, 980), r.range(0, 560), r.range(1.4, 3.6), r.range(0, 6)]); })();
/** Il neige derrière l'arbre. cam : les flocons suivent un peu la montée. */
export function dessinerNeige(c, t, cam) {
  c.fillStyle = '#ffffff'; c.globalAlpha = 0.8; c.beginPath();
  for (const [x0, y0, q, f] of FLOCONS) { const x = (x0 + Math.sin(t * 0.6 + f) * 22 + 980) % 980 - 10, y = (y0 + t * q * 11 + cam * q * 34) % 560 - 10; c.moveTo(x + q, y); c.arc(x, y, q, 0, 7); }
  c.fill(); c.globalAlpha = 1;
}
/** Voiles d'aurore en haut du ciel. k : 0 à 1. */
export function dessinerAurore(c, t, k) {
  if (k <= 0) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [y, h, f, coul] of [[70, 130, 0, '90,240,170'], [120, 110, 2, '110,150,255']]) {
    const g = c.createLinearGradient(0, y - 30, 0, y + h); g.addColorStop(0, `rgba(${coul},0)`); g.addColorStop(0.35, `rgba(${coul},${0.3 * k})`); g.addColorStop(1, `rgba(${coul},0)`);
    c.fillStyle = g; c.beginPath();
    for (let x = 0; x <= 960; x += 60) { const b = y + Math.sin(x * 0.008 + t * 0.25 + f) * 34; if (x) c.lineTo(x, b); else c.moveTo(x, b); }
    for (let x = 960; x >= 0; x -= 60) c.lineTo(x, y + h + Math.sin(x * 0.008 + t * 0.25 + f) * 34);
    c.fill();
  }
  c.restore();
}

// ---------- L'invitation ----------
export const imageInvitation = () => image(460, 210, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 210); g.addColorStop(0, '#141a4a'); g.addColorStop(1, '#58689c');
  const cadre = new Path2D(); cadre.roundRect(2, 2, 456, 206, 18); c.save(); c.clip(cadre); c.fillStyle = g; c.fillRect(0, 0, 460, 210);
  const r = createRng(5); for (let i = 0; i < 60; i++) remplir(c, rond(r.range(0, 460), r.range(0, 200), r.range(1, 2.6)), '#ffffff');
  remplir(c, rond(230, 226, 320, 54), '#eef5fa');
  for (const [x, s] of [[36, 0.8], [424, 0.86]]) { c.save(); c.translate(x, 194); c.scale(s, s); sapinDecore(c); c.restore(); }
  dessinerPortail(c, 230, 98, 78, 1, false, imageCouronne());
  habiller(TENUE_NOEL, () => { dessinerPipoute(c, 174, 200, 0.42, 1, 'salut', { regard: 1 }); dessinerLoup(c, 286, 200, 0.56, 1, 'joie', { regard: -1 }); });
  dessinerGarcon(c, 106, 200, 0.4, 'viggo', { joie: true, noel: true, baguetteA: -1 }); dessinerGarcon(c, 352, 200, 0.4, 'harry', { joie: true, noel: true });
  c.restore(); c.lineWidth = 4; c.strokeStyle = P.encre; c.stroke(cadre);
}, 2);
export const iconeNoel = (c) => { c.save(); c.translate(0, 13); c.scale(0.19, 0.19); sapinDecore(c); c.restore(); };
export const iconeRetour = (c) => { peindre(c, lisse([[-3, 13, 1], [-2, 2], [2, 2], [4, 13, 1]]), P.bois, P.encre, 2.4); for (const k of [null, '#6fa86a']) for (const [x, y, r] of [[-7, -1, 7], [6, 0, 7], [0, -8, 8]]) peindre(c, rond(x, y, r), k, k ? null : P.encre, 4.6); peindre(c, rond(10, -11, 4.4), P.creme, P.encre, 2); };
