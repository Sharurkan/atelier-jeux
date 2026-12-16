// Les 15 lunes sœurs (14 ici, celle de la mer dans mer.js) : couleurs de leur monde, caractère, histoire. Ensuite, des bébés lunes sans fin.
// ciel : haut, milieu, bas. feuille : base, ombre, clair. [qui, texte] : 'pipoute' | 'loup' | 'lune' (la lune du monde) | 'blanche'
import { evenement, sorte } from './economie.js';
import { MER } from './mer.js';
import { NOEL } from './noel.js';

const MONDES = [
  { nom: 'Blanche', lune: ['#fff3dc', '#f3dfba'], deco: null, feuille: ['#6fa86a', '#447a5c', '#a4cf80'], ciel: [[18, 22, 56], [38, 42, 92], [84, 78, 130]], mur: null },
  {
    nom: 'Ambre', qualite: 'la gourmande', lune: ['#ffd08a', '#eba95a'], deco: 'noeud', feuille: ['#e08a3c', '#a9502c', '#f7bb4f'], ciel: [[48, 26, 58], [112, 52, 72], [214, 128, 84]], mur: '#e0985a',
    arrivee: [['blanche', 'Je sens une odeur de biscuit… Ambre est par ici, j\'en suis sûre !'], ['loup', 'Une lune qui sent le biscuit ? J\'aime déjà cette lune.'], ['pipoute', 'Alors, cap sur la cuisine !']],
    milieu: [['loup', 'J\'ai goûté un biscuit. Pour vérifier.'], ['pipoute', 'Un seul ?'], ['loup', 'J\'ai beaucoup vérifié.']],
    rencontre: [['lune', 'Chut… je surveille un gâteau de nuages. Il cuit depuis deux cents ans.'], ['blanche', 'Ambre ! C\'est moi !'], ['lune', 'Blanche ? Oh, ma Blanche ! Je t\'ai gardé une part chaque soir.'], ['pipoute', 'On a un four à la maison. Et beaucoup d\'appétit.'], ['loup', 'Surtout beaucoup d\'appétit. Un, deux…'], ['pipoute', '… ensemble !']],
  },
  {
    nom: 'Rosée', qualite: 'la timide', lune: ['#ffc4d0', '#f09fb4'], deco: 'fleur', feuille: ['#f0a0b4', '#c06a8c', '#ffd3da'], ciel: [[52, 34, 82], [120, 72, 120], [226, 150, 164]], mur: '#e8a0b0',
    arrivee: [['loup', 'Les nuages sont tout roses, ici.'], ['blanche', 'C\'est Rosée qui rougit. Elle nous a vus arriver.'], ['pipoute', 'On va monter tout doucement, alors.']],
    milieu: [['pipoute', 'Elle a laissé une fleur sur le rebord de la fenêtre.'], ['loup', 'On lui en laisse une aussi ?'], ['pipoute', 'La plus belle. Avec un petit mot.']],
    rencontre: [['lune', '…'], ['loup', 'Bonjour, Rosée. On peut repasser demain, si tu préfères.'], ['lune', 'Non ! Enfin… j\'ai lu votre petit mot. Trente fois.'], ['pipoute', 'Moi aussi, je suis timide. Le loup parle pour deux.'], ['lune', 'Alors… est-ce que je peux me mettre derrière vous ?'], ['pipoute', 'Toujours.']],
  },
  {
    nom: 'Givrine', qualite: 'la frileuse', lune: ['#dff2fb', '#b4d6ea'], deco: 'bonnet', feuille: ['#9cc7dc', '#6590b8', '#e2f4fa'], ciel: [[20, 38, 76], [52, 92, 138], [152, 196, 214]], mur: '#9fc4dc',
    arrivee: [['pipoute', 'Brrr. Mes lunettes sont pleines de givre.'], ['loup', 'Viens sous la cape. Il y a de la place pour deux.'], ['blanche', 'Et pour trois ?']],
    milieu: [['loup', 'J\'ai de la neige dans la barbe.'], ['pipoute', 'On dirait un vieux sage.'], ['loup', 'Le vieux sage demande un chocolat chaud.']],
    rencontre: [['lune', 'N-ne vous approchez pas, je donne f-froid à tout le monde.'], ['pipoute', 'Tu as froid, toi aussi ?'], ['lune', 'D-depuis toujours. Personne ne m\'avait posé la question.'], ['loup', 'J\'ai une cape en fourrure et de gros câlins. C\'est offert.'], ['lune', 'Oh… c\'est donc ça, avoir chaud.']],
  },
  {
    nom: 'Soleille', qualite: 'la coquette', lune: ['#ffe27a', '#f2bf45'], deco: 'couronne', feuille: ['#f0c04c', '#c48a30', '#ffe9a0'], ciel: [[60, 40, 62], [150, 98, 64], [244, 196, 110]], mur: '#e8c070',
    arrivee: [['loup', 'Ça brille fort ! Je ne vois plus mes pattes.'], ['blanche', 'Soleille se prend un peu pour le soleil.'], ['pipoute', 'On lui dira qu\'on préfère les lunes.']],
    milieu: [['pipoute', 'Elle a demandé combien on la trouvait belle, sur dix.'], ['loup', 'J\'ai dit neuf. Le dix est déjà pris.'], ['pipoute', 'Gros malin.']],
    rencontre: [['lune', 'Enfin ! J\'attends des admirateurs depuis mille ans.'], ['blanche', 'Soleille, tu m\'as manqué.'], ['lune', 'Même… même quand je ne brille pas ?'], ['loup', 'C\'est le soir qu\'on s\'assoit sous la lune. Pas en plein jour.'], ['lune', 'Alors je veux bien être une lune. Avec vous.']],
  },
  {
    nom: 'Marine', qualite: 'la chanteuse', lune: ['#8fd6e0', '#5fb2c6'], deco: 'etoile', feuille: ['#3f9c94', '#24686e', '#8ed8c0'], ciel: [[10, 34, 62], [18, 84, 112], [72, 162, 168]], mur: '#68aeb8',
    arrivee: [['pipoute', 'Écoute. On dirait la mer.'], ['loup', 'Une mer, dans le ciel ?'], ['blanche', 'C\'est Marine. Elle chante pour faire monter les marées.']],
    milieu: [['loup', 'J\'ai chanté avec elle.'], ['pipoute', 'C\'était toi, ce bruit ?'], ['loup', 'Les poissons ont bien aimé.']],
    rencontre: [['lune', 'Je chante chaque soir, et personne ne répond jamais.'], ['pipoute', 'On t\'entendait depuis trois étages. On fredonnait.'], ['lune', 'Vous… connaissez ma chanson ?'], ['loup', 'Les paroles, non. L\'air, par cœur.'], ['lune', 'Alors chantons-la en descendant. Tous ensemble.']],
  },
  {
    nom: 'Brume', qualite: 'l\'endormie', lune: ['#cfc9de', '#aea6c6'], deco: 'bonnet', feuille: ['#8d88ac', '#5f5a84', '#c2bddb'], ciel: [[34, 34, 60], [84, 82, 116], [160, 154, 182]], mur: '#a49fc0',
    arrivee: [['loup', 'Je bâille depuis deux étages. Pas toi ?'], ['blanche', 'C\'est Brume. Elle dort si bien que ça s\'attrape.'], ['pipoute', 'Tiens-moi la patte. Si l\'un dort, l\'autre marche.']],
    milieu: [['pipoute', 'Tu ronfles debout, mon loup.'], ['loup', 'Je rêvais qu\'on montait dans un arbre.'], ['pipoute', 'C\'était un beau rêve ?'], ['loup', 'Le même qu\'ici.']],
    rencontre: [['lune', 'Zzz… encore cinq petits siècles…'], ['blanche', 'Brume, réveille-toi. On rentre à la maison.'], ['lune', 'La maison ? J\'en rêvais justement. Il y avait une sorcière, et un loup roux.'], ['loup', 'Et c\'était comment ?'], ['lune', 'Si bien que j\'ai peur de me réveiller.'], ['pipoute', 'Ouvre les yeux. On est encore là.']],
  },
  {
    nom: 'Menthe', qualite: 'la farceuse', lune: ['#b4ecc0', '#82cd98'], deco: 'noeud', feuille: ['#5fc08c', '#2f8264', '#b8f0b8'], ciel: [[14, 44, 54], [34, 104, 96], [132, 200, 150]], mur: '#80c49a',
    arrivee: [['loup', 'Qui a caché mon marteau ?'], ['pipoute', 'Et qui a mis un champignon dans mon chapeau ?'], ['blanche', 'Oh non. Menthe.']],
    milieu: [['pipoute', 'Elle a échangé la droite et la gauche.'], ['loup', 'Voilà pourquoi je tourne en rond.'], ['pipoute', 'Non, ça, tu le faisais déjà.']],
    rencontre: [['lune', 'Bouh !'], ['loup', 'Aaah !'], ['lune', 'Hi hi ! Ça fait cent ans que je préparais celle-là. Toute seule, c\'est moins drôle.'], ['pipoute', 'Le loup a le vertige et peur des araignées. Tu vas bien t\'amuser.'], ['loup', 'Pipoute !'], ['lune', 'Je viens. Je viens tout de suite !']],
  },
  {
    nom: 'Violine', qualite: 'la rêveuse', lune: ['#c9a8ee', '#a37fd0'], deco: 'etoile', feuille: ['#9a6cc0', '#643f90', '#d6b0f0'], ciel: [[30, 16, 62], [78, 44, 122], [166, 110, 180]], mur: '#a888cc',
    arrivee: [['pipoute', 'Toutes ces étoiles ont un nom. Elle les a écrits.'], ['blanche', 'Violine note tout. Surtout ce qui la rend triste.'], ['loup', 'On lui donnera autre chose à écrire.']],
    milieu: [['loup', 'Elle a une page sur nous !'], ['pipoute', 'Et qu\'est-ce qu\'elle dit ?'], ['loup', '« Ils se disputent pour porter le panier. Chacun veut aider l\'autre. »']],
    rencontre: [['lune', 'Je connais déjà la fin. Les visiteurs repartent toujours.'], ['pipoute', 'C\'est écrit où ?'], ['lune', 'Sur la dernière page… qui est encore blanche.'], ['loup', 'Alors on l\'écrit ensemble. Commence par « Ils rentrèrent tous à la maison ».'], ['lune', 'C\'est la plus jolie phrase de mon livre.']],
  },
  {
    nom: 'Corail', qualite: 'la danseuse', lune: ['#ff9f88', '#e8745f'], deco: 'fleur', feuille: ['#e8735c', '#a8404c', '#ffb898'], ciel: [[50, 18, 48], [134, 46, 72], [240, 124, 96]], mur: '#e88c78',
    arrivee: [['loup', 'Le plancher bouge, ou c\'est moi ?'], ['blanche', 'C\'est Corail. Quand elle danse, tout le ciel suit.'], ['pipoute', 'Tu me fais danser, mon loup ?']],
    milieu: [['pipoute', 'Aïe. Ma botte.'], ['loup', 'Pardon. J\'ai quatre pattes, c\'est beaucoup à compter.'], ['pipoute', 'On recommence. Doucement.']],
    rencontre: [['lune', 'Un, deux, trois… Toujours un, deux, trois. Il manque quelqu\'un pour tourner avec moi.'], ['blanche', 'Il te manque quatorze sœurs. Enfin, presque.'], ['lune', 'Une ronde ! Il me fallait une ronde !'], ['loup', 'Je préviens, je marche sur les pieds.'], ['lune', 'Je n\'en ai pas. C\'est parfait !']],
  },
  {
    nom: 'Cendre', qualite: 'la bougonne', lune: ['#a8a4b0', '#7f7a8c'], deco: null, feuille: ['#6c7684', '#424a5c', '#a4aebc'], ciel: [[20, 22, 32], [52, 54, 70], [112, 106, 122]], mur: '#8c8a9a',
    arrivee: [['loup', 'Il y a un panneau : « Allez-vous-en ».'], ['pipoute', 'Et dessous, en tout petit : « ou pas ».'], ['blanche', 'C\'est bien l\'écriture de Cendre.']],
    milieu: [['pipoute', 'Elle a râlé parce que tu chantais.'], ['loup', 'Alors j\'ai arrêté.'], ['pipoute', 'Et elle a râlé parce que tu ne chantais plus.']],
    rencontre: [['lune', 'Quoi encore ? Je suis très bien toute seule.'], ['loup', 'D\'accord. On s\'assoit là, sans parler.'], ['lune', '…'], ['lune', 'Vous êtes toujours là ?'], ['pipoute', 'Toujours.'], ['lune', 'Pff. Bon. Je viens. Mais c\'est seulement pour surveiller les autres.']],
  },
  {
    nom: 'Aurore', qualite: 'la peintre', lune: ['#a6f0da', '#f0a8d8'], deco: 'etoile', feuille: ['#46b0a8', '#5a4a9c', '#f0a8d8'], ciel: [[14, 20, 58], [36, 112, 122], [188, 104, 172]], mur: '#88b8c8',
    arrivee: [['pipoute', 'Le ciel est en train de changer de couleur !'], ['blanche', 'Aurore n\'est jamais contente de son tableau. Elle recommence chaque nuit.'], ['loup', 'Moi, je le trouvais déjà très beau.']],
    milieu: [['loup', 'J\'ai du vert sur la queue.'], ['pipoute', 'Et moi du rose sur le nez.'], ['loup', 'On est dans le tableau, maintenant.']],
    rencontre: [['lune', 'Ne bougez plus ! C\'est exactement ce qui manquait.'], ['pipoute', 'Quoi donc ?'], ['lune', 'Vous deux, main dans la patte. Voilà. Il est fini.'], ['loup', 'Tu pourras peindre toute la maison, si tu veux.'], ['lune', 'Toute la maison ? Même le plafond ?']],
  },
  {
    nom: 'Éclipse', qualite: 'celle qui se cachait', lune: ['#4a4468', '#342f50'], deco: 'halo', feuille: ['#3c3a64', '#23213f', '#8a78c0'], ciel: [[6, 6, 18], [18, 14, 40], [58, 34, 78]], mur: '#6c6490',
    arrivee: [['loup', 'Je ne vois plus rien.'], ['blanche', 'Éclipse est ici. Elle croit qu\'elle n\'est pas belle, alors elle éteint tout.'], ['pipoute', 'On a des lucioles, des lanternes et treize lunes. On y va.']],
    milieu: [['loup', 'J\'ai un peu peur du noir.'], ['pipoute', 'Moi aussi. C\'est pour ça qu\'on est deux.'], ['loup', 'J\'ai déjà moins peur.']],
    rencontre: [['lune', 'Partez. Je suis la seule lune qui ne brille pas.'], ['pipoute', 'C\'est grâce à toi qu\'on voit si bien les étoiles.'], ['lune', 'Les étoiles…? C\'est grâce à moi ?'], ['loup', 'Les plus belles nuits, ce sont les tiennes.'], ['blanche', 'Rentre à la maison, petite sœur.'], ['lune', 'Laissez-moi une place. Près d\'une fenêtre.']],
  },
  {
    nom: 'Opale', qualite: 'la toute petite', lune: ['#f4ecff', '#cfe4f4'], deco: 'couronne', feuille: ['#d8c4ec', '#9c88c4', '#ffffff'], ciel: [[24, 20, 62], [96, 80, 152], [236, 188, 214]], mur: '#d4c0e4',
    arrivee: [['blanche', 'Il n\'en manque plus qu\'une. Opale. La toute petite.'], ['loup', 'Elle est loin ?'], ['blanche', 'Au bout du ciel. Elle est partie nous chercher, toute seule.'], ['pipoute', 'Alors on va monter jusqu\'au bout du ciel.']],
    milieu: [['pipoute', 'Tu es fatigué, mon loup ?'], ['loup', 'Un peu. Et toi ?'], ['pipoute', 'Un peu. On continue ?'], ['loup', 'J\'ai fait une promesse.']],
    rencontre: [['lune', 'Vous avez vu mes grandes sœurs ? Elles sont quatorze. Je les cherche depuis toujours.'], ['loup', 'Retourne-toi, petite lune.'], ['lune', 'Oh…'], ['blanche', 'C\'est nous qui te cherchions, Opale.'], ['lune', 'Alors on se cherchait en même temps ?'], ['pipoute', 'Comme quand deux personnes s\'aiment. Allez. Un, deux…'], ['loup', '… ensemble !']],
  },
];

/** Dit par Blanche juste après son arrivée : le but de toute la suite. */
export const QUETE = [
  ['blanche', 'J\'ai quatorze petites sœurs. Une nuit de grand vent, elles se sont perdues, chacune dans son coin de ciel.'],
  ['pipoute', 'Toutes seules ?'],
  ['blanche', 'Toutes seules. Et de plus en plus haut.'],
  ['loup', 'Alors je refais une promesse. On va toutes te les décrocher.'],
  ['pipoute', 'Ensemble. L\'arbre peut encore grandir !'],
];
/** Pour une partie commencée avant l'ajout des sœurs. */
export const RETOUR = [
  ['loup', 'Pipoute, viens voir ! L\'arbre a repoussé tout entier pendant la nuit !'],
  ...QUETE,
];
export const FAMILLE = [
  ['lune', 'Blanche ! Ambre ! Tout le monde est là !'],
  ['blanche', 'Quinze. Je n\'avais plus compté jusqu\'à quinze depuis si longtemps.'],
  ['pipoute', 'Tu avais promis une lune, mon loup.'],
  ['loup', 'J\'ai un peu exagéré.'],
  ['pipoute', 'Regarde-les. La maison n\'a jamais été aussi belle.'],
  ['loup', 'Elle l\'était déjà le premier soir. Il y avait toi.'],
  ['blanche', 'Psst… j\'entends une toute petite voix, encore plus haut. On dirait un bébé lune.'],
];
const RETOURS = [
  [['blanche', 'Bienvenue à la maison, petite sœur.'], ['pipoute', 'Une de plus à table ce soir !']],
  [['loup', 'Promesse tenue. Encore une.'], ['pipoute', 'Et on n\'a pas fini de monter.']],
  [['lune', 'C\'est donc ici, la maison ?'], ['loup', 'Ici, c\'est là où on est tous ensemble.']],
];

const A = ['Pé', 'Li', 'Na', 'Mi', 'Plu', 'Sa', 'Ro', 'Lu', 'Za', 'Bi', 'Cé', 'Ti'], B = ['mou', 'lune', 'rine', 'lie', 'pette', 'bulle', 'mine', 'nelle', 'line', 'doux', 'zie'];
const bebes = new Map();
export const NB_SOEURS = MONDES.length + 1;
/** Le monde m, sans limite : les couleurs reviennent, les bébés lunes ont un nom à elles. */
export const monde = (m) => soeur(sorte(m));
/** Une sœur par son numéro d'origine, ou 'mer'. */
export function soeur(m) {
  if (m === 'mer') return MER;
  if (m < MONDES.length) return MONDES[m];
  if (!bebes.has(m)) {
    const n = m - MONDES.length, modele = MONDES[1 + ((n * 5) % 13)], robe = MONDES[1 + ((n * 7 + 3) % 13)];
    bebes.set(m, {
      ...modele, nom: A[(n * 5) % 12] + B[(n * 3 + (n / 11 | 0)) % 11], qualite: 'bébé lune', lune: robe.lune, deco: robe.deco, bebe: true,
      arrivee: [['blanche', 'Encore une petite voix, là-haut…'], ['pipoute', 'On y va, mon loup ?'], ['loup', 'Toujours.']],
      milieu: null,
      rencontre: [['lune', 'Areu ?'], ['loup', 'Oh. Elle est minuscule.'], ['pipoute', 'Viens, bébé lune. Tu as quinze tantes qui t\'attendent.']],
    });
  }
  return bebes.get(m);
}
export const retour = (m) => monde(m).retour ?? RETOURS[m % RETOURS.length];
/** Le monde de la scène : celui de Noël pendant l'événement. */
export const mondeIci = (m) => (evenement.noel ? NOEL : monde(m));
export const saison = (m) => { const M = mondeIci(m), [base, ombre, clair] = M.feuille; return { base, ombre, clair, noel: M.noel }; };

/** Merci des habitants quand un vœu est exaucé. */
export const MERCIS = ['Merci, merci !', 'Ma grand-mère va adorer !', 'C\'est le plus beau jour de la semaine !', 'Vous êtes les meilleurs !', 'Je le dirai à toute la forêt !', 'Oh ! Juste ce qu\'il me fallait !', 'Je vous garde une noisette !', 'Vous montez jusqu\'où, comme ça ?'];
