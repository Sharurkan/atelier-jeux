// Le secret du balai : ce sont des petits prouts qui le font voler. Et Pipou a du nez.
import { P, HEROS, accessoires } from './personnages.js';
import { image } from './decor.js';

const { rond, peindre, remplir, ligne } = accessoires;
export const REPLIQUE = 'Oh, mais ça pue ici !';
export const DUREE_PET = 1.1;
let nuages = null;
const peindreNuages = () => ['#b9dc8e', '#d8e58c', '#9fd6a4'].map((k) => image(60, 52, (c) => {
  const bosses = [[20, 30, 13], [38, 29, 14], [29, 19, 13], [29, 34, 13]];
  for (const [x, y, r] of bosses) peindre(c, rond(x, y, r), null, P.encre, 5);
  for (const [x, y, r] of bosses) remplir(c, rond(x, y, r), k);
  remplir(c, rond(24, 17, 5, 3, -0.4), 'rgba(255,255,255,0.6)');
  for (const q of [-1, 1]) { remplir(c, rond(29 + q * 7, 27, 2, 2.8), P.encre); remplir(c, rond(29 + q * 12, 32, 3, 1.8), P.rose); }
  ligne(c, [[26, 32], [29, 34.5], [32, 32]], P.encre, 2);
}, 2));
/** Un petit prout. t : son âge en secondes, k : sa couleur. */
export function dessinerPet(c, x, y, t, k) {
  const u = t / DUREE_PET, s = 0.4 + Math.min(1, u * 3) * 0.55 + u * 0.2, im = (nuages ??= peindreNuages())[k % 3];
  c.globalAlpha = Math.min(1, (1 - u) * 1.8);
  c.drawImage(im.c, x - 30 * s, y - 26 * s - u * 10, 60 * s, 52 * s);
  c.globalAlpha = 1;
}
/** La bulle de Pipou, sa pointe en (x, y). */
export const dessinerPlainte = (c, x, y, t) => dessinerBulle(c, x, y, t, REPLIQUE);
/** Une petite phrase, sa pointe en (x, y). marge : distance aux bords de l'écran. */
export function dessinerBulle(c, x, y, t, texte, marge = 150) {
  if (HEROS.dire) texte = HEROS.dire(texte);
  c.font = '800 18px ui-rounded, "Trebuchet MS", sans-serif';
  const l = c.measureText(texte).width + 44, g = Math.max(marge, Math.min(960 - marge - l, x - l / 2)), h = y - 58 + Math.sin(t * 3) * 2;
  c.beginPath(); c.roundRect(g, h, l, 42, 16); c.moveTo(x - 9, h + 41); c.lineTo(x, h + 56); c.lineTo(x + 9, h + 41);
  c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = P.encre; c.stroke(); c.fillStyle = P.creme; c.fill();
  c.font = '800 18px ui-rounded, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = P.encre; c.fillText(texte, g + l / 2, h + 22);
}
