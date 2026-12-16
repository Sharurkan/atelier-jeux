// L'événement de Noël : dates, histoire, quêtes. Aucun dessin ici (voir noel-decor.js et noel-scene.js).
// Du 1er décembre au 6 janvier, selon la date de l'appareil. ?noel l'ouvre toute l'année, ?noel=dedans y commence (tests).
import { params } from '@kit/index.js';

const force = params.get('noel') !== null;
/** Sommes-nous dans la période ? */
export const saisonNoel = (d = new Date()) => force || (!params.test && (d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6)));
/** Le Noël en cours ou le dernier passé : un nouvel arbre chaque année. */
export const anneeNoel = (d = new Date()) => d.getFullYear() - (d.getMonth() < 6 ? 1 : 0);

// Le monde de Noël, même forme que ceux de mondes.js.
export const NOEL = {
  nom: 'Noël', noel: true, lune: ['#ffe9a8', '#f2cf72'], deco: null, feuille: ['#3f8a5c', '#22583f', '#7fc08a'], mur: null,
  ciel: [[10, 14, 44], [26, 40, 92], [88, 108, 160]],
  // Ciels du bas vers le haut : crépuscule rose, nuit bleue, aurore
  cieux: [[0, [34, 44, 88], [92, 92, 146], [226, 168, 176]], [0.35, [20, 32, 78], [52, 78, 136], [140, 160, 200]], [0.7, [12, 18, 56], [28, 50, 104], [74, 120, 158]], [1, [8, 10, 36], [18, 34, 78], [42, 104, 122]]],
};
/** La magie de Noël : celle des gros gourmands, en paquet cadeau. */
export const REGLE_NOEL = { id: 'gros', cle: 'grosNoel', nom: 'Les gros cadeaux', mot: 'Tapote les énormes : ils débordent de surprises' };

// [qui, texte] : 'pipoute' | 'loup' (Pipou) | 'viggo' | 'harry' | 'perenoel'
export const PROLOGUE_NOEL = [
  ['harry', 'Attendez-nous ! On vient aussi !'],
  ['viggo', 'Regardez, tout est blanc. Et ça sent le pain d\'épices.'],
  ['pipoute', 'Oh ! Mon chapeau est devenu tout rouge. Et le tien aussi, Pipou !'],
  ['loup', 'J\'ai un pompon. Personne ne touche au pompon.'],
  ['harry', 'C\'est quoi, la petite lumière, tout là-haut ?'],
  ['pipoute', 'La maison du Père Noël. Il paraît que personne ne lui rend jamais visite.'],
  ['loup', 'Alors on y va. Tous les quatre. J\'ai apporté une graine de sapin.'],
];
export const CHAPITRES_NOEL = {
  0: [['viggo', 'Le sapin pousse ! Il y a un jardin de neige dedans !'], ['pipoute', 'Cueillez les flocons. Chacun donne un peu de lueur.']],
  1: [['harry', 'Je peux mettre une boule ?'], ['pipoute', 'Mets-en dix.'], ['harry', 'J\'en ai mis quarante.']],
  3: [['loup', 'Un chocolat chaud. Avec une montagne de chantilly.'], ['viggo', 'Tu en as dans la barbe, Pipou.'], ['loup', 'C\'est pour plus tard.']],
  5: [['viggo', 'C\'est ici que les lutins fabriquent les jouets !'], ['harry', 'On peut en essayer un ?'], ['pipoute', 'Un seul.'], ['harry', 'Chacun ?']],
  7: [['harry', 'Un renne ! Il a léché ma main !'], ['loup', 'Il m\'a regardé bizarrement.'], ['pipoute', 'Il n\'a jamais vu de loup avec un pompon.']],
  9: [['pipoute', 'Écoutez. Il neige si doucement qu\'on entend les flocons se poser.'], ['loup', 'Ou alors c\'est Harry qui mange un biscuit.'], ['harry', 'Cha n\'est pas moi.']],
  11: [['viggo', 'On est à la moitié ! J\'ai compté.'], ['pipoute', 'Tu es fatigué ?'], ['viggo', 'Non. Enfin, un peu. Pipou peut me porter ?'], ['loup', 'Monte. Accroche-toi au pompon. Juste cette fois.']],
  14: [['harry', 'Qu\'est-ce que vous allez demander au Père Noël ?'], ['loup', 'Rien. J\'ai déjà tout le monde avec moi.'], ['viggo', 'C\'est de la triche, ça.']],
  17: [['viggo', 'Et lui, qui lui offre un cadeau ?'], ['pipoute', '…'], ['loup', 'Je crois que personne n\'y a jamais pensé.'], ['viggo', 'Alors on lui en fait un. Un vrai.']],
  20: [['harry', 'Le cadeau est prêt ! C\'est moi qui ai fait le nœud.'], ['loup', 'Il y a plus de nœud que de cadeau.'], ['pipoute', 'C\'est le plus beau nœud du monde.']],
  23: [['viggo', 'Je vois sa porte ! Il y a de la lumière !'], ['harry', 'Et s\'il dort ?'], ['pipoute', 'On frappera tout doucement.']],
};
export const RENCONTRE_NOEL = [
  ['perenoel', 'Ho ho… oh ? De la visite ? Chez moi ?'],
  ['harry', 'Bonjour Père Noël ! On est montés de vingt-quatre étages !'],
  ['perenoel', 'Vingt-quatre ! D\'habitude, c\'est moi qui vais chez les gens.'],
  ['viggo', 'On t\'a apporté un cadeau. C\'est Harry qui a fait le nœud.'],
  ['perenoel', 'Pour… moi ? En trois cents ans, c\'est mon tout premier.'],
  ['loup', 'Ne bouge pas. On vient te chercher.'],
  ['pipoute', 'Tous ensemble !'],
];
export const FIN_NOEL = [
  ['perenoel', 'Une écharpe ! Tricotée avec de la lueur ! Je ne la quitterai plus.'],
  ['harry', 'Tu restes goûter avec nous ?'],
  ['perenoel', 'J\'allais justement vous demander si vous aviez du chocolat.'],
  ['loup', 'Trois étages de chocolat.'],
  ['pipoute', 'Joyeux Noël, mon Pipou.'],
  ['loup', 'Joyeux Noël, ma Pipoute. On y est arrivés tous ensemble.'],
];
export const NOMS_NOEL = { loup: 'Pipou', viggo: 'Viggo', harry: 'Harry', perenoel: 'Le Père Noël' };

/** Une petite quête par carte de Noël, même forme que QUETES (aventures.js). */
export const QUETES_NOEL = {
  n_mere: { cle: 'n_entree', but: 1, texte: 'Passer le portail de Noël' },
  n_flocon: { cle: 'n_flocon', but: 40, texte: 'Cueillir 40 flocons' },
  n_boule: { cle: 'n_boule', but: 40, texte: 'Cueillir 40 boules de Noël' },
  n_pipou: { cle: 'n_calin', but: 3, texte: 'Faire 3 câlins à Pipou, à Noël' },
  n_chaussette: { cle: 'n_chaussette', but: 40, texte: 'Cueillir 40 chaussettes' },
  n_epice: { cle: 'n_epice', but: 40, texte: 'Cueillir 40 bonshommes d\'épices' },
  n_lutins: { cle: 'n_etage', but: 6, texte: 'Monter 6 étages du sapin' },
  n_cadeau: { cle: 'n_cadeau', but: 40, texte: 'Cueillir 40 cadeaux' },
  n_renne: { cle: 'n_grelot', but: 40, texte: 'Cueillir 40 grelots' },
  n_bonhomme: { cle: 'n_voeu', but: 5, texte: 'Exaucer 5 vœux, à Noël' },
  n_etoile: { cle: 'n_etage', but: 16, texte: 'Monter 16 étages du sapin' },
  n_pere: { cle: 'n_haut', but: 1, texte: 'Rejoindre le Père Noël' },
};
