// Les mots doux de Bryan pour Pipoute. Cachés dans une étoile dorée, ou dans une enveloppe rapportée par le loup.
// Pour en ajouter : toujours à la fin de la liste (la sauvegarde retient leur numéro).
import { P, accessoires, dessinerPipoute, dessinerLoup } from './personnages.js';
import { image, halo } from './decor.js';

const { rond, lisse, peindre, remplir, ombrer, ligne, etoile } = accessoires;
export const MOTS = [
  'Je t\'aime ma Pipoute d\'amour',
  'Tu es la plus Pipoute des Pipoutes',
  'Continue comme ça ma puante',
  'Je veux un gros câlin',
  'Tes petits Knacki me manquent',
  'Pipou, il veut des bisous',
  'Je t\'aime mon petit cœur d\'amour',
  'Moooooh, t\'es toute mimi',
];
/** Le mot qui s'affiche une seule fois après une mise à jour. Pour une prochaine : changer les textes (un paragraphe chacun) et augmenter id. */
export const MISE_A_JOUR = { id: 46, textes: [
  'La 4.4 pour ma Pipoute d\'amour est en ligne. Deux grandes aventures t\'attendent : une enquête à la Sherlock et une chasse au trésor de pirates !',
  'Et voilà aussi la 4.5, avec onze nouveaux jeux : Pipou coincé dans la salle de bain, le train de nuit, un cache-cache avec les loulous, un salon de coiffure, la photo de famille ratée, le petit-déjeuner au lit, un bonhomme de neige, une cabane en coussins, un défilé de mode, une boule à neige et un chocolat chaud !',
] };
const COEUR = [[0, 10, 1], [-11, -1], [-10, -10], [-3, -10], [0, -4, 1], [3, -10], [10, -10], [11, -1]];
const coeur = (c, x, y, s, k = P.rose) => { c.save(); c.translate(x, y); c.scale(s, s); peindre(c, lisse(COEUR), k, P.encre, 3); c.restore(); };

/** L'étoile dorée, 120 x 120, centrée. Un cœur dedans : elle ne ressemble à aucune récolte. */
export const imageDoree = () => image(120, 120, (c) => {
  c.translate(60, 60); halo(c, 58, 'rgba(255,226,130,0.85)');
  etoile(c, 0, 0, 33, '#ffcf4a', 0.06, 4);
  etoile(c, -2, -3, 19, '#ffe795', 0.06, 0);
  coeur(c, 0, 3, 0.85);
}, 3);
/** L'image du mot de mise à jour : tous les deux sous une pluie de cœurs. */
export const imageMiseAJour = () => image(460, 210, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 210); g.addColorStop(0, '#2a2458'); g.addColorStop(1, '#b56a94');
  const cadre = new Path2D(); cadre.roundRect(2, 2, 456, 206, 18); c.save(); c.clip(cadre); c.fillStyle = g; c.fillRect(0, 0, 460, 210);
  for (const [x, y, r] of [[40, 30, 2], [104, 62, 1.4], [150, 22, 2], [322, 26, 1.6], [372, 66, 2], [428, 34, 1.5], [78, 108, 1.6], [400, 118, 1.8]]) remplir(c, rond(x, y, r), P.creme);
  c.save(); c.translate(230, 84); halo(c, 130, 'rgba(255,214,190,0.75)'); c.restore();
  remplir(c, rond(230, 232, 330, 52), '#6b4a78');
  for (const [x, y, s] of [[56, 70, 1.1], [112, 130, 0.8], [128, 44, 0.7], [336, 50, 0.8], [350, 132, 0.9], [408, 82, 1.2], [44, 158, 0.7], [420, 160, 0.7]]) coeur(c, x, y, s, s > 1 ? '#f28a9b' : '#ffc4cf');
  coeur(c, 238, 48, 2.6, '#f2637c');
  dessinerPipoute(c, 190, 202, 0.5, 1, 'salut', { regard: 1 }); dessinerLoup(c, 284, 202, 0.72, 1, 'joie', { regard: -1 });
  c.restore(); c.lineWidth = 4; c.strokeStyle = P.encre; c.stroke(cadre);
}, 2);
/** Une enveloppe, 200 x 150. ouverte : la lettre dépasse. */
export const imageEnveloppe = (ouverte = false) => image(200, 170, (c) => {
  const bord = lisse([[16, 62, 1], [184, 62, 1], [184, 160, 1], [16, 160, 1]]);
  if (ouverte) { peindre(c, lisse([[16, 64, 1], [100, 8, 1], [184, 64, 1]]), '#d9b98a', P.encre, 5); peindre(c, lisse([[34, 26, 1], [166, 26, 1], [166, 120, 1], [34, 120, 1]]), '#fffaf0', P.encre, 4); for (const y of [44, 58, 72]) ligne(c, [[50, y], [150, y]], '#d8c6ae', 4); }
  ombrer(c, bord, '#f6dcb0', () => remplir(c, lisse([[16, 130], [100, 146], [184, 130], [184, 170], [16, 170]]), '#e6c48f'));
  ligne(c, [[18, 158], [78, 106]], P.encre, 4); ligne(c, [[182, 158], [122, 106]], P.encre, 4);
  if (ouverte) ligne(c, [[18, 64], [100, 124], [182, 64]], P.encre, 4);
  else peindre(c, lisse([[16, 62, 1], [184, 62, 1], [100, 126, 1]]), '#eccb98', P.encre, 5);
  peindre(c, rond(100, 120, 19), '#b8303c', P.encre, 4); coeur(c, 100, 121, 0.8, '#ffd9dc');
}, 3);
/** Le coffre à souvenirs, 190 x 150. */
export const imageCoffre = (plein) => image(190, 150, (c) => {
  if (plein) { c.save(); c.translate(95, 62); halo(c, 66, 'rgba(255,226,130,0.8)'); c.restore(); }
  ombrer(c, lisse([[24, 64, 1], [30, 22], [95, 10], [160, 22], [166, 64, 1]]), '#a86c42', () => remplir(c, lisse([[24, 50], [166, 50], [166, 70], [24, 70]]), '#7c4a30'));
  for (const x of [52, 138]) ligne(c, [[x, 18], [x - 2, 64]], P.miel, 8);
  if (plein) { peindre(c, lisse([[46, 46, 1], [92, 40, 1], [96, 84, 1], [50, 88, 1]]), '#fffaf0', P.encre, 3.4); peindre(c, lisse([[104, 42, 1], [146, 50, 1], [140, 88, 1], [98, 84, 1]]), '#f6dcb0', P.encre, 3.4); coeur(c, 72, 60, 0.7); coeur(c, 122, 64, 0.7); }
  ombrer(c, lisse([[20, 74, 1], [170, 74, 1], [162, 138, 1], [28, 138, 1]]), '#a86c42', () => remplir(c, lisse([[20, 118], [170, 118], [170, 146], [20, 146]]), '#7c4a30'));
  for (const x of [50, 140]) ligne(c, [[x, 76], [x, 136]], P.miel, 8);
  peindre(c, rond(95, 92, 15), P.miel, P.encre, 4); coeur(c, 95, 93, 0.6);
}, 3);
