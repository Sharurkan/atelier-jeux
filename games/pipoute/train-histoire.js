// « Le train de nuit » : qui a mangé le gâteau du chef de gare ? Les bêtes de la forêt sont les passagers.
// Même format de zones que enquete-histoire.js.

export const OBJETS = { loupe: 'La loupe', menu: 'Le menu en papier', cle: 'La clé du fourgon', sifflet: 'Le sifflet du chef' };
export const INDICES = {
  miettes: ['Une assiette vide', 'Pas de cuillère. Le gâteau est parti entier.'],
  alibi: ['L\'alibi d\'Octave', 'À minuit, il jouait du piano. À huit mains.'],
  oreiller: ['De la crème sur un oreiller', 'Et une étiquette : « Couchette du chef ».'],
  griffes: ['Trois griffes dans le charbon', 'Les traces sont très rapprochées. Quelqu\'un de lent.'],
  hulotte: ['Le témoignage de Hulotte', 'Une casquette est passée. Pendant une heure.'],
  registre: ['Le registre du train', '« Le chef marche en dormant. Signé : sa maman. »'],
};
export const NOMS = { mollo: 'Mollo' };
export const INTRO = [['viggo', 'Maman, c\'est notre premier train de nuit !'], ['harry', 'Il y a des lits, des couloirs et un gâteau !'], ['loup', 'Il y AVAIT un gâteau.'], ['viggo', 'On a volé le gâteau du chef de gare ?'], ['loup', 'J\'ai encore ma casquette de l\'autre fois. Coïncidence.'], ['harry', 'L\'enquête roule ! Tu as compris ? Elle ROULE !']];
export const REFUS = [['loup', 'Ça ne va pas là. Mais le geste était beau.'], ['harry', 'Non ! Mais c\'est rigolo.'], ['viggo', 'Dans les livres, ça marche pas non plus.'], ['loup', 'Même le train a soupiré.'], ['pipoute', 'Non. Réfléchissons.']];

const porte = (id, nom, x, va, regles = []) => ({ id, nom, x, y: 190, w: 84, h: 214, sortie: true, regles: [...regles, { va }] });
export const LIEUX = {
  restaurant: {
    nom: 'Le wagon-restaurant', entree: 300, voix: { mollo: [496, 262], octave: [716, 236] }, amis: { loup: 148, viggo: 806, harry: 590 },
    zones: [
      porte('versLoco', 'La locomotive', 18, 'loco'),
      { id: 'menu', nom: 'Le menu', x: 150, y: 170, w: 72, h: 104, si: '!menu', regles: [{ fait: 'menu', donne: 'menu', dit: [['pipoute', '« Soupe, soupe, gâteau, soupe. »'], ['loup', 'Le gâteau est barré. C\'est le pire menu de ma vie.']] }] },
      { id: 'table', nom: 'La table du gâteau', x: 236, y: 296, w: 160, h: 108, regles: [{ si: 'miettes', dit: [['pipoute', 'Il ne reste que la serviette. Et un chagrin.']] }, { avec: 'loupe', indice: 'miettes', dit: [['pipoute', 'L\'assiette est vide, mais il n\'y a pas de cuillère.'], ['viggo', 'Il a mangé le gâteau tout entier ?'], ['loup', 'Quel professionnel.']] }, { dit: [['pipoute', 'Une grande assiette vide.'], ['viggo', 'Regarde de plus près, avec la loupe.']] }] },
      { id: 'mollo', nom: 'Le chef de gare', x: 432, y: 262, w: 130, h: 142, regles: [{ si: 'miettes alibi oreiller griffes hulotte registre', ouvre: 'qui' }, { si: '!mollo', fait: 'mollo', dit: [['mollo', 'Mon…'], ['loup', 'Votre ?'], ['mollo', '…gâ… teau…'], ['viggo', 'Il dit qu\'on a mangé son gâteau, cette nuit.'], ['mollo', '…a… dis… pa…'], ['loup', 'On a compris, chef. Reposez-vous.'], ['harry', 'Il a la bouche pleine de chagrin.']] }, { dit: [['mollo', '…ru…'], ['loup', 'Ah, voilà. Il a fini sa phrase.'], ['viggo', 'Il nous faut tous les indices pour conclure. Regarde ton carnet.']] }] },
      { id: 'octave', nom: 'Octave au piano', x: 620, y: 236, w: 176, h: 168, regles: [{ si: '!alibi', indice: 'alibi', dit: [['octave', 'Moi ? À minuit, je jouais une valse.'], ['octave', 'À huit mains. Aucune n\'était libre pour un gâteau.'], ['loup', 'C\'est le meilleur alibi du monde.']] }, { dit: [['octave', 'Je prends les demandes. Huit à la fois.'], ['harry', 'Prout numéro cinq !'], ['octave', '… Très bon choix.']] }] },
      porte('versCouchettes', 'Les couchettes', 858, 'couchettes'),
    ],
  },
  loco: {
    nom: 'La locomotive', entree: 800, voix: { bandit: [470, 250] }, amis: { loup: 726, viggo: 356, harry: 806 },
    zones: [
      { id: 'four', nom: 'Le feu', x: 96, y: 200, w: 130, h: 204, regles: [{ dit: [['pipoute', 'Le feu ronfle. Comme quelqu\'un que je connais.'], ['loup', 'Je ne ronfle pas. Je chauffe.']] }] },
      { id: 'charbon', nom: 'Le tas de charbon', x: 240, y: 322, w: 92, h: 82, regles: [{ si: 'griffes', dit: [['viggo', 'Trois griffes. Pipou en a quatre. J\'ai compté.'], ['loup', 'Merci, Viggo. Je crois.']] }, { avec: 'loupe', indice: 'griffes', dit: [['pipoute', 'Des traces dans le charbon. Trois longues griffes.'], ['viggo', 'Les pas sont tout petits et très serrés.'], ['loup', 'Donc quelqu\'un de minuscule. Ou de très, très lent.']] }, { dit: [['pipoute', 'Quelqu\'un a marché dans le charbon.'], ['harry', 'C\'est pas moi ! Moi, j\'ai sauté dedans.']] }] },
      { id: 'bandit', nom: 'Bandit, le conducteur', x: 412, y: 250, w: 120, h: 154, regles: [{ si: 'registre', dit: [['bandit', 'Je conduis les yeux fermés. Je connais la lune par cœur.']] }, { avec: 'sifflet', prend: 'sifflet', indice: 'registre', dit: [['pipoute', 'TRIIIIT !'], ['bandit', 'Hein ? Quoi ? On arrive ?'], ['bandit', 'Le registre ? Tenez. Il est dans mon sac. Par hasard.'], ['pipoute', '« Le chef marche en dormant. Signé : sa maman. »']] }, { dit: [['pipoute', 'Le conducteur ne nous entend pas, avec ce bruit.'], ['harry', 'BONJOUUUR !'], ['bandit', 'Non merci, j\'ai déjà mangé.'], ['viggo', 'Il faudrait un truc qui fait TRIIIT.']] }] },
      { id: 'manettes', nom: 'Les manettes', x: 556, y: 180, w: 130, h: 150, regles: [{ dit: [['pipoute', '« Vite. Très vite. Doudou. »'], ['harry', 'On est sur « Doudou » !']] }] },
      porte('versRestaurant', 'Le restaurant', 858, 'restaurant'),
    ],
  },
  couchettes: {
    nom: 'Les couchettes', entree: 150, voix: { biquette: [236, 256] }, amis: { loup: 448, viggo: 342, harry: 806 },
    zones: [
      porte('versRestaurant2', 'Le restaurant', 18, 'restaurant'),
      { id: 'biquette', nom: 'Biquette', x: 172, y: 264, w: 128, h: 140, regles: [{ si: 'cle', dit: [['biquette', 'Ce menu manquait de sel. Le dessert était barré, en plus.']] }, { avec: 'menu', prend: 'menu', fait: 'cle', donne: 'cle', dit: [['biquette', 'Du papier à menu ! Scrontch.'], ['biquette', 'Reprenez votre clé. Elle est dure sous la dent.'], ['loup', 'Elle est toute baveuse. Merci bien.']] }, { dit: [['biquette', 'J\'ai mangé mon billet, ma valise et une clé.'], ['biquette', 'Mais pas de gâteau. Je suis au régime.'], ['viggo', 'On peut récupérer la clé ?'], ['biquette', 'Contre quelque chose d\'aussi croquant. Du papier, par exemple.']] }] },
      { id: 'lit1', nom: 'La couchette de Pipou', x: 390, y: 150, w: 130, h: 160, regles: [{ dit: [['pipoute', 'Pipou, tu as déjà fait ton nid ?'], ['loup', 'Un détective dort sur le terrain.']] }] },
      { id: 'lit2', nom: 'Une autre couchette', x: 556, y: 150, w: 208, h: 250, regles: [{ si: 'oreiller', dit: [['viggo', 'Il y a de la crème, et même pas de dentifrice.']] }, { avec: 'loupe', indice: 'oreiller', dit: [['pipoute', 'De la crème, là, sur l\'oreiller !'], ['viggo', 'L\'étiquette dit : « Couchette du chef ».'], ['harry', 'Le voleur a dormi dans le lit du chef !'], ['loup', 'Quel culot. Ou alors…']] }, { dit: [['pipoute', 'Une tache sur l\'oreiller. Minuscule.'], ['viggo', 'La loupe, Maman !']] }] },
      porte('versFourgon', 'Le fourgon', 858, 'fourgon', [{ si: 'fourgon', va: 'fourgon' }, { avec: 'cle', prend: 'cle', fait: 'fourgon', bravo: true, dit: [['pipoute', 'La clé tourne. Elle fait « splotch ».'], ['viggo', 'Le fourgon est ouvert !']] }, { si: '!fourgon', dit: [['pipoute', 'Le fourgon est fermé à clé.'], ['harry', 'La chèvre mâche un truc qui fait « cling ».']] }]),
    ],
  },
  fourgon: {
    nom: 'Le fourgon à bagages', entree: 150, voix: { hulotte: [244, 214] }, amis: { loup: 386, viggo: 706, harry: 792 },
    zones: [
      porte('versCouchettes2', 'Les couchettes', 18, 'couchettes'),
      { id: 'hulotte', nom: 'Hulotte', x: 178, y: 196, w: 130, h: 130, regles: [{ si: 'hulotte', dit: [['hulotte', 'Chut. Je regarde la nuit.']] }, { si: 'nuit', indice: 'hulotte', dit: [['hulotte', 'Ah. On y voit enfin.'], ['hulotte', 'Cette nuit ? J\'ai vu passer une casquette.'], ['hulotte', 'De minuit… jusqu\'à une heure. Le couloir fait trois mètres.'], ['loup', 'Trois mètres en une heure. Hum.']] }, { dit: [['pipoute', 'Hulotte, vous avez vu quelque chose ?'], ['hulotte', 'Avec cette lumière ? Je ne vois que des taches.'], ['viggo', 'Les chouettes, ça voit dans le noir.']] }] },
      { id: 'lampe', nom: 'La lampe', x: 420, y: 84, w: 100, h: 120, regles: [{ si: 'nuit', dit: [['pipoute', 'Je laisse éteint. C\'est joli, comme ça.']] }, { fait: 'nuit', bravo: true, dit: [['pipoute', 'Clic. J\'éteins.'], ['harry', 'J\'ai pas peur ! Je tiens Pipou pour LUI.'], ['loup', 'Merci, Harry.']] }] },
      { id: 'malle', nom: 'La malle du chef', x: 470, y: 290, w: 170, h: 114, regles: [{ si: '!sifflet', ouvre: 'malle' }, { dit: [['pipoute', 'Trois casquettes et un oreiller de rechange.']] }] },
      { id: 'velo', nom: 'Les bagages', x: 664, y: 226, w: 190, h: 100, regles: [{ dit: [['pipoute', 'Une valise qui bouge. Je n\'ouvre pas.'], ['harry', 'C\'est Turbo. Il a pris le train pour aller plus vite.']] }] },
    ],
  },
};
export const BAVARDAGES = {
  loup: ['Élémentaire, ma chère Pipoute. Quoi ? Je ne sais pas encore.', 'Je n\'ai pas mangé ce gâteau. Je le regrette assez.', 'Tchou tchou. C\'est du loup, pour « bonsoir ».', 'Le train berce. Mon enquête aussi.', 'Avec toi, je prendrais n\'importe quel train.'],
  viggo: ['Je note tous les suspects. Pipou est en double.', 'Le code de la malle ? Sûrement une heure de train.', 'Maman, on dort ici ? Pour de vrai ?', 'J\'ai compté douze étoiles filantes. Ou une, douze fois.'],
  harry: ['J\'ai tiré sur une ficelle. Le train a fait prout.', 'Je voudrais la couchette du haut. Et celle du bas.', 'Si on trouve le gâteau, on fait comment pour la preuve ? On la mange ?', 'TCHOU TCHOU !'],
};
export const AIDES = [
  ['mollo', 'Parle au chef de gare. Prévois un peu de temps.'],
  ['miettes', 'L\'assiette du restaurant, à la loupe. Je n\'ose pas regarder.'],
  ['alibi', 'Octave est au piano. Demande-lui où étaient ses bras.'],
  ['griffes', 'Dans la locomotive, quelqu\'un a marché dans le charbon. Loupe !'],
  ['menu', 'Le menu du restaurant est accroché au mur. Il est en papier très appétissant.'],
  ['cle', 'Biquette mâche une clé. Elle l\'échangerait contre du papier.'],
  ['oreiller', 'Il y a une tache sur un oreiller, aux couchettes. Loupe !'],
  ['fourgon', 'La clé baveuse ouvre le fourgon, au bout des couchettes.'],
  ['nuit', 'Dans le fourgon, éteins la lampe. Hulotte te dira merci.'],
  ['hulotte', 'Hulotte voit bien, maintenant. Demande-lui.'],
  ['sifflet', 'La malle du chef : c\'est l\'heure du départ. Elle est affichée au restaurant.'],
  ['registre', 'Siffle dans les oreilles de Bandit, à la locomotive. Pas dans les miennes.'],
  ['', 'On a tout ! Retourne voir le chef de gare.'],
];
export const MALLE_BON = [['pipoute', 'Sept heures cinquante-deux. Clac !'], ['pipoute', 'Un sifflet, et une photo du gâteau. Encadrée.'], ['loup', 'Je partage sa douleur.']];
export const QUI = [
  ['Octave, au piano', [['octave', 'Avec quelle main ? Elles jouaient toutes.']]],
  ['Biquette, la chèvre', [['biquette', 'Moi, j\'aurais aussi mangé l\'assiette.']]],
  ['Pipou, le loup', [['loup', 'J\'aurais laissé un mot d\'excuse. Avec des miettes.']]],
  ['Le chef, en dormant', []],
];
export const QUI_BON = [['pipoute', 'Trois griffes, la casquette, la crème sur l\'oreiller…'], ['pipoute', 'Chef, vous avez mangé votre gâteau en dormant.'], ['mollo', 'Mmmh… ?'], ['viggo', 'Mais alors, il est où, le gâteau ?']];
export const OU = [
  ['Dans le piano', [['octave', 'Il n\'y a que des notes, là-dedans. Et une chaussette.']]],
  ['Dans la barbe de Pipou', [['loup', 'J\'ai vérifié. Deux fois. Hélas.']]],
  ['Dans la cheminée', [['harry', 'J\'ai regardé ! Maintenant, je suis tout noir.']]],
  ['Toujours dans sa bouche', []],
];
export const OU_BON = [['pipoute', 'Chef, ouvrez la bouche ?'], ['mollo', 'Aaaaaah…'], ['harry', 'IL EST LÀ ! Il n\'a pas fini de mâcher !'], ['mollo', '…Il… est… très… bon…']];
export const FIN = [['loup', 'Affaire résolue, par la meilleure détective des rails.'], ['mollo', 'Mer… ci…'], ['viggo', 'Il avait fait un deuxième gâteau. Regarde, il y a ton nom dessus !'], ['pipoute', 'Et ce train, il va où ?'], ['loup', 'Nulle part. Il fait le tour de la lune, pour que tu te reposes.'], ['harry', 'On te réveille au petit-déjeuner, Maman.']];
