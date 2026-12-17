// Viggo et Harry, les loulous : leurs visites dans l'arbre, leurs bavardages, leurs tours de magie, leur place dans les petits jeux.
import { HEROS } from './personnages.js';
import { image } from './decor.js';
import { dessinerGarcon } from './oracle.js';
import { img } from './jeux-outils.js';
import { dessinerBulle } from './pets.js';

/** Petites scènes, quand on les touche : [répliques], puis deux réponses [libellé, répliques, cadeau]. Ajouter à la fin. */
export const SCENES = [
  [[['harry', 'On a fait une potion !'], ['viggo', 'Elle est verte. Et elle nous regarde.']], ['La goûter', [['harry', 'Alors ? Alors ?'], ['loup', 'J\'ai un goût de chaussette. Mais une bonne chaussette.']], 'lueurs'], ['Lui dire bonjour', [['viggo', 'Elle a répondu ! Elle a dit « blup ».']], 'poussieres']],
  [[['viggo', 'Harry dit qu\'il est plus fort que moi en magie.'], ['harry', 'J\'ai changé Viggo en Viggo. Tout seul !']], ['Bravo, Harry', [['viggo', 'Bon. C\'est vrai que je suis très réussi.']], 'lueurs'], ['Égalité !', [['harry', 'Égalité ! Mais surtout moi.'], ['viggo', 'Surtout moi !']], 'pluie']],
  [[['harry', 'Pipou, tu peux faire le cheval ?'], ['loup', 'Je suis un loup.'], ['viggo', 'Un cheval-loup, alors.']], ['Hue, Pipou !', [['loup', 'Hiii… c\'est bien parce que c\'est vous.'], ['harry', 'ENCORE !']], 'calin'], ['Jouer au loup', [['loup', 'Enfin un jeu où je suis bon.'], ['viggo', 'COUREZ !']], 'pluie']],
  [[['viggo', 'On peut dormir dans l\'arbre, ce soir ?'], ['harry', 'On sera sages. Comme des images. Qui sautent.']], ['Oui !', [['harry', 'OUAIS ! Je prends le lit de Pipou !'], ['loup', 'Et moi ?'], ['viggo', 'Tu es le lit.']], 'calin'], ['Avec une histoire', [['viggo', 'Deux histoires.'], ['harry', 'Douze. Après, dodo. Promis.']], 'lueurs']],
  [[['harry', 'Viggo a mangé le dernier biscuit !'], ['viggo', 'Il était seul. Il avait peur du noir.']], ['En refaire', [['harry', 'Moi, je lèche la cuillère !'], ['loup', 'Trop tard.']], 'poussieres'], ['Partager une tarte', [['viggo', 'La plus grosse part pour Maman.'], ['harry', 'Et la deuxième plus grosse pour moi !']], 'lueurs']],
  [[['viggo', 'On t\'a fait un dessin, Maman. C\'est toi.'], ['harry', 'Le gros truc poilu, c\'est Pipou.'], ['loup', 'J\'ai six pattes ?']], ['L\'accrocher', [['harry', 'Il faut le mettre plus haut que la lune !']], 'pluie'], ['Faire un gros câlin', [['viggo', 'Câlin général !'], ['loup', 'Avec mes six pattes !']], 'calin']],
  [[['harry', 'Pourquoi le balai fait prout ?'], ['loup', 'C\'est une question très technique.'], ['viggo', 'C\'est toi, hein ?']], ['C\'est le balai', [['harry', 'Même quand il est rangé ?'], ['loup', 'Il se détend.']], 'lueurs'], ['C\'est Pipou', [['loup', 'Trahi. Par ma propre sorcière.'], ['viggo', 'Je le savais !']], 'poussieres']],
  [[['viggo', 'On joue à cache-cache. Tu n\'as pas vu Harry ?'], ['harry', 'Non, il ne m\'a pas vu !']], ['Je ne dis rien', [['viggo', 'Le rideau a des chaussures. Trouvé !']], 'poussieres'], ['Compter avec Viggo', [['viggo', 'Dix-huit, dix-neuf, douze, vingt !'], ['harry', 'Attends, je suis pas prêt !']], 'lueurs']],
  [[['harry', 'Quand je serai grand, je serai magicien-pâtissier.'], ['viggo', 'Moi, je serai le monsieur qui goûte.']], ['Quelle équipe !', [['harry', 'Tu auras des gâteaux à vie, Maman.']], 'poussieres'], ['Une démonstration ?', [['harry', 'Abracada… miam !'], ['viggo', 'Il a mangé la baguette.']], 'pluie']],
  [[['viggo', 'J\'ai perdu une dent. Enfin, je l\'ai rangée, mais où ?'], ['loup', 'Ah. C\'était pas un bonbon ?']], ['Chercher partout', [['harry', 'Trouvée ! Dans la barbe de Pipou !']], 'lueurs'], ['Appeler la souris', [['viggo', 'Je lui laisse un mot : « Servez-vous, c\'est dans le loup. »']], 'poussieres']],
  [[['harry', 'On fait un concours de grimaces ?'], ['viggo', 'Pipou a déjà commencé.'], ['loup', 'C\'est ma tête normale.']], ['La plus affreuse !', [['harry', 'Blèèèh !'], ['viggo', 'Maman a gagné. Je vais en rêver.']], 'pluie'], ['Pipou gagne', [['loup', 'Je ne sais pas si je dois dire merci.']], 'calin']],
  [[['viggo', 'On a une question importante.'], ['harry', 'Tu nous aimes jusqu\'où ?']], ['Jusqu\'à la lune', [['viggo', 'Laquelle ? Il y en a plein, ici.'], ['harry', 'Toutes ! Elle a dit toutes !']], 'calin'], ['Plus loin encore', [['harry', 'Même après les dernières étoiles ?'], ['viggo', 'On t\'aime pareil. Plus un.']], 'calin']],
  [[['harry', 'J\'ai attrapé un nuage dans un bocal.'], ['viggo', 'Il a plu sur mes crayons.']], ['Le libérer', [['harry', 'Au revoir, Gérard !'], ['viggo', 'Il s\'appelait Gérard ?']], 'pluie'], ['Lui faire un coussin', [['harry', 'Il ronfle. Comme Pipou.']], 'poussieres']],
  [[['viggo', 'Pipou, c\'est vrai que les loups hurlent à la lune ?'], ['loup', 'Moi, je lui chante des chansons.']], ['Une chanson !', [['loup', 'Aouuuh, petite lune…'], ['harry', 'C\'est beau. Et un peu faux.']], 'lueurs'], ['Hurler ensemble', [['harry', 'AOUUUUH !'], ['viggo', 'AOUUUUH ! La lune a fait coucou !']], 'pluie']],
];

/** Ils bavardent tout seuls : deux petites bulles à la suite. Ajouter à la fin. */
export const BAVARDAGES = [
  [['harry', 'Chat !'], ['viggo', 'Même pas vrai !']], [['viggo', 'J\'ai faim.'], ['harry', 'Moi plus que toi !']], [['harry', 'Regarde, sans les mains !'], ['viggo', 'Tu es juste debout.']],
  [['viggo', 'Pipou sent la noisette.'], ['harry', 'Pipou sent le Pipou.']], [['harry', 'Abracadabra !'], ['viggo', 'Il s\'est rien passé.']], [['viggo', 'Elle est belle, Maman.'], ['harry', 'C\'est la plus belle.']],
  [['harry', 'J\'ai un secret !'], ['viggo', 'Tu l\'as dit à tout le monde.']], [['viggo', 'Qui a fait prout ?'], ['harry', 'C\'est l\'arbre !']], [['harry', 'Je suis un dragon !'], ['viggo', 'Un dragon en pantoufles.']],
  [['viggo', 'On fait la course ?'], ['harry', 'J\'ai déjà gagné !']], [['harry', 'Viggo, t\'es mon préféré.'], ['viggo', 'Je suis ton seul frère.']], [['viggo', 'Je compte les étoiles.'], ['harry', 'Il y en a douze mille !']],
  [['harry', 'Ma baguette chatouille !'], ['viggo', 'C\'est une cuillère.']], [['viggo', 'On reste encore un peu ?'], ['harry', 'On reste toujours !']],
];
/** Quand on les touche, sans scène en attente. */
export const RIRES = { viggo: ['Hé hé !', 'Encore !', 'Ça chatouille !', 'Coucou Maman !'], harry: ['Hi hi hi !', 'Encore, encore !', 'Attrape-moi !', 'Je t\'aime, Maman !'] };
/** Leurs tours. duree en secondes ; dit : [quand, qui, quoi] ; taille : celle de Pipou pendant le sort. */
export const TOURS = {
  petit: { duree: 7, taille: 0.45, dit: [[0.2, 'harry', 'Abracadabra… PETIT !'], [2.6, 'loup', 'Rendez-moi mes centimètres.'], [5, 'viggo', 'Il est trop mignon !']] },
  grand: { duree: 7, taille: 1.45, dit: [[0.2, 'viggo', 'Abracadabra… GRAND !'], [2.6, 'loup', 'Le plafond est bas, non ?'], [5, 'harry', 'Pipou géant !']] },
  course: { duree: 6.5, dit: [[0.2, 'harry', 'Tu m\'attraperas pas !'], [2.8, 'viggo', 'Si !'], [4.8, 'loup', 'Pas dans les escaliers !']] },
  pile: { duree: 6.5, dit: [[1, 'harry', 'Je suis plus grand que Pipou !'], [3.6, 'viggo', 'Dépêche-toi, tu pèses lourd.']] },
};
/** À la fin des petits jeux, c'est parfois eux qui félicitent. */
export const A_DEUX = ['queue', 'respire', 'danse', 'bons']; // Pipoute et Pipou seuls : les loulous ne viennent pas, même à la fin
export const BRAVOS_LOULOUS = ['Maman, t\'es la plus forte !', 'Ouaaaaais ! Encore !', 'On a crié très fort pour toi !', 'Même Pipou sait pas faire ça !', 'C\'est notre maman à nous !', 'Tu nous apprends, dis ?', 'On t\'aime gros comme l\'arbre !', 'La reine des jeux, c\'est toi !', 'On savait que tu gagnerais, Maman !', 'Trop forte ! Trop, trop forte !'];
const ENCOURAGEMENTS = ['Allez Maman !', 'T\'es trop forte, Maman !', 'Oh, c\'est beau !', 'On peut jouer aussi ?', 'Prends ton temps !', 'Je t\'aide avec les yeux.', 'Moi je sais ! Moi je sais !', 'C\'est presque fini ?', 'Pipou, pousse-toi !', 'Waouh !'];

/** Viggo ou Harry en image : pieds en (120, 226), ~210 de haut. */
const imageLoulou = (qui, joie, a) => image(240, 236, (c) => dessinerGarcon(c, 120, 226, 1, qui, { joie, baguetteA: a }), 1.5);
export function loulou(c, qui, x, y, s, joie = false, a = 1) { if (HEROS.qui === qui) { HEROS.garcon(c, x, y, s, joie, a); return; } const im = img(`loulou${qui}${joie}${a}`, () => imageLoulou(qui, joie, a)); c.drawImage(im.c, x - 120 * s, y - 226 * s, 240 * s, 236 * s); }

// Où ils regardent jouer : [x, y, taille] pour Viggo, puis pour Harry. Seulement là où ils ne cachent rien.
export const PLACES_JEU = {
  bulles: [[66, 532, 0.5], [894, 532, 0.5]], brosse: [[140, 520, 0.85], [820, 520, 0.85]], paires: [[110, 520, 0.85], [850, 520, 0.85]], constellation: [[70, 530, 0.55], [155, 530, 0.55]], laine: [[64, 530, 0.5], [896, 530, 0.5]],
  melodie: [[90, 528, 0.62], [870, 528, 0.62]], nuages: [[62, 532, 0.5], [898, 532, 0.5]], lanternes: [[60, 532, 0.48], [900, 532, 0.48]], artifice: [[345, 530, 0.5], [655, 530, 0.5]], chatouilles: [[232, 516, 0.62], [792, 516, 0.62]],
  guimauve: [[62, 524, 0.6], [910, 524, 0.6]], intrus: [[150, 520, 0.9], [810, 520, 0.9]], crepes: [[232, 496, 0.6], [44, 496, 0.55]], panier: [[262, 500, 0.6], [44, 500, 0.55]], collier: [[90, 526, 0.75], [870, 526, 0.75]],
  savon: [[206, 506, 0.55], [300, 506, 0.55]], balance: [[206, 526, 0.5], [292, 526, 0.5]], chewing: [[800, 528, 0.66], [892, 528, 0.66]], ruisseau: [[58, 528, 0.55], [142, 528, 0.55]], lampions: [[218, 530, 0.5], [734, 530, 0.5]],
};
const MUETS = ['enquete', 'chasse', 'train', 'enferme', 'cachecache', 'barbier', 'photo', 'petitdej', 'bonhomme', 'coussins', 'defile', 'bouleneige', 'chocolat', 'constellation', 'balance', 'ruisseau', 'lanternes', 'artifice', 'melodie', 'nuages', 'lampions']; // une bulle y cacherait quelque chose à toucher
/** Les spectateurs d'un petit jeu, et leurs encouragements de temps en temps. t : temps du jeu. */
export function dessinerSpectateurs(c, e, t) {
  const q = PLACES_JEU[e.id];
  if (!q || e.gain) return;
  if (e.loulous) { e.spectateurs?.(c, q, t); return; }
  e.vuT ??= t;
  const u = t - e.vuT, k = Math.floor((u + 10) / 15), parle = (u + 10) % 15 < 2.4 && k > 0 && !MUETS.includes(e.id), qui = k % 2;
  q.forEach(([x, y, s], i) => { const actif = parle && qui === i; loulou(c, i ? 'harry' : 'viggo', x, y - (actif ? Math.abs(Math.sin(u * 9)) * 12 : Math.abs(Math.sin(t * 2 + i * 1.7)) * 3), s, actif || (u + i * 3) % 7 < 1.4, x < 480 ? 1 : -1); });
  if (parle) { const [x, y, s] = q[qui]; dessinerBulle(c, x, y - 214 * s, t, ENCOURAGEMENTS[(k * 3 + (e.graine ?? 0)) % ENCOURAGEMENTS.length], 14); }
}
