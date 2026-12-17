// « Pipou est coincé » : il est enfermé dans la salle de bain et donne des ordres à travers la porte.
// Même format de zones que enquete-histoire.js.

export const OBJETS = { biscuit: 'Un biscuit d\'urgence', savon: 'Un savon glissant', tournevis: 'Le tournevis', tabouret: 'Le tabouret' };
/** Les conseils de Pipou : facultatifs, à collectionner en lui parlant. */
export const CONSEILS = { c1: 'Pousse, mais avec le cœur.', c2: 'Demande gentiment à la porte.', c3: 'Dis « Sésame ». Ou « cacahuète ».', c4: 'Essaie de passer par le trou de la serrure.', c5: 'Attends que la porte grandisse.' };
export const INTRO = [['loup', 'Pipoute ? Petite question. Rien de grave.'], ['loup', 'La poignée de la salle de bain est dans ma patte.'], ['harry', 'PIPOU EST COINCÉ !'], ['loup', 'Non. C\'est vous qui êtes coincés dehors.'], ['viggo', 'On va te sauver. Maman est la cheffe des sauvetages.'], ['loup', 'Parfait. Moi, je donne les ordres.']];
export const REFUS = [['loup', 'Je ne vois rien, mais je dirais non.'], ['viggo', 'Ça n\'ouvre pas les portes, ça.'], ['harry', 'Essaie encore plus fort !'], ['loup', 'Excellente idée. Mauvais résultat.'], ['pipoute', 'Non. Autre chose.']];

const porte = (id, nom, x, va) => ({ id, nom, x, y: 190, w: 84, h: 214, sortie: true, regles: [{ va }] });
const conseil = (id, si, lignes) => ({ si: `${si} !${id}`, indice: id, dit: lignes });
const LOIN = { loup: [74, 232] }; // sa voix arrive du couloir
export const LIEUX = {
  couloir: {
    nom: 'Le couloir', entree: 360, voix: { loup: [486, 196] }, amis: { viggo: 686, harry: 300 },
    zones: [
      porte('versBuanderie', 'La buanderie', 18, 'buanderie'),
      { id: 'porte', nom: 'La porte', x: 424, y: 256, w: 124, h: 104, regles: [
        { si: 'tirer', dit: [['pipoute', 'Sur la porte, c\'est écrit « TIRER ».'], ['loup', 'Tirer quoi ?'], ['pipoute', 'La porte, Pipou.'], ['loup', 'Ah. Donc, la pousser pendant deux heures, c\'était…'], ['viggo', 'Du sport.'], ['harry', 'Je tire ! Un, deux, trois !']], suite: 'ouvert' },
        conseil('c1', '!savon', [['pipoute', 'Elle ne bouge pas.'], ['loup', 'Conseil numéro un : pousse, mais avec le cœur.']]),
        conseil('c2', 'savon', [['pipoute', 'Toujours rien.'], ['loup', 'Conseil numéro deux : demande gentiment à la porte.'], ['harry', 'S\'il te plaît, la porte ? … Elle boude.']]),
        conseil('c3', 'savon', [['loup', 'Conseil numéro trois : dis « Sésame ». Ou « cacahuète ».'], ['viggo', 'Cacahuète ? … Ça donne juste faim.']]),
        conseil('c4', 'boitier', [['loup', 'Conseil numéro quatre : passe par le trou de la serrure.'], ['pipoute', 'Après toi.']]),
        conseil('c5', 'eau', [['loup', 'Conseil numéro cinq : attends que la porte grandisse.'], ['viggo', 'Les portes, ça grandit pas, Pipou.'], ['loup', 'Tu as essayé ?']]),
        { dit: [['loup', 'Je pousse ! Vous poussez aussi ?'], ['viggo', 'Alors c\'est normal que rien ne bouge.']] },
      ] },
      { id: 'serviette', nom: 'La serviette', x: 440, y: 160, w: 92, h: 88, si: '!tirer', regles: [
        { si: 'eau', avec: 'tabouret', prend: 'tabouret', fait: 'tirer', bravo: true, dit: [['pipoute', 'J\'enlève cette serviette toute mouillée…'], ['pipoute', 'Oh. Il y a un mot écrit, dessous.'], ['viggo', 'Oh non.'], ['harry', 'Oh si !']] },
        { si: 'eau', dit: [['pipoute', 'La serviette cache quelque chose. Elle est trop haute.'], ['loup', 'Fais-toi plus grande. Moi, ça m\'arrive.'], ['viggo', 'Ou monte sur quelque chose, Maman.']] },
        { dit: [['pipoute', 'Une serviette accrochée en haut de la porte.'], ['loup', 'N\'y touche pas, elle sèche. C\'est la seule chose qui marche ici.']] },
      ] },
      { id: 'dessous', nom: 'Sous la porte', x: 430, y: 364, w: 112, h: 44, regles: [
        { si: '!savon', avec: 'biscuit', prend: 'biscuit', fait: 'savon', donne: 'savon', dit: [['loup', 'Scrontch. Mmh. Je revis.'], ['loup', 'En échange, voici mon savon. Il m\'échappe depuis ce matin.']] },
        { si: '!savon', dit: [['pipoute', 'On peut glisser des choses sous la porte.'], ['loup', 'J\'ai faim. Un objet contre un objet, c\'est la loi des prisonniers.']] },
        { si: 'boitier !eau', dit: [['pipoute', 'De la mousse sort de sous la porte !'], ['loup', 'Petite question. Un bain, ça s\'arrête tout seul ?'], ['harry', 'Oh. C\'est moi qui a joué avec les tuyaux.']] },
        { dit: [['pipoute', 'Je vois une patte. Elle me fait coucou.']] },
      ] },
      { id: 'boitier', nom: 'La boîte de Viggo', x: 566, y: 226, w: 80, h: 92, regles: [
        { si: 'boitier', dit: [['viggo', 'Ma sécurité est coupée. On est en danger, maintenant.'], ['loup', 'J\'étais déjà enfermé, je te rappelle.']] },
        { si: 'visse', ouvre: 'code' },
        { avec: 'tournevis', prend: 'tournevis', fait: 'visse', bravo: true, dit: [['pipoute', 'Et quatre vis de moins.'], ['viggo', 'Il reste le code secret. C\'est mes chaussettes, dans l\'ordre du fil.'], ['loup', 'Ce n\'est plus très secret.']] },
        { dit: [['pipoute', '« SÉQURITÉ. Fabriqué par Viggo. » Il y a quatre vis.'], ['viggo', 'C\'est contre les voleurs de bain.'], ['loup', 'Ça marche très, très bien.']] },
      ] },
      { id: 'cadre', nom: 'Le cadre', x: 186, y: 126, w: 124, h: 112, regles: [{ dit: [['pipoute', 'Notre photo de vacances. Pipou y est flou.'], ['loup', 'Je courais. Il y avait une guêpe.']] }] },
      { id: 'plante', nom: 'La plante', x: 736, y: 262, w: 88, h: 142, regles: [{ dit: [['pipoute', 'Elle a encore grandi.'], ['harry', 'Je lui donne ma soupe. Chut.']] }] },
      porte('versChambre', 'La chambre', 858, 'chambre'),
    ],
  },
  buanderie: {
    nom: 'La buanderie', entree: 800, voix: { loup: [886, 196] }, amis: { viggo: 300, harry: 806 },
    zones: [
      { id: 'machine', nom: 'La machine à laver', x: 112, y: 264, w: 146, h: 140, regles: [{ dit: [['pipoute', 'La machine tourne. Il y a une seule chaussette dedans.'], ['harry', 'Elle voulait être toute seule.']] }] },
      { id: 'fil', nom: 'Les chaussettes de Viggo', x: 208, y: 116, w: 330, h: 110, regles: [{ fait: 'fil', dit: [['pipoute', 'Quatre chaussettes sur le fil : jaune, verte, rouge, bleue.'], ['viggo', 'Toujours dans cet ordre. C\'est de l\'art.']] }] },
      { id: 'tiroir', nom: 'Le tiroir coincé', x: 352, y: 300, w: 150, h: 104, regles: [
        { si: 'tournevis', dit: [['pipoute', 'Il glisse tout seul, maintenant. Et il sent la rose.']] },
        { avec: 'savon', prend: 'savon', fait: 'tournevis', donne: 'tournevis', dit: [['pipoute', 'Un peu de savon sur le côté… et hop !'], ['viggo', 'Le tournevis ! On l\'avait perdu à Noël.']] },
        { dit: [['pipoute', 'Ce tiroir est complètement coincé.'], ['loup', 'Je compatis.'], ['viggo', 'Il faudrait un truc qui glisse.']] },
      ] },
      { id: 'tuyaux', nom: 'Les tuyaux', x: 548, y: 220, w: 226, h: 184, regles: [
        { si: 'eau', dit: [['pipoute', 'Ça coule du bon côté. Bravo à nous.']] }, { si: 'boitier', ouvre: 'tuyaux' },
        { dit: [['pipoute', 'Ces tuyaux vont dans tous les sens.'], ['harry', 'C\'est comme ça que c\'est beau.']] },
      ] },
      porte('versCouloir', 'Le couloir', 858, 'couloir'),
    ],
  },
  chambre: {
    nom: 'La grande chambre', entree: 150, voix: LOIN, amis: { viggo: 272, harry: 598 },
    zones: [
      porte('versCouloir2', 'Le couloir', 18, 'couloir'),
      { id: 'lit', nom: 'Le grand lit', x: 196, y: 226, w: 300, h: 178, regles: [{ dit: [['pipoute', 'Le côté de Pipou : des poils. Mon côté : des poils.'], ['loup', 'Je suis généreux.']] }] },
      { id: 'table', nom: 'La table de nuit', x: 508, y: 290, w: 96, h: 114, regles: [{ si: '!biscuit', fait: 'biscuit', donne: 'biscuit', dit: [['pipoute', 'Un biscuit dans le tiroir, avec un mot : « En cas d\'urgence ».'], ['viggo', 'C\'est une urgence, là.'], ['loup', 'J\'ai entendu « biscuit ».']] }, { dit: [['pipoute', 'Il reste le mot, et beaucoup de miettes.']] }] },
      { id: 'fenetreB', nom: 'La fenêtre', x: 560, y: 110, w: 130, h: 140, regles: [{ dit: [['pipoute', 'La lune attend que ça se termine. Elle a pris du pop-corn.']] }] },
      { id: 'tabouret', nom: 'Le tabouret', x: 690, y: 320, w: 80, h: 84, si: '!tabouret', regles: [{ fait: 'tabouret', donne: 'tabouret', dit: [['pipoute', 'Un tabouret. Ça peut servir à être grande.'], ['harry', 'C\'est mon cheval ! Mais je te le prête.']] }] },
      { id: 'armoire', nom: 'L\'armoire', x: 790, y: 150, w: 140, h: 254, regles: [{ dit: [['pipoute', 'Mes robes à gauche. Les chemises de Pipou à gauche aussi, par terre.'], ['loup', 'C\'est un système.']] }] },
    ],
  },
  bain: { nom: 'La salle de bain', entree: 300, amis: { viggo: 770, harry: 850 }, zones: [] },
};
export const BAVARDAGES = {
  viggo: ['Il est enfermé depuis le goûter. C\'est long, sans goûter.', 'Ma boîte, elle sert à rien. Mais elle clignote !', 'On pourrait le garder là, il est sage.', 'Maman, tu es la reine des sauvetages.'],
  harry: ['PIPOU ! TU ES TOUJOURS LÀ ?', 'J\'ai glissé un dessin sous la porte. Il l\'a mangé.', 'J\'ai rien cassé. Pas tout.', 'Si la porte s\'ouvre jamais, j\'ai son dessert ?'],
};
export const AIDES = [
  ['biscuit', 'Je meurs de faim. Ma table de nuit, dans la chambre. Fais vite.'],
  ['savon', 'Glisse-moi le biscuit sous la porte. Je te donnerai ce que j\'ai.'],
  ['tournevis', 'Le savon, ça fait glisser les tiroirs. Enfin, moi, ça me fait tomber.'],
  ['visse', 'La boîte de Viggo a quatre vis. Le tournevis devrait lui plaire.'],
  ['boitier', 'Le code, c\'est les chaussettes du fil : jaune, verte, rouge, bleue.'],
  ['eau', 'Dans la buanderie, tourne les tuyaux jusqu\'au bout. Je flotte un peu.'],
  ['tabouret', 'Il y a un tabouret dans la chambre. Je dis ça, je ne dis rien.'],
  ['tirer', 'Ne touche surtout pas à la serviette. Même avec un tabouret.'],
  ['', 'La porte. Essaie encore la porte. Dans l\'autre sens, pour voir.'],
];
export const CODE_BON = [['viggo', 'Bip ! Sécurité coupée.'], ['loup', 'La porte ne s\'ouvre toujours pas. Par contre, il y a de la mousse.'], ['harry', 'Beaucoup ?'], ['loup', 'Je ne vois plus mes pattes.']];
export const CODE_FAUX = [[['viggo', 'Pouêt. C\'est pas le bon ordre.']], [['loup', 'J\'entends que c\'est faux.']], [['harry', 'Moi j\'aurais dit tout en même temps !']]];
export const EAU_BONNE = [['pipoute', 'Voilà ! L\'eau repart dans le bon tuyau.'], ['loup', 'La mousse s\'arrête à mon menton. Elle me va bien.'], ['harry', 'Et la serviette de la porte est toute mouillée, maintenant.']];
export const FIN = [['pipoute', 'Pipou… c\'est quoi, tout ça ?'], ['loup', 'Un bain. Avec des bougies, et des pétales.'], ['loup', 'Il est pour toi. Je voulais que ce soit une surprise.'], ['viggo', 'Nous, on devait garder la porte.'], ['harry', 'On l\'a trop bien gardée.'], ['loup', 'Prends ton temps. Je m\'occupe de tout. Enfin, des loulous.'], ['harry', 'Repose-toi, Maman. On fera pas de bruit. Pas trop.']];
