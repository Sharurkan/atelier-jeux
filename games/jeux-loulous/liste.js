// Quels petits jeux les loulous ont, et dans quel onglet. Les jeux eux-mêmes vivent dans games/pipoute/ : une correction là-bas vaut ici aussi.

/** Pas pour les loulous. Pour enlever un jeu : ajouter son identifiant ici. */
export const HORS = [
  'notreciel', 'bons', 'livre', 'danse', // proposés par Claude : pour Pipoute et Pipou
  'chasse', 'enquete', 'train', 'enferme', 'respire', 'boutique', 'proces', 'cabane', 'fenetre', 'musee', 'meteo', 'queue', 'parterre', 'brosse', 'harpe', 'savon', 'sable', // choisis par Bryan
];

const ONGLETS = [
  ['Aventures', '#f7bb4f', ['chasse', 'enquete', 'train', 'enferme']],
  ['Pour rire', '#f28a9b', ['cachecache', 'polochons', 'spitolet', 'spectacle', 'chewing', 'photo', 'petitdej', 'barbier', 'salon', 'defile', 'chatouilles', 'boutique', 'proces', 'meteo', 'musee', 'queue']],
  ['Créer', '#b592dc', ['bonhomme', 'coussins', 'chocolat', 'cookies', 'gateau', 'plage', 'coloriage', 'vitrail', 'sable', 'cabane']],
  ['Adresse', '#f0935a', ['crepes', 'panier', 'guimauve', 'nenuphars', 'chapeaux', 'cachette', 'peche']],
  ['Réfléchir', '#5fb2c6', ['paires', 'intrus', 'differences', 'puzzle', 'relier', 'collier', 'familles', 'melodie', 'labyrinthe', 'constellation', 'potion', 'balance', 'ruisseau', 'lampions', 'laine', 'armoire']],
  ['Au calme', '#8fc79a', ['bulles', 'savon', 'artifice', 'bouleneige', 'vol', 'bain', 'aquarium', 'harpe', 'lanternes', 'nuages', 'jardin', 'parterre', 'brosse', 'danse', 'fenetre', 'respire']],
];
/** [nom, couleur, jeux], sans les jeux retirés ni les onglets vides. */
export const onglets = (JEUX) => ONGLETS.map(([n, k, ids]) => [n, k, ids.filter((id) => JEUX[id] && !HORS.includes(id))]).filter(([, , ids]) => ids.length);
/** Les jeux oubliés dans les deux listes : les tests vérifient qu'il n'y en a pas. */
export const oublies = (JEUX) => Object.keys(JEUX).filter((id) => !HORS.includes(id) && !ONGLETS.some(([, , ids]) => ids.includes(id)));

/** Ici le héros fait l'action lui-même : chacun garde sa place, Pipoute aussi. Les jeux lisent HEROS.joueur. Ailleurs, il échange sa place avec Pipoute. */
export const ACTEUR = ['polochons', 'spectacle', 'spitolet'];
/** Jeux où on ne le verrait pas : on l'ajoute dans un coin libre [x, y des pieds, taille]. */
export const COINS = { cachette: [46, 530, 0.5], chapeaux: [44, 530, 0.5], plage: [80, 528, 0.62], vitrail: [64, 532, 0.6], potion: [96, 528, 0.6], labyrinthe: [54, 528, 0.56], familles: [50, 530, 0.52], nenuphars: [64, 530, 0.6] };
/** Taille du héros à la place de Pipoute, et d'elle à la sienne. Là où l'on pose des choses sur les visages, ils tombent au même endroit. */
export const TAILLES = { chocolat: [1.3, 0.77], petitdej: [1.3, 0.77], photo: [1.3, 0.77], defile: [1, 1] };
/** Phrases à changer ici. {nom} : celui qui joue, {frere} : l'autre. « Maman » et les prénoms s'échangent tout seuls (dire, dans main.js). */
export const MOTS = {
  'Touche Viggo, Harry ou Pipou : il lance son polochon.': 'Touche quelqu\'un : {nom} lui lance son polochon !', 'Merci, Harry.': 'Merci, {frere}.',
  'Touche la scène pour lancer le sort. Puis jette des fleurs, si tu veux.': 'Touche la scène : {nom} lance le sort ! Puis Pipoute jette des fleurs.',
  'Les loulous ont tout préparé. Tout seuls. Aïe.': '{frere} et Pipoute ont tout préparé. Tout seuls. Aïe.', 'Elle dort encore. On est trop discrets.': 'Il dort encore. On est trop discrets.',
  'Bonne nuit, mes trois loulous.': 'Bonne nuit, tout le monde.', 'C\'est moi le plus beau, même flou.': 'Même dans le flou, on voit que c\'est moi.',
  'Le baiser': 'Le câlin', 'Beurk. Ils recommencent.': 'Oh non. Ils recommencent.', 'ENCORE un bisou !': 'ENCORE un câlin !', 'Ici, il neige exprès pour toi.': 'Ici, il neige exprès pour nous.',
  'La plus belle, c\'est toujours toi.': 'On est tous magnifiques. Surtout moi.',
};
export const TITRES = ['Bravo {nom} !', '{nom} a gagné !', 'Trop fort, {nom} !', 'Super {nom} !', 'Magique, {nom} !'];
/** Ce que dit Pipou à la fin. 40 signes au plus. */
export const BRAVOS = [
  'Vous êtes trop forts, les loulous !', 'Comment vous faites ? Moi, j\'ai perdu.', 'J\'en remue la queue !', 'Même la lune applaudit !', 'Aouuuuh ! Ça veut dire bravo.',
  'Je raconterai ça à tous les loups.', 'Tope là ! Doucement, j\'ai des griffes.', 'Ça, c\'est de la vraie magie !', 'Je suis fier de vous. Très.', 'Champions du monde de la forêt !',
  'Encore ? Allez, encore !', 'Vous méritez un biscuit. Moi aussi.', 'Je n\'ai rien compris, mais bravo !', 'Câlin général !', 'Vous avez même réussi sans tricher.',
];
/** Ce que se disent les loulous à la fin. */
export const BRAVOS_LOULOUS = ['OUAIIIIS !', 'C\'est nous les meilleurs !', 'On recommence ? Dis oui !', 'Même Pipou sait pas faire ça !', 'Trop facile. Enfin, presque.', 'On est des champions !'];
