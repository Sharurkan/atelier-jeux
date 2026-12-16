// Tout ce qui surprend : quêtes des cartes, visiteurs, choix de l'histoire, promenades du loup. Données et textes.
// Habitants : 0 Noisette (écureuil), 1 Ronron (chat), 2 Ploc (grenouille), 3 Piquette (hérisson), 4 Coton (lapin), 5 Hulotte (chouette)
import { sorte } from './economie.js';
import { CHOIX_MER } from './mer.js';
import { QUETES_NOEL } from './noel.js';

/** Une carte d'oracle contre une petite quête. cle : compteur dans game.faits. jeu : petit jeu à ouvrir. */
export const QUETES = {
  ...QUETES_NOEL,
  chaudron: { cle: 'potion', but: 1, texte: 'Réussir une potion', jeu: 'potion' },
  potion: { cle: 'recettes', but: 5, texte: 'Trouver 5 recettes différentes', jeu: 'potion' },
  baguette: { cle: 'constellation', but: 1, texte: 'Relier une constellation', jeu: 'constellation' },
  chouette: { cle: 'constellation', but: 4, texte: 'Relier 4 constellations', jeu: 'constellation' },
  balai: { cle: 'vol', but: 1, texte: 'Faire une balade en balai', jeu: 'vol' },
  plume: { cle: 'vol', but: 4, texte: 'Faire 4 balades en balai', jeu: 'vol' },
  boule: { cle: 'bulles', but: 1, texte: 'Faire chanter les bulles', jeu: 'bulles' },
  champignon: { cle: 'brosse', but: 2, texte: 'Brosser le loup 2 fois', jeu: 'brosse' },
  papillon: { cle: 'vitrail', but: 1, texte: 'Peindre un vitrail', jeu: 'vitrail' },
  crapaud: { cle: 'peche', but: 1, texte: 'Pêcher des poissons-lunes', jeu: 'peche' },
  chat: { cle: 'cachette', but: 2, texte: 'Trouver Viggo et Harry 2 fois', jeu: 'cachette' },
  miroir: { cle: 'paires', but: 2, texte: 'Réunir toutes les paires 2 fois', jeu: 'paires' },
  araignee: { cle: 'laine', but: 1, texte: 'Démêler la laine', jeu: 'laine' },
  serpent: { cle: 'laine', but: 3, texte: 'Démêler la laine 3 fois', jeu: 'laine' },
  racine: { cle: 'labyrinthe', but: 2, texte: 'Guider la luciole 2 fois', jeu: 'labyrinthe' },
  corbeau: { cle: 'melodie', but: 1, texte: 'Refaire la chanson des clochettes', jeu: 'melodie' },
  cle: { cle: 'porte', but: 4, texte: 'Ouvrir 4 portes mystère' },
  tasse: { cle: 'visite', but: 5, texte: 'Recevoir 5 visiteurs' },
  grimoire: { cle: 'choix', but: 3, texte: 'Faire 3 choix dans l\'histoire' },
  oeuf: { cle: 'promenade', but: 3, texte: 'Envoyer le loup 3 fois en promenade' },
  bougie: { cle: 'veillee', but: 120, texte: 'Passer 2 minutes en veillée', temps: true },
  graine: { cle: 'deco', but: 4, texte: 'Choisir 4 décorations' },
  chapeau: { cle: 'tenue', but: 1, texte: 'Changer de tenue' },
  herbes: { cle: 'regle', but: 20, texte: 'Jouer 20 fois avec la magie d\'un monde' },
};

// Choix au milieu de chaque monde : qui s'installe ? Le choisi reste vivre à cet étage.
// q : question. a et b : [libellé, réponse, habitant]
/** Dit par l'ami installé quand la lune de son monde arrive à la maison. */
export const ACCUEILS = ['J\'ai gardé des noisettes pour tout le monde !', 'Bienvenue. Le coussin est à moi.', 'On va s\'éclater ! Enfin, s\'éclabousser.', 'Je fais des câlins. Du bout des pattes.', 'J\'ai préparé le thé, pour une fois à l\'heure !', 'Je veillerai sur elle toute la nuit.'];
/** Le choix du monde m. */
export const choixDe = (m) => { const s = sorte(m); return s === 'mer' ? CHOIX_MER : CHOIX[s]; };
const CHOIX = [null,
  { q: ['loup', 'Il y a deux gourmands devant la cuisine. Qui est-ce qu\'on garde ?'], a: ['Noisette', ['loup', 'Elle a déjà fait des réserves pour trois hivers.'], 0], b: ['Coton', ['loup', 'Il promet de ne manger que les miettes. Les grosses miettes.'], 4] },
  { q: ['pipoute', 'Quelqu\'un de timide attend derrière la porte. On ouvre comment ?'], a: ['Tout doucement', ['pipoute', 'C\'est Piquette. Elle a apporté sa propre couverture.'], 3], b: ['En chantant', ['pipoute', 'C\'est Coton ! Il chantait déjà le refrain.'], 4] },
  { q: ['loup', 'Deux voyageurs ont froid. Qui prend la place près du feu ?'], a: ['Hulotte', ['loup', 'Elle racontera des histoires toute la nuit.'], 5], b: ['Ploc', ['loup', 'Une grenouille dans la neige ! Vite, une écharpe.'], 2] },
  { q: ['pipoute', 'Soleille cherche un coiffeur. On lui présente qui ?'], a: ['Ronron', ['pipoute', 'Il passe déjà six heures par jour à se lisser le poil.'], 1], b: ['Noisette', ['pipoute', 'Elle fait de très beaux brushings. Regarde sa queue.'], 0] },
  { q: ['loup', 'Il manque une voix dans la chorale de Marine. On choisit qui ?'], a: ['Ploc', ['loup', 'Elle fait les graves. Très, très graves.'], 2], b: ['Hulotte', ['loup', 'Elle fait « hou ». C\'est un bon début.'], 5] },
  { q: ['pipoute', 'Quelqu\'un dort déjà dans le grand lit. On fait quoi ?'], a: ['On le laisse', ['pipoute', 'Bonne nuit, Ronron. Garde un bout de couette.'], 1], b: ['On se serre', ['pipoute', 'Coton a les pieds gelés. Mais il est content.'], 4] },
  { q: ['loup', 'Qui a caché mes chaussettes ? Il y a deux suspects.'], a: ['Noisette', ['loup', 'Elle les avait remplies de noix. C\'est presque gentil.'], 0], b: ['Ronron', ['loup', 'Il dort dessus. Je n\'ose plus les reprendre.'], 1] },
  { q: ['pipoute', 'Violine cherche quelqu\'un pour tourner les pages.'], a: ['Hulotte', ['pipoute', 'Elle lit plus vite que son ombre.'], 5], b: ['Piquette', ['pipoute', 'Elle marque les pages avec ses piquants. Pratique.'], 3] },
  { q: ['loup', 'On cherche un cavalier pour le bal de Corail.'], a: ['Ploc', ['loup', 'Elle saute mieux qu\'elle ne danse. Tant mieux.'], 2], b: ['Coton', ['loup', 'Il bat la mesure avec les oreilles.'], 4] },
  { q: ['pipoute', 'Cendre veut bien un voisin. Un seul. Et silencieux.'], a: ['Piquette', ['pipoute', 'Elles boudent ensemble. Elles sont ravies.'], 3], b: ['Ronron', ['pipoute', 'Il ne parle pas. Il ronronne. Cendre fait semblant de râler.'], 1] },
  { q: ['loup', 'Aurore a besoin d\'un modèle pour son tableau.'], a: ['Noisette', ['loup', 'Elle a bougé. Le tableau a douze queues.'], 0], b: ['Ploc', ['loup', 'Tout est en vert. C\'est très réussi.'], 2] },
  { q: ['pipoute', 'Quelqu\'un doit tenir la lanterne chez Éclipse.'], a: ['Hulotte', ['pipoute', 'Elle voit dans le noir. Mais elle aime bien la lanterne.'], 5], b: ['Piquette', ['pipoute', 'Elle a peur du noir, elle aussi. Elles se tiennent la patte.'], 3] },
  { q: ['loup', 'Opale voudrait un ami de sa taille.'], a: ['Coton', ['loup', 'Il lui prête son doudou. C\'est du sérieux.'], 4], b: ['Noisette', ['loup', 'Elle lui a gardé la plus petite noisette.'], 0] },
];

// Visiteurs : [habitant, question, [libellé, réponse, cadeau], [libellé, réponse, cadeau]]. cadeau : lueurs | poussieres | pluie | calin
export const VISITEURS = [
  [1, 'J\'ai perdu mon coussin. Ou alors je dors dessus, je ne sais plus.', ['Regarder dessous', 'Oh. Il était sous moi. Vous êtes des génies.', 'poussieres'], ['Prêter le nôtre', 'Il sent le loup. C\'est parfait.', 'lueurs']],
  [0, 'J\'ai deux noisettes. Une pour vous, une pour moi. Laquelle ?', ['La grosse', 'Bon choix. La petite est plus croquante, de toute façon.', 'lueurs'], ['La petite', 'Vous êtes trop gentils. Prenez les deux !', 'poussieres']],
  [2, 'Il va pleuvoir. Ou alors c\'est moi qui goutte.', ['Danser dessous', 'La pluie adore ça !', 'pluie'], ['Offrir une serviette', 'Comme c\'est moelleux ! Tenez, une pièce de mon étang.', 'poussieres']],
  [3, 'Je voudrais un câlin. Mais je pique.', ['Un câlin prudent', 'Aïe ? Non ? Oh, que c\'est bon.', 'calin'], ['Un bisou de loin', 'Je l\'ai attrapé. Je le garde dans ma poche.', 'lueurs']],
  [4, 'Je suis en retard ! Mais je ne sais plus pour quoi.', ['Une tasse de thé', 'Voilà ! J\'étais en retard pour le thé.', 'lueurs'], ['Faire une sieste', 'Meilleure idée de la semaine.', 'poussieres']],
  [5, 'Devinette : plus on la partage, plus elle grandit. C\'est…', ['La joie', 'Exactement ! Je la partage avec vous.', 'pluie'], ['La tarte', 'Hou hou ! Faux, mais j\'aime votre façon de penser.', 'lueurs']],
  [0, 'Je vends des chapeaux pour champignons. Ça vous intéresse ?', ['En prendre un', 'Le champignon sera ravi. Cadeau de la maison !', 'poussieres'], ['Juste regarder', 'Regarder, c\'est gratuit. Sourire aussi.', 'lueurs']],
  [1, 'La lune me suit. Dites-lui d\'arrêter.', ['Lui parler', 'Elle dit qu\'elle vous aime bien. Bon. Ça va, alors.', 'poussieres'], ['Courir avec lui', 'On l\'a presque semée ! Non. Elle rit.', 'calin']],
  [2, 'On m\'a dit qu\'un bisou me changerait en princesse.', ['Tu l\'es déjà', 'Je le savais !', 'lueurs'], ['Essayer', 'Toujours grenouille. Mais une grenouille très flattée.', 'calin']],
  [4, 'J\'ai trouvé cette étoile par terre. Elle est à vous ?', ['La remettre au ciel', 'Elle brille plus fort qu\'avant !', 'pluie'], ['Garde-la', 'Je dormirai avec. Tenez, sa poussière.', 'poussieres']],
  [3, 'Mon parapluie a peur de la pluie. Que faire ?', ['Le rassurer', 'Il s\'est ouvert d\'un coup ! Quel courage.', 'lueurs'], ['Lui offrir un parapluie', 'Un parapluie pour parapluie. Brillant.', 'poussieres']],
  [5, 'Hou. J\'ai oublié comment on dort la nuit.', ['Une berceuse', 'Hou… hou… zzz… oh, merci.', 'calin'], ['Compter les lunes', 'Une, deux… déjà fini ? Décrochez-en d\'autres !', 'lueurs']],
];

/** Les trouvailles du loup en promenade : [titre, récit]. */
export const PROMENADES = [
  ['Un caillou rond', 'Je l\'ai choisi parce qu\'il ressemble à la lune. De très loin.'],
  ['Une plume bleue', 'L\'oiseau m\'a dit que c\'était un cadeau. Je crois. Je ne parle pas bien l\'oiseau.'],
  ['Une chaussette seule', 'Elle cherchait sa sœur. Je lui ai promis qu\'on aiderait.'],
  ['Un bouton doré', 'Il était dans la mousse. Il te regardait déjà, j\'en suis sûr.'],
  ['Une odeur de pluie', 'Ça ne se rapporte pas, une odeur. Alors je te la raconte.'],
  ['Une carte au trésor', 'Le trésor, c\'était un goûter. Il n\'en reste que la carte.'],
  ['Un bâton parfait', 'Ne ris pas. C\'est vraiment un très bon bâton.'],
  ['Une marguerite', 'Elle m\'a dit « un peu, beaucoup, à la folie ». Je n\'ai pas arraché les pétales.'],
  ['Un morceau de nuage', 'Il a fondu dans ma poche. Ma poche est toute douce.'],
  ['Un grelot', 'Je fais « ding » en marchant, maintenant. Personne n\'a osé me le dire.'],
  ['Une pomme de pin', 'Piquette a cru que c\'était sa cousine. On a tous pris le thé.'],
  ['Un vieux ticket', 'Pour un manège qui tournait, il y a longtemps. Valable pour deux.'],
  ['Un reflet de lune', 'Je l\'ai vu dans une flaque. J\'ai attendu avec lui un petit moment.'],
  ['Une chanson', 'Les grillons me l\'ont apprise. Elle a un seul mot, mais il est joli.'],
  ['Une feuille en cœur', 'L\'arbre l\'a laissée tomber pile devant moi. Je pense qu\'il sait.'],
  ['Une graine ailée', 'Elle voulait voir le monde. Je lui ai montré notre fenêtre.'],
  ['Un dessin d\'enfant', 'Viggo et Harry l\'ont laissé sur un rocher. On est dessus, tous les quatre.'],
  ['Une coquille vide', 'L\'escargot a déménagé. Il a laissé l\'adresse, mais il est encore en route.'],
  ['Une allumette', 'Une toute petite lumière de secours. Pour les grands soirs.'],
  ['Le chemin du retour', 'C\'est le meilleur moment de la promenade. Tu étais à la fenêtre.'],
];
export const TITRES_BRAVO = ['Bravo !', 'Quelle équipe !', 'C\'est beau !', 'Tout en douceur', 'Joli travail !'];
/** Phrases de la veillée, au rythme d'une respiration. */
export const VEILLEE = ['Tu n\'as rien à faire.', 'L\'arbre pousse tout seul, doucement.', 'Le loup veille.', 'Respire avec la lune.', 'Les étoiles ont tout leur temps.', 'Pose ce qui est lourd.', 'Demain peut attendre.', 'Tu as déjà beaucoup fait, aujourd\'hui.', 'La nuit est douce, là-haut.', 'Quelqu\'un pense à toi.'];
