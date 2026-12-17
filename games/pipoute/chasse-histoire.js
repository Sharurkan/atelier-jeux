// La chasse au trésor des loulous : lieux, objets, carte pleine de fautes (exprès), et tout ce qui se dit.
// Même format de zones que enquete-histoire.js. Les six pièces en chocolat sont facultatives.

export const OBJETS = { couverture: 'La couverture', chaussette: 'La chaussette géante', chapeau: 'Le chapeau de paille', arrosoir: 'L\'arrosoir vide', plein: 'L\'arrosoir plein', carotte: 'La carotte géante', pelle: 'La pelle tordue' };
export const PIECES = { p1: 1, p2: 1, p3: 1, p4: 1, p5: 1, p6: 1 };
/** Les étapes de la carte : [ce qui la termine, le texte des loulous, avec leurs fautes]. */
export const CARTE = [
  ['e1', 'Va voir la boite o letres. Elle manje du papié.'],
  ['e2', 'Le monsieur du potajé a perdu son chapo. Il a froi o crane.'],
  ['e3', 'Dans la foré, fé toc toc toc a l\'arbre. 3 foi. PAS 4.'],
  ['bateau', 'Prené le bato du canar. Il dit non mé en vré c oui.'],
  ['e5', 'Creuze sous le X. Pas sous le palmié. Pas a coté du crabe.'],
  ['revele', 'Le mo de passe, c le mo que Harry di le plusse.'],
];
export const INTRO = [['harry', 'Maman ! On a caché un trésor !'], ['viggo', 'Et on a dessiné la carte. Sans l\'aide de personne.'], ['loup', 'Ça se voit.'], ['harry', 'Touche « La carte », en bas. C\'est très bien écrit.'], ['viggo', 'Il y a aussi six pièces en chocolat cachées partout.'], ['loup', 'À l\'abordage, capitaine ! Moi, je garde le goûter.']];
export const REFUS = [['loup', 'Non. Mais un vrai pirate essaie tout.'], ['harry', 'Raté ! Encore !'], ['viggo', 'C\'est pas sur la carte, ça, Maman.'], ['loup', 'Mille sabords. Voilà, c\'est tout ce que je sais dire.'], ['pipoute', 'Hum. Non.']];

const passage = (id, nom, x, va) => ({ id, nom, x, y: 236, w: 84, h: 168, sortie: true, regles: [{ va }] });
const piece = (id, x, y, qui, quoi) => ({ id, nom: 'Une pièce', x: x - 17, y: y - 17, w: 34, h: 34, cache: true, si: `!${id}`, regles: [{ indice: id, dit: [[qui, quoi]] }] });
export const LIEUX = {
  jardin: {
    nom: 'Le jardin', entree: 320, amis: { loup: 128, viggo: 258, harry: 516 },
    zones: [
      passage('versMare', 'La mare', 14, 'mare'),
      { id: 'boite', nom: 'La boîte aux lettres', x: 166, y: 262, w: 62, h: 142, regles: [{ si: '!e1', fait: 'e1', bravo: true, dit: [['pipoute', 'La boîte a mâché le papier. Mais on lit encore.'], ['viggo', 'C\'est l\'indice suivant ! Il est sur la carte, maintenant.'], ['harry', 'Viggo a écrit. Moi, j\'ai fait les fautes.']] }, { dit: [['pipoute', 'Elle a encore faim.'], ['loup', 'J\'y ai mis une facture. Bon appétit.']] }] },
      { id: 'linge', nom: 'La couverture', x: 282, y: 196, w: 112, h: 120, si: '!couverture', regles: [{ si: 'e1', fait: 'couverture', donne: 'couverture', dit: [['pipoute', 'Une couverture toute douce, et presque sèche.'], ['loup', 'Oh. Elle ferait un bel oreiller. Je dis ça…']] }, { dit: [['pipoute', 'La couverture sèche. Je la laisse tranquille.']] }] },
      { id: 'chaussette', nom: 'La chaussette géante', x: 412, y: 196, w: 62, h: 116, si: '!chaussette', regles: [{ fait: 'chaussette', donne: 'chaussette', dit: [['pipoute', 'Elle sort de la lessive, cette chaussette ?'], ['loup', 'Trois fois. Elle résiste.'], ['harry', 'Ça pue le courage !']] }] },
      { id: 'niche', nom: 'Le pavillon de Pipou', x: 560, y: 250, w: 140, h: 154, regles: [{ si: 'chapeau', dit: [['pipoute', 'Tu dors dans une niche ?'], ['loup', 'Un pavillon. C\'est écrit dessus.']] }, { avec: 'couverture', prend: 'couverture', fait: 'chapeau', donne: 'chapeau', dit: [['loup', 'Ma nouvelle couverture ! Marché conclu.'], ['pipoute', 'Et moi, j\'ai le chapeau.']] }, { si: 'e1', dit: [['pipoute', 'Il y a un chapeau de paille, au fond.'], ['loup', 'C\'est mon oreiller. Je l\'échange contre du doux.']] }, { dit: [['pipoute', 'Une niche. Avec ton nom dessus.'], ['loup', 'Pa-vi-llon. Je suis pas un chien, je suis un loup.']] }] },
      { id: 'arrosoir', nom: 'L\'arrosoir', x: 712, y: 338, w: 66, h: 66, si: '!arrosoir', regles: [{ fait: 'arrosoir', donne: 'arrosoir', dit: [['pipoute', 'Un arrosoir. Vide.'], ['viggo', 'Harry a voulu faire pousser un caillou.'], ['harry', 'Il a grandi un peu !']] }] },
      piece('p1', 838, 168, 'harry', 'Trouvée ! L\'oiseau la couvait.'),
      { id: 'arbre', nom: 'L\'arbre', x: 780, y: 100, w: 88, h: 130, regles: [{ dit: [['pipoute', 'Un nid. Avec un oiseau très occupé.'], ['viggo', 'Regarde bien ce qu\'il couve…']] }] },
      passage('versPotager', 'Le potager', 864, 'potager'),
    ],
  },
  potager: {
    nom: 'Le potager', entree: 150, amis: { loup: 372, viggo: 580, harry: 806 },
    zones: [
      passage('versJardin', 'Le jardin', 14, 'jardin'),
      { id: 'epouvantail', nom: 'Le monsieur du potager', x: 176, y: 130, w: 160, h: 250, regles: [{ si: 'e2', dit: [['pipoute', 'Il a l\'air content.'], ['loup', 'Il me regarde. Il ne cligne jamais.']] }, { avec: 'chapeau', prend: 'chapeau', fait: 'e2', bravo: true, dit: [['pipoute', 'Voilà, monsieur. Très élégant.'], ['harry', 'Il a dit merci ! Tout doucement.'], ['viggo', 'Et la carte a un nouvel indice.']] }, { dit: [['pipoute', 'Un épouvantail tout nu de la tête.'], ['viggo', 'Il s\'appelle Monsieur Paille. Il n\'a plus de chapeau.'], ['loup', 'Aucune idée de qui dort dessus.']] }] },
      { id: 'carottes', nom: 'Les carottes', x: 412, y: 326, w: 140, h: 78, si: '!carotte', regles: [{ avec: 'plein', prend: 'plein', fait: 'carotte', donne: 'carotte', dit: [['pipoute', 'Bois, petite carotte… Oh !'], ['viggo', 'Elle est plus grande que Harry !'], ['harry', 'MÊME PAS VRAI. Juste pareille.']] }, { dit: [['pipoute', 'Une carotte minuscule. La terre est toute sèche.'], ['viggo', 'Il lui faut de l\'eau, capitaine.']] }] },
      { id: 'citrouilles', nom: 'Les citrouilles', x: 606, y: 318, w: 104, h: 86, regles: [{ dit: [['pipoute', 'Trois citrouilles. Dont une qui ressemble à Pipou.'], ['loup', 'La plus belle, j\'imagine.']] }] },
      piece('p2', 690, 312, 'loup', 'Du chocolat sur une citrouille. Quel beau pays.'),
      { id: 'pelle', nom: 'La pelle', x: 726, y: 230, w: 46, h: 174, si: '!pelle', regles: [{ fait: 'pelle', donne: 'pelle', dit: [['pipoute', 'Une pelle toute tordue.'], ['loup', 'J\'ai voulu creuser une piscine. Le sol n\'était pas d\'accord.']] }] },
      passage('versForet', 'La forêt', 864, 'foret'),
    ],
  },
  foret: {
    nom: 'La forêt', entree: 150, amis: { loup: 146, viggo: 336, harry: 826 },
    zones: [
      passage('versPotager2', 'Le potager', 14, 'potager'),
      { id: 'champis', nom: 'Les champignons', x: 196, y: 318, w: 106, h: 86, regles: [{ dit: [['pipoute', 'Des champignons à pois.'], ['harry', 'J\'en ai léché un. Il avait goût de chaussure.']] }] },
      piece('p3', 286, 388, 'viggo', 'Sous les champignons ! Je l\'avais oubliée, celle-là.'),
      { id: 'poney', nom: 'Crumble', x: 560, y: 286, w: 170, h: 118, si: '!poney', regles: [{ avec: 'carotte', prend: 'carotte', fait: 'poney', bravo: true, dit: [['pipoute', 'Tiens, Crumble. Elle est presque aussi longue que toi.'], ['viggo', 'Il se lève ! Il se lève !'], ['loup', 'Pour une carotte, moi aussi je me lèverais. Non, en fait, non.']] }, { dit: [['pipoute', 'Crumble fait la sieste, juste devant l\'arbre.'], ['harry', 'Il bougera pas. Sauf pour un truc orange et long.'], ['loup', 'Ne me regardez pas comme ça.']] }] },
      { id: 'poney2', nom: 'Crumble', x: 380, y: 290, w: 120, h: 114, si: 'poney', regles: [{ dit: [['pipoute', 'Il mâche avec beaucoup de sérieux.']] }] },
      { id: 'arbre3', nom: 'L\'arbre qui a une bouche', x: 560, y: 110, w: 170, h: 290, regles: [{ si: 'e3', dit: [['pipoute', 'L\'arbre sourit. Il a rendu son papier.']] }, { si: '!e2', dit: [['pipoute', 'Cet arbre a une bouche.'], ['loup', 'Et il n\'a toujours pas dit bonjour.']] }, { si: '!poney', dit: [['pipoute', 'Je ne peux pas frapper, Crumble est couché devant.']] }, { ouvre: 'toc' }] },
      { id: 'hulotte', nom: 'Hulotte', x: 752, y: 130, w: 90, h: 110, regles: [{ dit: [['pipoute', 'Bonjour, Hulotte. Tu as vu un trésor ?'], ['viggo', 'Elle dort. On lui a dit que c\'était un secret.']] }] },
      piece('p4', 868, 222, 'harry', 'Celle-là, j\'ai dû monter sur Pipou !'),
    ],
  },
  mare: {
    nom: 'La mare', entree: 830, couac: [446, 238], amis: { loup: 800, viggo: 116, harry: 706 },
    zones: [
      { id: 'eau', nom: 'L\'eau de la mare', x: 168, y: 338, w: 160, h: 66, regles: [{ avec: 'arrosoir', prend: 'arrosoir', fait: 'plein', donne: 'plein', dit: [['pipoute', 'Glou, glou, glou. Plein !'], ['loup', 'Il y avait un têtard. Je lui ai dit de sortir.']] }, { dit: [['pipoute', 'L\'eau est fraîche. Je vois mes pirates dedans.']] }] },
      { id: 'radeau', nom: 'Le bateau de Couac', nomPasse: 'L\'île au trésor', passe: 'bateau', x: 356, y: 236, w: 190, h: 168, regles: [{ si: 'bateau', va: 'ile' }, { si: '!e3', dit: [['couac', 'Mon bateau n\'est pas à louer. Ni à regarder.'], ['viggo', 'Plus tard, Maman. C\'est pas encore son indice.']] }, { si: '!compliment', ouvre: 'compliment' }, { avec: 'chaussette', prend: 'chaussette', fait: 'bateau', bravo: true, dit: [['pipoute', 'La chaussette bouche le trou. Parfait.'], ['couac', 'Même l\'eau n\'ose plus approcher.'], ['harry', 'On peut aller sur l\'île, capitaine !']] }, { dit: [['couac', 'Montez. Il y a juste un petit trou.'], ['loup', 'Je vois un poisson dans le bateau.'], ['viggo', 'Il faut le boucher avec un truc gros. Et costaud.']] }] },
      { id: 'grenouille', nom: 'La grenouille', x: 576, y: 340, w: 84, h: 62, regles: [{ dit: [['pipoute', 'Si je t\'embrasse, tu deviens un prince ?'], ['loup', 'Elle dit non. Moi, par contre, je suis libre.']] }] },
      piece('p5', 752, 300, 'viggo', 'Dans les roseaux ! Tu as des yeux de pirate.'),
      passage('versJardin2', 'Le jardin', 864, 'jardin'),
    ],
  },
  ile: {
    nom: 'L\'île au trésor', entree: 150, amis: { loup: 386, viggo: 612, harry: 862 },
    zones: [
      { id: 'retour', nom: 'Le bateau', x: 10, y: 300, w: 116, h: 110, sortie: true, regles: [{ va: 'mare' }] },
      { id: 'palmier', nom: 'Le palmier', x: 196, y: 110, w: 170, h: 250, regles: [{ dit: [['pipoute', 'Un palmier en carton.'], ['viggo', 'Trois rouleaux de peinture verte. Et un peu de Harry.']] }] },
      { id: 'x1', nom: 'Le X du palmier', x: 226, y: 396, w: 88, h: 52, regles: [{ avec: 'pelle', fait: 'os', dit: [['pipoute', 'Un os !'], ['viggo', 'Pipou… Tu enterres des os ?'], ['loup', 'C\'est de famille. Ça reste entre nous.']] }, { dit: [['pipoute', 'Un grand X. Il me faudrait de quoi creuser.']] }] },
      { id: 'x2', nom: 'Le X du milieu', x: 456, y: 350, w: 92, h: 98, regles: [{ si: 'e5', ouvre: 'mot' }, { avec: 'pelle', fait: 'e5', bravo: true, dit: [['pipoute', 'Toc ! J\'ai touché quelque chose.'], ['harry', 'C\'EST LE COFFRE ! Enfin, je crois. Je sais pas.'], ['viggo', 'Il y a un mot de passe. Regarde la carte.']] }, { dit: [['pipoute', 'Encore un X. Il me faudrait de quoi creuser.']] }] },
      { id: 'x3', nom: 'Le X du crabe', x: 686, y: 396, w: 118, h: 52, regles: [{ avec: 'pelle', fait: 'crabe', dit: [['pipoute', 'Rien. Juste un crabe très vexé.'], ['harry', 'C\'est écrit sur la carte ! Pas à côté du crabe !'], ['loup', 'Il a pincé ma dignité.']] }, { dit: [['pipoute', 'Un X, et un crabe qui monte la garde.']] }] },
      piece('p6', 912, 352, 'loup', 'Celle-là, je l\'avais reniflée. Je la laissais. Par galanterie.'),
    ],
  },
};

export const BAVARDAGES = {
  loup: ['À bâbord ! C\'est de quel côté, bâbord ?', 'J\'ai deux yeux, sous le cache. C\'est pour le style.', 'Je suis le perroquet de l\'équipe. Coco.', 'Mon trésor à moi, il porte un chapeau de capitaine.', 'On mange à quelle heure, sur ce bateau ?', 'Tu es la plus jolie pirate des sept mares.'],
  viggo: ['La carte est à l\'échelle. Une grande échelle.', 'Maman, tu es une super capitaine.', 'J\'ai mis trois X. C\'est plus sûr.', 'Je peux rien dire. J\'ai juré sur mon Spitolet.'],
  harry: ['Le trésor, il est trop beau. Oups.', 'Je suis le pirate Barbe-Harry !', 'C\'est moi qui a dessiné le crabe.', 'Maman, j\'ai un caillou dans ma botte. Il s\'appelle Paul.'],
};
export const AIDES = [
  ['e1', 'La carte parle de la boîte aux lettres. Elle est juste là, dans le jardin.'],
  ['couverture', 'Sur le fil à linge, il y a une couverture très, très douce.'],
  ['chapeau', 'Donne-moi la couverture, dans mon pavillon. J\'ai de quoi échanger.'],
  ['e2', 'Monsieur Paille, au potager, a froid au crâne. Rends-lui son chapeau.'],
  ['arrosoir', 'L\'arrosoir du jardin s\'ennuie. Prends-le.'],
  ['plein', 'L\'arrosoir se remplit à la mare.'],
  ['carotte', 'Au potager, il y a une carotte qui a soif.'],
  ['poney', 'Dans la forêt, Crumble se lèvera pour une carotte géante.'],
  ['e3', 'Frappe à l\'arbre trois fois, puis attends. Trois. J\'ai compté sur mes pattes.'],
  ['compliment', 'À la mare, Couac veut un compliment. Parle de son regard.'],
  ['chaussette', 'Ma chaussette, sur le fil à linge, peut boucher n\'importe quoi.'],
  ['bateau', 'La chaussette, dans le trou du bateau. Adieu, petite.'],
  ['pelle', 'Il y a une pelle tordue au potager. Ne demande pas pourquoi.'],
  ['e5', 'Sur l\'île, avec la pelle. Pas le palmier, pas le crabe. Reste le milieu.'],
  ['', 'Le mot que Harry dit le plus ? Il commence par « Ma » et finit par « man ».'],
];
export const TOC = {
  bon: [['pipoute', 'Toc, toc, toc… L\'arbre ouvre la bouche !'], ['pipoute', 'Il y avait un papier. Un peu mâché, lui aussi.'], ['viggo', 'Un nouvel indice sur la carte, capitaine !']],
  trop: [['harry', 'PAS QUATRE ! C\'est marqué pas quatre !'], ['loup', 'L\'arbre a soupiré. Je l\'ai entendu.']],
  peu: [['loup', 'Il croit que c\'est un pic-vert. Il en faut trois.']],
};
export const COMPLIMENT = [
  ['Quel beau plumage !', [['couac', 'C\'est de la mousse. Ça pousse tout seul.']]],
  ['Vous sentez bon.', [['couac', 'Menteuse. Continuez.'], ['couac', 'Enfin, non. Autre chose.']]],
  ['Vous êtes un canard ?', [['couac', 'C\'est une question, ça. Et une bonne.']]],
  ['Votre regard voit tout.', []],
];
export const COMPLIMENT_BON = [['couac', 'Enfin quelqu\'un qui me voit. Moi aussi, je vous vois.'], ['couac', 'Deux fois. Une avec chaque œil.'], ['couac', 'Prenez le bateau. Il a juste un petit trou.'], ['viggo', 'Petit comment ?'], ['couac', 'Comme une grosse chaussette.']];
export const MOT = [
  ['Caca', [['harry', 'HAHAHAHA ! Maman a dit caca !'], ['harry', 'Non. Mais presque.']]],
  ['Biscuit', [['loup', 'Ça, c\'est MON mot. Pas touche.']]],
  ['Encore', [['viggo', 'Ça, c\'est le soir. « Encore une histoire ! »']]],
  ['Maman', []],
];
export const AVANT_FIN = [['pipoute', '« Maman ». Clic !'], ['viggo', 'Il le dit cent fois par jour. J\'ai compté.'], ['harry', 'Même pas vrai. Maman ! Maman, dis-lui !'], ['viggo', 'Cent deux.']];
export const FIN = [['pipoute', 'Un… miroir ?'], ['harry', 'Oui ! Regarde dedans !'], ['pipoute', 'Je ne vois que moi.'], ['viggo', 'Ben oui. C\'est toi, le trésor.'], ['loup', 'Même les jours où tu ne le vois pas, nous, on le voit.'], ['harry', 'Et on te partage pas avec les autres pirates !']];
export const FIN_PIECES = [['viggo', 'Et tu as trouvé les six pièces en chocolat !'], ['loup', 'J\'en goûte une. Pour vérifier. Deux. Pour être sûr.']];
