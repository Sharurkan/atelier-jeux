// Ce que Pipou lui dit à la fin de chaque petit jeu : des encouragements et de l'amour, jamais deux fois la même à la suite.
import { P, accessoires, dessinerLoup } from './personnages.js';
import { ecrire } from './jeux-outils.js';
import { loulou } from './loulous.js';

const { rond, lisse, peindre } = accessoires;
/** 44 signes au plus. Ajouter à la fin : la partie retient les numéros déjà dits. */
export const BRAVOS = [
  'Ouah, tu es trop forte ma Pipoute !', 'Je suis tellement fier de toi.', 'Tu vois ? Tu peux tout faire.', 'Ma Pipoute, championne du monde !', 'Comment tu fais pour être aussi douée ?',
  'Je le savais. Je crois toujours en toi.', 'Tu m\'impressionnes, mon amour.', 'Bravo ma chérie d\'amour !', 'Même la lune t\'applaudit.', 'Tu es ma plus belle étoile.',
  'C\'est qui la meilleure ? C\'est toi !', 'J\'ai la plus douée des sorcières.', 'Continue comme ça, mon petit cœur.', 'Un bisou pour la gagnante !', 'Tu illumines toute la forêt.',
  'Quel talent ! Et quel sourire !', 'J\'ai de la chance de t\'avoir.', 'Tu as réussi ! J\'en remue la queue !', 'Avec toi, tout devient facile.', 'Tu mérites un énorme câlin.',
  'Tu es plus forte que tu ne le crois.', 'Je t\'aime. Et bravo. Et je t\'aime.', 'Regarde-toi : tu es incroyable.', 'Mon cœur a fait un petit bond.', 'Chaque jour, tu m\'épates.',
  'Ça, c\'est ma Pipoute !', 'Tu es belle quand tu te concentres.', 'Je raconterai ça à tout le monde.', 'Rien ne t\'arrête, ma Pipoute.', 'Tu fais ça si bien, ma douce.',
  'Je suis ton plus grand fan. Le plus poilu.', 'Si j\'avais un chapeau, je l\'enlèverais.', 'On forme une sacrée équipe, toi et moi.', 'Doucement, et pourtant tu gagnes.', 'Je pourrais te regarder jouer toute la nuit.',
  'Tu rends ma vie plus jolie.', 'Encore une victoire pour mon amour !', 'Sois fière de toi. Moi, je le suis.', 'Tu es la magie de cet arbre.', 'Prends soin de toi, tu es précieuse.',
];
/** Dit la première fois, puis de temps en temps, après ce jeu-là. */
export const BRAVOS_DE = {
  livre: 'Ma Pipoute écrit des livres. Des vrais !', queue: 'Personne ne me caresse comme toi.', respire: 'Je respire mieux quand tu es là.', spectacle: 'J\'ai survécu. Pour toi.', enquete: 'Élémentaire, mon amour.', chasse: 'J\'ai trouvé mon trésor bien avant eux.', train: 'Avec toi, je vais jusqu\'au terminus.', enferme: 'Tu m\'as sauvé. Encore.', cachecache: 'Je te trouverais toujours, toi.', barbier: 'Personne ne me coiffe comme toi.', photo: 'Tu es belle même quand ça bouge.', chocolat: 'Le meilleur goût du monde, c\'est toi qui me l\'apportes.', bouleneige: 'Je veux bien habiter n\'importe où, avec vous.', defile: 'Même en ananas, je suis à toi.', coussins: 'Ma place préférée, c\'est contre toi.', bonhomme: 'Avec toi, moi aussi je fonds.', petitdej: 'Demain, c\'est moi qui te l\'apporte.', musee: 'Mon plus beau chef-d\'œuvre, c\'est toi.', spitolet: 'D\'accord, Viggo. Il est très beau.', meteo: 'Demain, je t\'aime. C\'est sûr.', parterre: 'La plus jolie fleur, c\'est Maman.', danse: 'Mes pieds s\'excusent. Pas mon cœur.', bons: 'Je tiens toujours mes promesses.', proces: 'Je suis coupable. De t\'aimer.', cabane: 'Avec toi, qu\'il pleuve.', fenetre: 'Notre maison, c\'est toi.', notreciel: 'Tu es mon étoile préférée.', boutique: 'On n\'avait besoin de rien. Parfait.', chatouilles: 'Arrête ! Non, continue. Je t\'aime.', bain: 'Je sens bon. Viens me faire un câlin !',
  cookies: 'Tu m\'as croqué. Je suis à croquer ?', plage: 'Ton château a une reine : toi.', salon: 'Je suis beau ? C\'est grâce à toi.', chewing: 'Plus grosse bulle, plus grand amour.',
  brosse: 'Je suis tout doux. Vérifie avec un bisou.', vol: 'Je volerais partout avec toi.', cachette: 'Moi, je te trouverais toujours.', potion: 'Ta meilleure potion, c\'est ton rire.',
  constellation: 'J\'ai vu une étoile. C\'était toi.', laine: 'Avec toi, tous les nœuds se défont.', labyrinthe: 'Avec toi, je ne suis jamais perdu.', melodie: 'Ta voix est ma chanson préférée.', coloriage: 'Tu mets de la couleur dans ma vie.', relier: 'Entre nous aussi, il y a un fil d\'étoiles.',
};
const coeur = lisse([[0, 10, 1], [-11, -1], [-10, -10], [-3, -10], [0, -4, 1], [3, -10], [10, -10], [11, -1]]);

/** Pipou et les loulous autour de la carte de fin. t : secondes depuis la victoire. de : 'loup' ou 'loulous', qui parle. loulous : sont-ils là ? */
export function dessinerMotBravo(c, texte, t, de = 'loup', loulous = true) {
  const k = Math.min(1, Math.max(0, (t - 0.25) / 0.35)), r = 1 + Math.sin(k * Math.PI) * 0.06;
  if (!k) return;
  for (let i = 0; i < 7; i++) { // des cœurs qui montent doucement
    const u = (t * 0.22 + i / 7) % 1, d = i % 2 ? 1 : -1;
    c.save(); c.globalAlpha = k * Math.min(1, u * 5, (1 - u) * 3); c.translate((d < 0 ? 60 : 800) + ((i * 53) % 110) + Math.sin(t * 1.4 + i) * 10, 500 - u * 400); c.scale(0.8 + (i % 3) * 0.25, 0.8 + (i % 3) * 0.25); peindre(c, coeur, i % 3 ? P.rose : '#e0566e', P.encre, 3); c.restore();
  }
  c.globalAlpha = k;
  dessinerLoup(c, 116, 474 + (1 - k) * 30, 0.86, t, 'joie');
  if (loulous) for (const [qui, x, d] of [['viggo', 792, 0], ['harry', 886, 1.3]]) loulou(c, qui, x, 478 + (1 - k) * 30 - Math.abs(Math.sin(t * 5 + d)) * 20, 0.6, true, qui === 'viggo' ? -1 : 1);
  const G = de === 'loulous';
  c.font = '800 25px ui-rounded, "Trebuchet MS", sans-serif';
  const l = Math.max(300, c.measureText(texte).width + 64), x = G ? 820 - l : 140;
  c.save(); c.translate(x + l / 2, 100); c.scale(r, r); c.translate(-x - l / 2, -100);
  c.beginPath(); c.roundRect(x, 70, l, 62, 24); if (G) { c.moveTo(x + l - 28, 131); c.quadraticCurveTo(x + l - 28, 180, x + l + 2, 226); c.quadraticCurveTo(x + l - 52, 190, x + l - 62, 131); } else { c.moveTo(x + 28, 131); c.quadraticCurveTo(x + 28, 180, x - 2, 226); c.quadraticCurveTo(x + 52, 190, x + 62, 131); }
  c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = P.encre; c.stroke(); c.fillStyle = P.creme; c.fill();
  ecrire(c, texte, x + l / 2, 102, 25, '#c0395a');
  c.restore(); c.globalAlpha = 1;
}
