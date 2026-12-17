// L'affaire de la lune disparue : les lieux, les objets, les indices et tout ce qui se dit.
// Rien ne bloque : un mauvais essai fait rire, et Pipou donne un indice quand on le demande.
// Une zone = { id, nom, x, y, w, h (en bas de l'écran : le sol est vers 452), regles }. On joue la première règle qui convient :
//   si : conditions séparées par des espaces (« !piste » : pas encore), avec : l'objet tenu, dit : [[qui, quoi]],
//   fait, indice, prend (objet perdu), donne (objet gagné), va (lieu), ouvre (une énigme).

export const OBJETS = { loupe: 'La loupe', epuisette: 'L\'épuisette', biscuit: 'Un biscuit poilu', cle: 'Une petite clé', lanterne: 'Une lanterne éteinte', luciole: 'Une luciole', lumiere: 'La lanterne allumée', perche: 'Une perche à crochet' };
export const INDICES = {
  paillettes: ['Des paillettes de lune', 'Elles vont du crochet à la porte.'],
  ruban: ['Un bout de ruban rose', 'Il était sous l\'oreiller de Harry.'],
  note: ['Un mot à moitié brûlé', '« …surtout, pas un mot à Ma… »'],
  empreintes: ['De petites bottes dans la farine', 'Elles font le tour de la table. Quatorze fois.'],
  gateau: ['Un four encore tiède', 'Il sent le gâteau, mais le gâteau n\'est pas là.'],
  temoin: ['Le témoignage de Couac', 'Trois ombres. Une barbue, deux qui pouffaient.'],
  plan: ['Un plan dessiné', 'Une lune, des vis, et un gros cœur dans la marge.'],
  peinture: ['Une patte dans la peinture dorée', 'Une grosse patte. Très propre d\'elle.'],
};
export const NOMS = { pipoute: 'Pipoute', loup: 'Pipou', viggo: 'Viggo', harry: 'Harry', couac: 'Couac' };
export const INTRO = [['harry', 'MAMAN ! La lune-veilleuse a disparu !'], ['viggo', 'Celle qui brille au-dessus de nos lits.'], ['loup', 'C\'est grave. J\'ai mis ma casquette.'], ['viggo', 'On est les détectives. Toi, tu es la cheffe.'], ['harry', 'Tiens, la loupe ! Elle est dans ton sac, en bas.'], ['loup', 'Et méfie-toi de tout le monde. Sauf de moi.']];
/** Un objet essayé au mauvais endroit. */
export const REFUS = [['loup', 'Ça ne marche pas. Mais avec quelle élégance !'], ['viggo', 'Bien essayé, Maman.'], ['harry', 'Même moi, j\'aurais pas osé.'], ['loup', 'L\'objet dit non. Je l\'ai entendu.'], ['pipoute', 'Non. Autre chose.']];

const porte = (id, nom, x, va, regles = []) => ({ id, nom, x, y: 190, w: 84, h: 214, sortie: true, regles: [...regles, { va }] });
export const LIEUX = {
  chambre: {
    nom: 'La chambre des loulous', entree: 400, amis: { loup: 338, viggo: 560, harry: 628 },
    zones: [
      { id: 'crochet', nom: 'Le crochet', x: 352, y: 92, w: 96, h: 110, regles: [{ si: '!crochet', fait: 'crochet', dit: [['pipoute', 'Le crochet est vide. Et il se balance encore.'], ['harry', 'C\'est le vent !'], ['viggo', 'La fenêtre est fermée, Harry.'], ['harry', 'Alors c\'est le vent de dedans.']] }, { dit: [['pipoute', 'Plus de lune. Juste un crochet tout triste.']] }] },
      { id: 'paillettes', nom: 'Ça brille', x: 396, y: 408, w: 124, h: 46, regles: [{ si: 'piste', dit: [['pipoute', 'La traînée part vers la porte.']] }, { avec: 'loupe', fait: 'piste', indice: 'paillettes', dit: [['pipoute', 'Des paillettes de lune ! Elles vont vers la porte.'], ['loup', 'Ça peut être n\'importe quelle lune.'], ['viggo', 'On n\'en avait qu\'une, Pipou. Élémentaire, ma chère Maman !']] }, { dit: [['pipoute', 'Ça brille, mais c\'est minuscule.'], ['viggo', 'Prends la loupe dans ton sac, puis touche ici.']] }] },
      { id: 'lit', nom: 'Le lit de Harry', x: 66, y: 302, w: 220, h: 86, regles: [{ si: '!ruban', indice: 'ruban', dit: [['pipoute', 'Un bout de ruban rose, sous l\'oreiller.'], ['harry', 'C\'est… mon ruban de secours.'], ['pipoute', 'De secours pour quoi ?'], ['harry', 'Si un cadeau se sent tout nu.']] }, { dit: [['harry', 'Il n\'y a plus rien sous l\'oreiller ! Enfin, rien de ruban.']] }] },
      { id: 'lithaut', nom: 'Le lit de Viggo', x: 66, y: 178, w: 220, h: 80, regles: [{ dit: [['pipoute', 'Le lit est fait au carré. Très suspect.'], ['viggo', 'Je range toujours avant un mystère.']] }] },
      { id: 'fenetre', nom: 'La fenêtre', x: 496, y: 124, w: 130, h: 150, regles: [{ dit: [['pipoute', 'La vraie lune est toujours là. Ouf.'], ['loup', 'Je l\'ai comptée. Il y en a une.']] }] },
      { id: 'dessin', nom: 'Le dessin', x: 682, y: 140, w: 112, h: 100, regles: [{ dit: [['harry', 'C\'est toi, en cheffe détective. Je t\'ai mis trois loupes.'], ['viggo', 'Et Pipou, c\'est la tache.']] }] },
      { id: 'jouets', nom: 'Le coffre à jouets', x: 658, y: 306, w: 150, h: 98, regles: [{ si: '!epuisette', fait: 'epuisette', donne: 'epuisette', dit: [['pipoute', 'Deux dragons, une chaussette… et une épuisette.'], ['loup', 'Prends-la. On ne sait jamais, si l\'affaire nage.']] }, { dit: [['viggo', 'Le dragon bleu dit qu\'il n\'a rien vu.']] }] },
      porte('versSalon', 'Le salon', 858, 'salon', [{ si: '!piste', dit: [['loup', 'Déjà ? Une cheffe fouille d\'abord la pièce.'], ['viggo', 'Regarde par terre, ça brille.']] }]),
    ],
  },
  salon: {
    nom: 'Le salon', entree: 150, amis: { loup: 800, viggo: 422, harry: 596 },
    zones: [
      porte('versChambre', 'La chambre', 18, 'chambre'),
      { id: 'cheminee', nom: 'La cheminée', x: 138, y: 220, w: 172, h: 184, regles: [{ si: 'note', dit: [['pipoute', '« …surtout, pas un mot à Ma… » Ma quoi ?'], ['harry', 'Ma… rmotte !']] }, { avec: 'loupe', indice: 'note', dit: [['pipoute', 'Un papier brûlé : « …surtout, pas un mot à Ma… »'], ['viggo', 'Ma… demoiselle ?'], ['harry', 'Ma… caroni !'], ['loup', 'Le feu écrit n\'importe quoi.']] }, { dit: [['pipoute', 'Un papier à moitié brûlé. C\'est écrit tout petit.'], ['loup', 'Trop petit. Dommage. On passe.']] }] },
      { id: 'horloge', nom: 'La grande horloge', x: 328, y: 130, w: 78, h: 274, regles: [{ si: '!cle', ouvre: 'horloge' }, { dit: [['pipoute', 'Quatre heures. Il est toujours l\'heure du goûter, ici.']] }] },
      { id: 'fauteuil', nom: 'Le fauteuil de Pipou', x: 436, y: 268, w: 148, h: 136, regles: [{ si: '!biscuit', fait: 'biscuit', donne: 'biscuit', dit: [['pipoute', 'Sous le coussin : des poils roux. Et un biscuit.'], ['loup', 'C\'est ma réserve d\'hiver.'], ['pipoute', 'Je le garde. Comme preuve.'], ['loup', 'Pauvre petit.']] }, { dit: [['loup', 'Tu as déjà tout pris. Il ne me reste que les poils.']] }] },
      { id: 'livres', nom: 'La bibliothèque', x: 610, y: 124, w: 136, h: 280, regles: [{ fait: 'code', dit: [['pipoute', 'Un livre dépasse : « Garder un secret », par Pipou.'], ['pipoute', '« D\'abord la lune, puis le cœur, puis l\'étoile. »'], ['loup', 'C\'est de la poésie. Ça n\'ouvre rien du tout.']] }] },
      { id: 'trappe', nom: 'La trappe du grenier', passe: 'trappe', etiquette: 70, x: 462, y: 84, w: 130, h: 50, regles: [{ si: 'trappe', va: 'grenier' }, { avec: 'perche', prend: 'perche', fait: 'trappe', dit: [['pipoute', 'Je tire… Clac ! Une échelle descend.'], ['harry', 'Oh non. Enfin : oh, oui !'], ['viggo', 'Harry, chut.']] }, { dit: [['pipoute', 'Un anneau, au plafond. Trop haut pour moi.'], ['loup', 'Trop haut pour tout le monde. Oublions ce grenier.'], ['pipoute', 'Qui a parlé d\'un grenier ?']] }] },
      porte('versCuisine', 'La cuisine', 858, 'cuisine'),
    ],
  },
  cuisine: {
    nom: 'La cuisine', entree: 150, amis: { loup: 792, viggo: 700, harry: 404 },
    zones: [
      porte('versSalon2', 'Le salon', 18, 'salon'),
      { id: 'frigo', nom: 'Le frigo', x: 126, y: 150, w: 112, h: 254, regles: [{ fait: 'gouter', dit: [['pipoute', 'Un mot : « Goûter à 4 heures. Pas 3. Pas 3 et demie. »'], ['pipoute', '« Pipou, c\'est pour toi. »'], ['loup', 'Je me suis senti visé.']] }] },
      { id: 'four', nom: 'Le four', x: 256, y: 262, w: 138, h: 142, regles: [{ si: '!gateau', indice: 'gateau', dit: [['pipoute', 'Le four est tiède. Ça sent le gâteau.'], ['viggo', 'C\'est son odeur naturelle.'], ['harry', 'On l\'a appelé Gérard.'], ['pipoute', 'Le four ?'], ['harry', 'Le gât… Le four, oui.']] }, { dit: [['pipoute', 'Au revoir, Gérard.']] }] },
      { id: 'farine', nom: 'La table', x: 430, y: 300, w: 214, h: 104, regles: [{ si: 'empreintes', dit: [['viggo', 'Plein de gens ont des bottes. Plein.']] }, { avec: 'loupe', indice: 'empreintes', dit: [['pipoute', 'De petites bottes dans la farine. Pointure Viggo.'], ['viggo', 'J\'ai des pieds très communs.'], ['loup', 'Passons. Ce n\'est que de la farine. Et des pieds.']] }, { dit: [['pipoute', 'De la farine partout. Et des traces, on dirait.'], ['viggo', 'De très, très loin, on dirait rien du tout.']] }] },
      { id: 'placard', nom: 'Le placard', x: 446, y: 120, w: 196, h: 106, regles: [{ dit: [['pipoute', 'Un balai. Il a l\'air coupable.'], ['loup', 'Enfin quelqu\'un qui le dit !'], ['harry', 'Ça pue, ce placard.']] }] },
      porte('versJardin', 'Le jardin', 858, 'jardin'),
    ],
  },
  jardin: {
    nom: 'Le jardin, la nuit', entree: 140, couac: [452, 262], amis: { loup: 332, viggo: 566, harry: 640 },
    zones: [
      porte('versCuisine2', 'La cuisine', 18, 'cuisine'),
      { id: 'buisson', nom: 'Le buisson', x: 168, y: 296, w: 130, h: 108, regles: [{ si: 'luciole', dit: [['pipoute', 'Le buisson est tout éteint, maintenant.']] }, { avec: 'epuisette', prend: 'epuisette', fait: 'luciole', donne: 'luciole', dit: [['pipoute', 'Hop ! Viens, petite lumière.'], ['harry', 'Elle s\'appelle Ampoule.']] }, { dit: [['pipoute', 'Une luciole ! Elle file entre mes doigts.'], ['viggo', 'Il faudrait un filet. Comme pour les poissons.']] }] },
      { id: 'couac', nom: 'Couac', x: 372, y: 236, w: 160, h: 168, regles: [{ si: 'temoin', dit: [['couac', 'J\'ai tout dit. Le reste est payant.'], ['loup', 'Mon biscuit… Il l\'a mangé devant moi.']] }, { avec: 'biscuit', prend: 'biscuit', indice: 'temoin', donne: 'lanterne', dit: [['couac', 'Un biscuit poilu ! Mon préféré.'], ['couac', 'J\'ai vu trois ombres. Une barbue, deux petites qui pouffaient.'], ['loup', 'Le monde est plein de barbus.'], ['couac', 'Prenez cette lanterne. Elle n\'éclaire pas, c\'est cadeau.']] }, { dit: [['couac', 'J\'ai tout vu. Mais ma mémoire a faim.'], ['pipoute', 'Faim de quoi ?'], ['couac', 'De biscuit. Même poilu. Je ne juge pas.']] }] },
      { id: 'lune', nom: 'La lune', x: 596, y: 84, w: 90, h: 90, regles: [{ dit: [['pipoute', 'Dis, la lune, tu as vu ta petite sœur ?'], ['loup', 'Elle sourit. Elle sait quelque chose.']] }] },
      { id: 'cabane', nom: 'L\'atelier de Pipou', passe: 'cabane', x: 704, y: 200, w: 206, h: 204, regles: [{ si: 'cabane', va: 'atelier' }, { avec: 'cle', prend: 'cle', fait: 'cabane', dit: [['pipoute', 'Clic ! La clé tourne.'], ['loup', 'Ah. C\'est très mal rangé. Vraiment, n\'entre pas.'], ['pipoute', 'J\'entre.']] }, { dit: [['pipoute', 'C\'est fermé à clé.'], ['loup', 'La clé ? Perdue. Dans le temps. Le temps des horloges.'], ['viggo', 'Pipou, tu es nul en secrets.']] }] },
    ],
  },
  atelier: {
    nom: 'L\'atelier de Pipou', entree: 150, amis: { loup: 800, viggo: 566, harry: 140 },
    zones: [
      porte('versJardin2', 'Le jardin', 18, 'jardin'),
      { id: 'plan', nom: 'Le mur', x: 214, y: 124, w: 180, h: 132, regles: [{ si: '!plan', indice: 'plan', dit: [['pipoute', 'Le plan d\'une lune, avec des vis. Et un cœur.'], ['loup', 'C\'est une machine à… laver les cœurs.']] }, { dit: [['pipoute', 'Le cœur est très bien dessiné.'], ['loup', 'Merci. Enfin : ah bon ?']] }] },
      { id: 'etabli', nom: 'L\'établi', x: 190, y: 290, w: 236, h: 114, regles: [{ dit: [['pipoute', 'Des vis, une scie, une tartine.'], ['loup', 'La tartine, c\'est pour caler.']] }] },
      { id: 'pot', nom: 'Le pot de peinture', x: 456, y: 324, w: 84, h: 80, regles: [{ si: 'peinture', dit: [['loup', 'Arrête de regarder ma patte. LA patte.']] }, { indice: 'peinture', dit: [['pipoute', 'De la peinture dorée. Avec une grosse patte dedans.'], ['loup', 'Un ours. Sûrement un ours.'], ['harry', 'Un ours qui sent Pipou !']] }] },
      { id: 'coffre', nom: 'Le coffre à symboles', x: 606, y: 290, w: 144, h: 114, regles: [{ si: '!perche', ouvre: 'coffre' }, { dit: [['pipoute', 'Le coffre est vide. Il reste une miette.'], ['loup', 'Elle est à moi.']] }] },
      { id: 'etagere', nom: 'L\'étagère', x: 606, y: 124, w: 300, h: 110, regles: [{ dit: [['pipoute', 'Douze photos de moi. Dans des cadres tordus.'], ['loup', 'C\'est pour le travail.']] }] },
    ],
  },
  grenier: {
    nom: 'Le grenier', entree: 190, amis: { loup: 500, viggo: 596, harry: 674 },
    zones: [
      { id: 'echelle', nom: 'Redescendre', x: 34, y: 180, w: 96, h: 224, sortie: true, regles: [{ va: 'salon' }] },
      { id: 'noir', nom: 'Il fait noir', x: 150, y: 90, w: 780, h: 250, noir: true, regles: [{ avec: 'lumiere', prend: 'lumiere', fait: 'clair', dit: [['pipoute', 'Vas-y, petite lanterne.'], ['viggo', 'Aaah ! Un fantôme !'], ['pipoute', 'C\'est un drap, Viggo.'], ['loup', 'Scooby-Doo bi dou…'], ['loup', 'Ah non, je suis pas un chien, je suis un loup !'], ['harry', 'Surprise ! Enfin, non. Pas encore.'], ['viggo', 'HARRY.']] }, { dit: [['pipoute', 'On n\'y voit rien du tout.'], ['loup', 'Parfait. Rentrons.'], ['pipoute', 'Il me faut une lanterne allumée.']] }] },
      { id: 'malle', nom: 'La vieille malle', x: 190, y: 310, w: 150, h: 94, regles: [{ dit: [['pipoute', 'Mes vieux chapeaux. Il y a une araignée dans le petit.'], ['loup', 'Elle paye un loyer.']] }] },
      { id: 'drap', nom: 'Le grand drap', x: 426, y: 130, w: 346, h: 274, regles: [{ si: 'ruban empreintes peinture', ouvre: 'accuse' }, { dit: [['loup', 'Rien à voir. C\'est un drap. Il se repose.'], ['viggo', 'Et il te manque des preuves, cheffe.'], ['pipoute', 'C\'est vrai. Je reviens.']] }] },
    ],
  },
};

/** Quand elle touche un des trois détectives. Le tour suit l'ordre. */
export const BAVARDAGES_D = {
  loup: ['Je mène l\'enquête. De loin.', 'Mon nez dit : c\'est pas nous.', 'Ma pipe fait des bulles. C\'est très sérieux.', 'Élémentaire, ma chère Pipoute.', 'Ma casquette me gratte l\'intuition.', 'On se sépare ? Non. Dans les dessins animés, ça finit mal.', 'Tu es belle, en cheffe.'],
  viggo: ['Je note tout. Enfin, je dessine.', 'Moi, je soupçonne le balai.', 'À la fin, on enlève le masque du fantôme. Toujours.', 'Maman, tu es la meilleure détective.', 'Je ne dirai rien. Il n\'y a rien à dire.'],
  harry: ['J\'ai un secret ! Non. J\'ai rien.', 'Élémentaire ! Ça veut dire quoi ?', 'C\'est bientôt la sur… la suite ?', 'J\'ai mis ma casquette sur ma casquette.'],
};
/** Les aides de Pipou, dans l'ordre. La première qui n'est pas faite est dite. Il est d'une grande mauvaise foi. */
export const AIDES = [
  ['crochet', 'Regarde le crochet, au-dessus des lits. Moi, j\'ai rien vu.'],
  ['piste', 'Touche la loupe dans ton sac, puis ce qui brille par terre.'],
  ['ruban', 'Dans la chambre, l\'oreiller de Harry fait une drôle de bosse.'],
  ['epuisette', 'Le coffre à jouets de la chambre. Simple curiosité.'],
  ['biscuit', 'Surtout, ne regarde pas sous le coussin de mon fauteuil.'],
  ['gouter', 'Le frigo porte un mot sur l\'heure du goûter. Très blessant.'],
  ['cle', 'L\'horloge du salon est en panne. Mets-la à l\'heure du goûter.'],
  ['empreintes', 'Dans la cuisine, passe la loupe sur la farine.'],
  ['temoin', 'Au jardin, Couac parle mieux avec un biscuit dans le bec.'],
  ['luciole', 'L\'épuisette attrape aussi les lucioles. Dans le buisson.'],
  ['allumee', 'Dans ton sac, touche la luciole, puis la lanterne.'],
  ['cabane', 'La petite clé ouvre mon atelier. Hélas.'],
  ['peinture', 'Dans l\'atelier, ne regarde pas le pot de peinture.'],
  ['code', 'Un livre dépasse, dans le salon. Je l\'ai écrit moi-même.'],
  ['perche', 'Le coffre de l\'atelier : la lune, le cœur, l\'étoile.'],
  ['trappe', 'La perche attrape l\'anneau, au plafond du salon.'],
  ['clair', 'Le grenier est noir. Montre-lui ta lanterne.'],
  ['', 'Le grand drap du grenier. C\'est fini pour nous.'],
];
export const HORLOGE = { bon: [['pipoute', 'Quatre heures ! Une petite porte s\'ouvre.'], ['pipoute', 'Une clé. Et des miettes.'], ['loup', 'Les miettes, c\'est l\'horloge.']] };
export const COFFRE = { bon: [['pipoute', 'Lune, cœur, étoile… Ouvert ! Une perche à crochet.'], ['loup', 'Mon propre livre m\'a trahi.']] };
/** La confrontation : question, bon suspect, aveux. */
export const ACCUSATIONS = [
  ['Qui cachait le ruban rose ?', 'harry', [['harry', 'C\'est moi ! J\'ai dormi dessus pour le repasser.']]],
  ['Qui a dansé dans la farine, en petites bottes ?', 'viggo', [['viggo', 'Je goûtais juste la pâte. Quatorze fois.']]],
  ['Qui a trempé sa patte dans la peinture dorée ?', 'loup', [['loup', 'Un ours… Bon. C\'est moi. L\'ours, c\'est moi.']]],
];
export const FAUX = { harry: ['harry', 'Pas moi ! Pas cette fois !'], viggo: ['viggo', 'Je plaide non coupable. Pour celle-là.'], loup: ['loup', 'Moi ? Oh. Non, pas là. Continue.'], couac: ['couac', 'Couac ! J\'étais au biscuit.'] };
export const DEBUT_ACCUSE = [['loup', 'Rien à voir ! C\'est un drap. Il se repose.'], ['pipoute', 'Détectives, personne ne sort. J\'ai tout compris.'], ['harry', 'Oh oh.']];
export const AVANT_DRAP = [['pipoute', 'Mes trois détectives sont… mes trois voleurs.'], ['viggo', 'Tu as arrêté tout le monde, Maman.'], ['loup', 'Et on aurait réussi, sans cette fichue cheffe détective !'], ['harry', 'Élémentaire, ma chère Maman !'], ['loup', 'On peut baisser le drap ?'], ['harry', 'Trois, deux… SURPRISE !']];
export const FIN = [['loup', 'La petite lune ne s\'allumait plus. On l\'a réparée en secret.'], ['viggo', 'Parce que d\'habitude, c\'est toi qui rallumes tout.'], ['harry', 'Et elle, c\'est Gérard. Au chocolat !'], ['pipoute', 'Vous êtes les pires voleurs du monde.'], ['loup', 'Et toi, la plus aimée des détectives.'], ['harry', 'On t\'aime, Maman ! Affaire classée !']];
