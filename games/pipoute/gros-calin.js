// « J'ai besoin d'un câlin » : toujours là, tout s'arrête. Pipou la serre, les loulous arrivent, une couverture tombe. Rien à faire, rien à réussir.
import { clamp } from '@kit/index.js';
import { P } from './personnages.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, lueur } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';
import { loulou } from './loulous.js';

/** Comment ça commence. [quand, qui, quoi] */
export const ARRIVEES = [
  [[1, 'loup', 'Viens là.'], [4.2, 'harry', 'Câlin de groupe !'], [6.8, 'viggo', 'Pousse-toi, Pipou, tu prends toute la place.'], [10, 'harry', 'Qui a les pieds froids ?'], [12.4, 'loup', 'C\'est moi.']],
  [[1, 'loup', 'Je te tiens.'], [4.2, 'viggo', 'Maman, on est là aussi !'], [6.8, 'harry', 'J\'ai de la barbe dans la bouche.'], [9.6, 'loup', 'C\'est ma plus belle mèche.']],
  [[1, 'loup', 'J\'arrive. Je suis déjà là.'], [4.2, 'harry', 'Moi d\'abord !'], [6.6, 'viggo', 'Il y a de la place pour tout le monde.'], [9.6, 'harry', 'Surtout pour moi.']],
  [[1, 'loup', 'Pose tout. Je m\'occupe de toi.'], [4.2, 'viggo', 'J\'ai apporté la couverture.'], [6.8, 'harry', 'Elle sent le Pipou.'], [9.4, 'loup', 'Merci.'], [11.4, 'viggo', 'C\'était pas un compliment.']],
  [[1, 'loup', 'Là. Contre moi.'], [4.2, 'harry', 'Je fais le plus gros câlin du monde !'], [7.2, 'viggo', 'Tu serres mon oreille.'], [9.6, 'harry', 'Je l\'aime aussi, ton oreille.']],
];
/** Ensuite, des petites phrases, sans se presser. Elles ne demandent rien. */
export const CHUCHOTIS = [
  'Je suis là.', 'Tu n\'as rien à faire.', 'Reste aussi longtemps que tu veux.', 'Tu n\'es pas toute seule.', 'On t\'aime les jours faciles. Et les autres aussi.',
  'Tu as le droit d\'être fatiguée.', 'Tu peux pleurer, rire, ou ne rien dire.', 'Rien ne presse.', 'Je ne bouge pas d\'ici.', 'On est ta maison.',
  'Même en boule, tu es belle.', 'Laisse tomber les épaules. Voilà.', 'Tu comptes plus que toutes les lunes.', 'Demain peut attendre.', 'Aujourd\'hui, tu as fait assez.',
  'Je garde tes soucis un moment. J\'ai une grande barbe.', 'Tu n\'as pas besoin d\'aller bien pour être aimée.', 'Écoute : boum, boum. C\'est pour toi.', 'On te tient. Tu peux lâcher.', 'Un jour à la fois. Et moi à côté.',
];
export const RETOUR_CALIN = { x: 800, y: 14, w: 146, h: 50 };
/** Où est le bouton cœur, selon l'endroit. */
export const COEUR_JEU = { x: 40, y: 42, r: 22 }, COEUR_VEILLEE = { x: 738, y: 39, r: 24 };
const COEUR = lisse([[0, 10, 1], [-11, -1], [-10, -10], [-3, -10], [0, -4, 1], [3, -10], [10, -10], [11, -1]]);
const coeur = (c, x, y, s, k = P.rose, trait = P.encre) => { c.save(); c.translate(x, y); c.scale(s, s); if (trait) peindre(c, COEUR, k, trait, 3); else remplir(c, COEUR, k); c.restore(); };
/** Le bouton : un cœur dans un rond, qui bat doucement. */
export function dessinerBoutonCalin(c, { x, y, r }, t) { remplir(c, rond(x, y + 3, r), P.encre); peindre(c, rond(x, y, r), '#fff3dc', P.encre, 3); coeur(c, x, y + 1, (r / 22) * (1.08 + Math.max(0, Math.sin(t * 2.4)) ** 4 * 0.14), '#f0607e'); }

const arrive = (t, a, d) => { const k = clamp((t - a) / d, 0, 1); return 1 - (1 - k) ** 3; };
/** g : { t, serre, fin, scene, mots }. pipoute et loup : les dessins habillés du moment. */
export function dessinerGrosCalin(c, g, t, pipoute, loup) {
  const a = clamp(g.t / 0.7, 0, 1) * (1 - clamp(g.fin / 0.5, 0, 1)), u = g.t;
  c.save(); c.globalAlpha = a;
  const f = c.createLinearGradient(0, 0, 0, 540); f.addColorStop(0, '#231c48'); f.addColorStop(0.65, '#6a4668'); f.addColorStop(1, '#a8686a'); c.fillStyle = f; c.fillRect(0, 0, 960, 540);
  if (a < 1) { c.restore(); if (a < 0.5) return; c.save(); c.globalAlpha = (a - 0.5) * 2; }
  const A = c.globalAlpha, voile = (k) => { c.globalAlpha = A * k; };
  for (let i = 0; i < 34; i++) { voile(0.35 + 0.35 * Math.sin(t * 0.9 + i * 2.1)); remplir(c, rond((i * 211) % 960, 20 + (i * 97) % 250, 1.4 + (i % 3) * 0.7), P.creme); }
  voile(0.5 + g.serre * 0.3); lueurDouce(c, 490, 330, 360 + g.serre * 40);
  voile(1); remplir(c, rond(490, 520, 470, 62), '#8c4f5e'); remplir(c, rond(490, 522, 400, 46), '#c8788a');
  for (let i = 0; i < 9; i++) { const q = (t * (0.07 + g.serre * 0.05) + i / 9) % 1; voile(Math.sin(q * Math.PI) * 0.8 * arrive(u, 1.5, 2)); coeur(c, 150 + ((i * 263) % 680) + Math.sin(t + i) * 14, 470 - q * 400, 0.9 + (i % 3) * 0.35, i % 2 ? '#ffb3c4' : '#f0607e', null); }
  voile(1);
  const souffle = Math.sin(t * 1.1), s = 1 + g.serre * 0.035;
  c.save(); c.translate(490, 520); c.scale(s, s * (1 + souffle * 0.006)); c.translate(-490, -520);
  const v = arrive(u, 2.9, 1.1), h = arrive(u, 3.4, 1.1), p = arrive(u, 0.3, 0.9);
  // Pipou derrière, Pipoute contre lui
  loup(c, 560 + (1 - p) * 260, 512, 2.05, 31.65, 'assis', { regard: -1, sansOmbre: true, penche: -0.1 * p });
  c.save(); c.translate(425, 516); c.rotate(0.07 * p); pipoute(c, 0, 0, 1.02, t * 0.5, 'dodo', { regard: 1 }); c.restore();
  if (p > 0.6) bras(c, (p - 0.6) / 0.4);
  for (const [qui, x, d, k, r] of [['viggo', 262, -1, v, 0.13], ['harry', 722, 1, h, -0.13]]) if (k > 0) { c.save(); c.translate(x + d * (1 - k) * 320, 522 - Math.abs(Math.sin(k * Math.PI * 3)) * 26 * (1 - k)); c.rotate(r * k); loulou(c, qui, 0, 0, 0.92, true, -d); c.restore(); }
  couverture(c, u, souffle);
  c.restore();
  // Ce qu'ils disent
  const S = ARRIVEES[g.scene], d = S.findLast((l) => u >= l[0] && u < l[0] + 2.4), fin = S.at(-1)[0] + 3.4;
  if (d) dessinerBulle(c, d[1] === 'loup' ? 575 : d[1] === 'viggo' ? 250 : 735, d[1] === 'loup' ? 146 : 296, t, d[2], 24);
  else if (u > fin) { const q = (u - fin) / 8, k = q % 1; voile(Math.min(1, k * 5, (1 - k) * 5)); ecrire(c, CHUCHOTIS[g.mots[Math.floor(q) % g.mots.length]], 480, 92, 27, '#fff3dc'); voile(1); }
  if (u > 2) { voile(arrive(u, 2, 1)); const b = RETOUR_CALIN; carre(c, b.x, b.y, b.w, b.h, 18, 'rgba(43,30,58,0.6)', null); ecrire(c, 'Retour', b.x + b.w / 2, b.y + 26, 18); if (u > 13 && u < 24) ecrire(c, 'Garde le doigt appuyé : il serre plus fort.', 24, 34, 16, 'rgba(255,243,220,0.75)', 'left'); }
  c.restore();
}
const lueurDouce = (c, x, y, r) => { const a = c.globalAlpha; lueur(c, x, y, r, a); c.globalAlpha = a; };
/** Le bras de Pipou autour d'elle. k : 0 ouvert, 1 serré. */
function bras(c, k) {
  c.save(); c.translate(512, 402); c.rotate((1 - k) * 0.9);
  ombrer(c, lisse([[10, -24], [-60, -12], [-118, 6], [-142, 22], [-136, 48], [-104, 52], [-48, 36], [14, 26]]), '#a85a26', () => { remplir(c, lisse([[20, 14], [-60, 30], [-130, 44], [-130, 70], [20, 60]]), '#8a4419'); for (const x of [-20, -52, -84]) ligne(c, [[x, -4], [x - 10, 12]], '#c87a3a', 3); }, 5);
  for (const [x, y] of [[-142, 26], [-138, 38], [-128, 48]]) ligne(c, [[x, y], [x + 12, y - 2]], P.encre, 3);
  c.restore();
}
/** La couverture tombe du ciel, puis les borde. */
function couverture(c, u, souffle) {
  const k = clamp((u - 5.4) / 1.1, 0, 1); if (!k) return;
  const y = -190 + (636) * (k < 1 ? k * k : 1) + (k === 1 ? Math.exp(-(u - 6.5) * 4) * Math.sin((u - 6.5) * 16) * 10 : 0) + souffle * 2, l = 330 + (1 - k) * 40;
  ombrer(c, lisse([[490 - l, y + 26], [490 - l * 0.6, y + 4], [490 - l * 0.2, y + 14], [490 + l * 0.25, y + 2], [490 + l * 0.65, y + 12], [490 + l, y + 24], [490 + l + 26, y + 130, 1], [490 - l - 26, y + 130, 1]]), P.canard, () => {
    ligne(c, [[490 - l, y + 34], [490 - l * 0.6, y + 13], [490 - l * 0.2, y + 23], [490 + l * 0.25, y + 11], [490 + l * 0.65, y + 21], [490 + l, y + 33]], P.creme, 15);
    for (let i = 0; i < 11; i++) etoile(c, 180 + i * 62, y + 62 + (i % 2) * 26, 10, i % 3 ? P.miel : P.rose, i, 0);
  }, 5.5);
}
