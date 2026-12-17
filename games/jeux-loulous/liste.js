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

/** Les scènes de famille : Pipoute y reste. Ailleurs, Viggo ou Harry joue à sa place. */
export const FAMILLE = ['cachecache', 'photo', 'petitdej', 'bonhomme', 'coussins', 'defile', 'chocolat', 'polochons', 'bouleneige', 'puzzle'];
/** Phrases dites à Maman dans le jeu de Pipoute, et ce qu'on dit ici à celui qui joue. {nom} : Viggo ou Harry. */
export const MOTS = {
  'Glisse le doigt, Pipoute te suit.': 'Glisse le doigt, {nom} te suit.',
  'Maman, tu as des yeux de chouette.': 'Tu as des yeux de chouette.', 'Chut, Maman. On dit rien.': 'Chut. On dit rien.', 'On rejoue ? C\'est Maman qui se cache !': 'On rejoue ? C\'est Pipou qui se cache !',
  'La plus grosse d\'abord. Roule, Maman !': 'La plus grosse d\'abord. Roule !', 'Maman, ARRÊTE ! Non. Encore !': 'ARRÊTE ! Non. Encore !', 'Touche-le pour lui faire un bisou': 'Touche-le pour lui faire un câlin',
  'Moi aussi je veux un bisou.': 'Moi aussi je veux un câlin.', 'Ici, il neige exprès pour toi.': 'Ici, il neige exprès pour nous.',
  'Elle sent toi. Je dors ici.': 'Elle sent bon. Je dors ici.', 'Maman, tu nous racontes une histoire ?': 'On raconte une histoire ?', 'Toi, tu as toujours le droit d\'entrer.': 'Elle a toujours le droit d\'entrer.',
  'La plus belle, c\'est toujours toi.': 'On est tous magnifiques. Surtout moi.', 'Maman, demain on te coupe en deux !': 'Demain, on le coupe en trois !',
  'Maman, regarde comme il est beau, mon Spitolet !': 'Non mais regarde comme il est beau, mon Spitolet !',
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
