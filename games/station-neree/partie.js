// État de la partie : sauvegarde, argent, énigmes tirées au sort, objectifs, indices, carnet.
import { rng, store, params, clamp } from '@kit/index.js';
import { LIEUX2, BUTIN2, CACHETTES2, OBJETS2, PIECES2, SUITE, tirage2, indices2, docs2 } from './partie2.js';
import { LIEUX3, BUTIN3, CACHETTES3, OBJETS3, PIECES3, SUITE3, tirage3, indices3, docs3 } from './partie3.js';

export const COULEURS = ['rouge', 'bleu', 'jaune', 'vert'];
export const MOTIFS = ['uni', 'points', 'rayures', 'anneaux', 'vagues', 'étoiles'];
export const SYMBOLES = ['ancre', 'etoile', 'poisson', 'crabe', 'coquillage'];
const NOM_SYMB = { ancre: "l'ancre", etoile: "l'étoile", poisson: 'le poisson', crabe: 'le crabe', coquillage: 'le coquillage' };

// ---------- Trouvailles à vendre ----------
// brise : à réparer d'abord pour un bien meilleur prix. t : taille de la grille de réparation.
export const BUTIN = {
  coquille: { nom: 'Coquillage nacré', prix: 6 },
  piece: { nom: 'Pièce ancienne', prix: 10 },
  perle: { nom: 'Perle noire', prix: 15 },
  hublot: { nom: 'Petit hublot', prix: 19 },
  montre: { nom: 'Montre', prix: 46, brise: 10, t: [3, 3] },
  lampe: { nom: 'Lanterne', prix: 62, brise: 13, t: [4, 3] },
  boite: { nom: 'Boîte à musique', prix: 88, brise: 17, t: [4, 4] },
  sextant: { nom: 'Sextant', prix: 130, brise: 24, t: [4, 5] },
  ...BUTIN2,
  ...BUTIN3,
};
export const LIEUX = {
  epave: { nom: "L'Épave du Marsouin", vues: ['pont', 'cabine'], couleur: 'rouge', butin: ['coquille', 'piece', 'piece', 'montre', 'montre', 'hublot', 'lampe'] },
  grotte: { nom: 'La Grotte qui chante', vues: ['entree', 'salle'], couleur: 'bleu', butin: ['perle', 'coquille', 'perle', 'lampe', 'boite', 'montre'] },
  module: { nom: 'Le Module 7', vues: ['couloir', 'controle'], couleur: 'jaune', butin: ['hublot', 'boite', 'sextant', 'lampe', 'sextant', 'perle'] },
  ...LIEUX2,
  ...LIEUX3,
};
// Endroits où une trouvaille peut briller, par vue (repère de la scène 540 x 768).
export const CACHETTES = {
  pont: [[60, 490], [395, 525], [250, 560], [300, 690], [478, 480], [200, 665]],
  cabine: [[145, 590], [455, 435], [60, 660], [330, 690], [225, 290], [490, 660]],
  entree: [[50, 380], [490, 375], [200, 690], [350, 655], [475, 690], [130, 250]],
  salle: [[45, 420], [500, 440], [180, 560], [360, 560], [500, 160], [50, 170]],
  couloir: [[60, 540], [190, 620], [330, 665], [480, 640], [90, 700], [250, 520]],
  controle: [[50, 450], [490, 430], [110, 690], [420, 700], [270, 690], [40, 590]],
  ...CACHETTES2,
  ...CACHETTES3,
};

export const OBJETS = {
  manche: 'Manche solide', lame: 'Lames rouillées', ressort: 'Ressort', cuillere: "Cuillère d'argent", bouchon: 'Bouchon de liège',
  pince: 'Grosse pince', badge: 'Badge du Module 7', cristal: 'Cristal de glace',
  ...OBJETS2,
  ...OBJETS3,
};

export const PIEUVRES = {
  iris: { nom: 'Iris', metier: 'Guide', couleur: 'primary', texte: 'Elle parle avec sa peau : couleurs et motifs.' },
  boulon: { nom: 'Boulon', metier: 'Réparateur', couleur: 'orange', texte: 'Répare tout seul un objet de temps en temps.' },
  lichen: { nom: 'Lichen', metier: 'Jardinière', couleur: 'mousse', texte: 'Double la récolte de la serre.' },
  encre: { nom: 'Professeur Encre', metier: 'Savant', couleur: 'violet', texte: 'Les indices sont gratuits avec lui.' },
};

export const PIECES = {
  sas: { nom: 'Sas' },
  atelier: {
    nom: 'Atelier',
    effets: ['En ruine. On ne peut rien y réparer.', "L'établi marche : réparer et assembler des objets.", 'Objets réparés vendus 30 % plus cher.', 'Objets réparés vendus 70 % plus cher.'],
  },
  serre: {
    nom: 'Serre',
    effets: ['Tout est fané.', 'Les algues poussent et se vendent seules.', 'Des lampes : bien plus de récolte.', 'Une jungle ! Récolte maximale.'],
  },
  labo: {
    nom: 'Labo',
    effets: ['Inondé.', 'Fabrique la lampe : ouvre la Grotte.', 'Fabrique le scaphandre : ouvre le Module 7.', 'Sonar : les trouvailles reviennent 2 fois plus vite.'],
  },
  aquarium: {
    nom: 'Aquarium',
    effets: ['Vide et fendu.', 'Place pour 1 pieuvre.', 'Place pour 2 pieuvres.', 'Place pour 3 pieuvres, qui gagnent plus.'],
  },
  chambre: {
    nom: 'Chambre',
    effets: ['Froide et poussiéreuse.', 'Un bon lit : tous les revenus +10 %.', 'Un vrai cocon : revenus +25 %.', 'La plus belle chambre des abysses : revenus +50 %.'],
  },
  ...PIECES2,
  ...PIECES3,
};

// ---------- Tirage des énigmes ----------
const permutations = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
const PERMS = permutations([0, 1, 2, 3, 4]);

// Indices vrais, puis on retire tout ce qui est inutile : il reste une énigme à solution unique.
const TEST_INDICE = {
  suit: (p, a, b) => p[a] === p[b] - 1,
  avant: (p, a, b) => p[a] < p[b],
  loin: (p, a, b) => Math.abs(p[a] - p[b]) !== 1,
  bord: (p, a) => p[a] === 0 || p[a] === 4,
  milieu: (p, a) => p[a] > 0 && p[a] < 4,
  ecart: (p, a, b) => Math.abs(p[a] - p[b]) === 2,
};
const positions = (perm) => { const p = []; perm.forEach((s, i) => { p[s] = i; }); return p; };
const TOUTES = PERMS.map(positions);
export const solutionsIndices = (ind) => TOUTES.filter((p) => ind.every(([t, a, b]) => TEST_INDICE[t](p, a, b))).length;

function tirePorte() {
  const perm = rng.pick(PERMS);
  const p = positions(perm);
  let vrais = [];
  for (const t of Object.keys(TEST_INDICE)) {
    const seul = t === 'bord' || t === 'milieu';
    for (let a = 0; a < 5; a++) for (let b = 0; b < (seul ? 1 : 5); b++) {
      if (!seul && a === b) continue;
      if ((t === 'loin' || t === 'ecart') && a > b) continue;
      if (TEST_INDICE[t](p, a, b)) vrais.push([t, a, b]);
    }
  }
  vrais = rng.shuffle([...vrais]);
  // Pas plus d'un « juste avant » : sinon c'est trop facile.
  let suit = 0;
  vrais = vrais.filter((v) => v[0] !== 'suit' || suit++ < 1);
  for (let i = vrais.length - 1; i >= 0; i--) {
    const reste = vrais.filter((_, j) => j !== i);
    if (solutionsIndices(reste) === 1) vrais = reste;
  }
  return { perm, indices: vrais };
}

export function phraseIndice([t, a, b]) {
  const A = NOM_SYMB[SYMBOLES[a]];
  const B = NOM_SYMB[SYMBOLES[b]];
  const maj = (s) => s[0].toUpperCase() + s.slice(1);
  return {
    suit: `${maj(A)} passe juste avant ${B}.`,
    avant: `${maj(A)} passe avant ${B}, un peu ou beaucoup.`,
    loin: `${maj(A)} ne touche jamais ${B}.`,
    bord: `${maj(A)} est à un bout de la file.`,
    milieu: `${maj(A)} n'est ni en tête, ni en queue.`,
    ecart: `Entre ${A} et ${B}, il y a juste un autre signe.`,
  }[t];
}

function tirageEnigmes() {
  const vannes = COULEURS.map(() => rng.int(1, 5));
  return {
    vannes, // valeur par couleur
    ordreIris: rng.shuffle([0, 1, 2, 3]),
    porte: tirePorte(),
    heure: [rng.int(1, 9), rng.int(1, 11) * 5],
    brasPerdus: rng.int(1, 3),
    brasQui: rng.int(0, 2),
    cloche: rng.int(3, 8),
    fresque: rng.int(1, 5),
    irisRadio: rng.int(1, 5),
  };
}

export const SECRETS = ['vannes', 'porte', 'coffre', 'pince', 'echo', 'meduses', 'maths', 'radio'];

export function creerPartie(T) {
  const neuve = () => ({
    v: 1, perles: 0, gagne: 0, codes: tirageEnigmes(),
    pieces: { atelier: 0, serre: 0, labo: 0, aquarium: 0, chambre: 0, hangar: 0, cuisine: 0, musique: 0, dortoir: 0, quai: 0, jeux: 0, boutique: 0, nurserie: 0 },
    objets: [], pris: {}, butin: {}, carnet: [], resolu: {}, pieuvres: [], badge: false,
    trouvailles: {}, repousse: {}, indices: {}, boulonT: 0, vu: {}, fin: false, derniere: 0,
    faits: {}, codes2: tirage2(), fin2: false, dernierJeu: null, codes3: tirage3(), fin3: false,
  });
  const g = {
    T, S: null, ecran: 'titre', vue: null, zoom: null, tenu: null,
    msg: { texte: '', t: 0 }, sale: true, temps: 0, absence: 0, repere: 0, ecartSauve: 0,
  };

  g.nouvelle = () => {
    g.S = neuve();
    for (const l of Object.keys(LIEUX)) g.semer(l, 4);
    g.sale = true;
  };
  g.existe = () => !!store.get('partie');
  g.charger = () => {
    const s = store.get('partie');
    if (!s || s.v !== 1) return false;
    const n = neuve(); // ancienne partie : on ajoute ce qui manque, on ne touche à rien d'autre
    g.S = { ...n, ...s, pieces: { ...n.pieces, ...s.pieces } };
    for (const l in LIEUX) if (LIEUX[l].ch && !LIEUX[l].vues.some((v) => g.S.trouvailles[v])) g.semer(l, 4);
    const min = s.derniere ? clamp((Date.now() - s.derniere) / 60000, 0, T.absenceMax) : 0;
    g.absence = Math.floor(g.revenu() * min * T.absencePart);
    if (g.absence > 0) g.gagner(g.absence);
    g.sale = true;
    return true;
  };
  g.sauver = () => {
    if (!g.S || (params.test && !params.get('sauve'))) return;
    g.S.derniere = Date.now();
    store.set('partie', g.S);
  };

  g.dire = (texte, t = 5) => { g.msg.texte = texte; g.msg.t = t; };
  g.a = (o) => g.S.objets.includes(o);
  g.prendre = (o) => { g.S.objets.push(o); g.S.pris[o] = true; g.sale = true; };
  g.retirer = (o) => { g.S.objets = g.S.objets.filter((x) => x !== o); if (g.tenu === o) g.tenu = null; g.sale = true; };
  g.lire = (d) => { if (!g.S.carnet.includes(d)) g.S.carnet.push(d); g.sale = true; };
  g.gagner = (n) => { g.S.perles += n; g.S.gagne += n; };
  g.niveau = (p) => g.S.pieces[p];

  // ---------- Argent ----------
  g.logees = () => g.S.pieuvres.slice(0, g.niveau('aquarium'));
  g.travaille = (p) => g.logees().includes(p);
  g.confort = () => 1 + [0, 0.1, 0.25, 0.5][g.niveau('chambre')] + [0, 0.1, 0.2, 0.35][g.niveau('nurserie')];
  g.chapitre2 = () => !!g.S.resolu.radio;
  g.chapitre3 = () => !!g.S.resolu.lueurs;
  g.gris = () => !!g.S.vu.ch3 && !g.S.resolu.coeur; // les couleurs des pieuvres sont volées
  g.equipe = () => { const R = g.S.resolu; return R.lueurs ? ['abel', 'lou', 'oriol', 'sacha', 'maren'] : R.temoins ? ['abel', 'lou'] : R.huile ? ['abel'] : []; };
  g.logesEquipe = () => g.equipe().slice(0, [0, 2, 4, 5][g.niveau('dortoir')]);
  g.revenu = () => { // perles par minute
    const serre = T.serre[g.niveau('serre')] * (g.travaille('lichen') ? 2 : 1);
    const p = g.logees().length * T.salairePieuvre * (g.niveau('aquarium') > 2 ? 1.5 : 1);
    const c = T.cuisine[g.niveau('cuisine')] + g.logesEquipe().length * T.salaireEquipe + T.boutique[g.niveau('boutique')];
    return Math.round((serre + p + c) * g.confort());
  };
  g.prix = (id) => {
    const casse = id.endsWith('*');
    const b = BUTIN[casse ? id.slice(0, -1) : id];
    if (casse) return b.brise;
    return Math.round(b.prix * (b.brise ? 1 + [0, 0, 0.3, 0.7][g.niveau('atelier')] : 1) * [1, 1, 1.1, 1.25][g.niveau('musique')]);
  };
  g.cout = (p) => T.couts[p][g.niveau(p)];
  g.manque = (p) => {
    if (p === 'labo' && g.niveau('labo') === 1 && !g.a('cristal')) return 'Cristal de glace requis';
    if (p === 'hangar' && g.niveau(p) === 1 && !g.S.resolu.balance) return "D'abord : le marché";
    if (p === 'hangar' && g.niveau(p) === 2 && !g.S.resolu.temoins) return "D'abord : les suspects";
    if (p === 'quai' && g.niveau(p) === 1 && !g.S.resolu.wagons) return "D'abord : le manège";
    if (p === 'quai' && g.niveau(p) === 2 && !g.S.resolu.tubes) return "D'abord : les tubes";
    return null;
  };
  g.ameliorer = (p) => {
    const c = g.cout(p);
    if (c === undefined || g.S.perles < c || g.manque(p)) return false;
    g.S.perles -= c;
    if (p === 'labo' && g.niveau('labo') === 1) g.retirer('cristal');
    g.S.pieces[p]++;
    g.sale = true;
    g.sauver();
    return true;
  };
  g.restauration = () => { // chaque aile compte à partir de son chapitre
    const la = Object.keys(g.S.pieces).filter((p) => (g.chapitre2() || !PIECES2[p]) && (g.chapitre3() || !PIECES3[p]));
    return Math.round((la.reduce((a, p) => a + g.niveau(p), 0) / (la.length * 3)) * 100);
  };

  // ---------- Lieux et trouvailles ----------
  g.ouvert = (l) => ({ epave: !!g.S.resolu.vannes, grotte: g.niveau('labo') >= 1, module: g.niveau('labo') >= 2, ville: g.niveau('hangar') >= 1, theatre: g.niveau('hangar') >= 2, puits: g.niveau('hangar') >= 3, carnaval: g.niveau('quai') >= 1, palais: g.niveau('quai') >= 2, granderoue: g.niveau('quai') >= 3 }[l]);
  g.nbTrouvailles = (l) => LIEUX[l].vues.reduce((n, v) => n + (g.S.trouvailles[v]?.length || 0), 0);
  g.semer = (l, n) => {
    const vues = LIEUX[l].vues;
    for (let k = 0; k < n; k++) {
      const v = vues[k % 2 === 0 || g.nbTrouvailles(l) > 4 ? rng.int(0, 1) : 0];
      const la = (g.S.trouvailles[v] ??= []);
      const libres = CACHETTES[v].map((_, i) => i).filter((i) => !la.some((s) => s.i === i));
      if (la.length >= 4 || !libres.length) continue;
      let id = rng.pick(LIEUX[l].butin);
      if (BUTIN[id].brise) id += '*';
      la.push({ i: rng.pick(libres), id });
    }
    g.sale = true;
  };

  g.resoudre = (id, perles) => {
    g.S.resolu[id] = true;
    if (perles) g.gagner(perles);
    g.sale = true;
    g.sauver();
  };
  g.adopter = (p) => {
    g.S.pieuvres.push(p);
    g.sale = true;
    g.sauver();
  };

  // ---------- Objectif et indices ----------
  g.objectif = () => {
    const R = g.S.resolu;
    if (!R.vannes) return ['vannes', 'Relancer le générateur du sas'];
    if (!R.porte) return ['porte', "Entrer dans la cabine de l'épave"];
    if (g.niveau('atelier') < 1) return ['atelier', "Gagner des perles et réparer l'atelier"];
    if (!R.coffre) return ['coffre', 'Ouvrir le coffre du capitaine'];
    if (!R.pince) return ['pince', "Assembler un outil à l'atelier"];
    if (!g.S.pieuvres.includes('boulon')) return ['filet', "Libérer la pieuvre du filet, sur l'épave"];
    if (g.niveau('labo') < 1) return ['labo1', 'Réparer le labo pour avoir une lampe'];
    if (!R.echo) return ['echo', 'Faire chanter le masque de la grotte'];
    if (!R.meduses) return ['meduses', 'Réveiller toutes les méduses'];
    if (!g.S.pris.cristal) return ['cristal', 'Détacher le cristal de glace'];
    if (g.niveau('labo') < 2) return ['labo2', 'Améliorer le labo pour avoir le scaphandre'];
    if (!g.S.badge) return ['badge', 'Ouvrir le volet du Module 7'];
    if (!R.maths) return ['maths', 'Répondre au Professeur Encre'];
    if (!R.radio) return ['radio', "Capter le message de l'équipage"];
    const s = [...SUITE, ...SUITE3].find(([, , faux]) => faux(g));
    if (s) return s;
    return ['libre', `Restaurer la station (${g.restauration()} %)`];
  };
  const C = () => g.S.codes;
  const INDICES = {
    vannes: ["Iris, la pieuvre sur le toit, ne dit pas bonjour : elle te dicte les vannes. Lis le carnet par terre dans le sas.", 'La couleur dit quelle vanne. Le motif dit un nombre : points 1, rayures 2, et on continue en comptant.', () => `Rouge ${C().vannes[0]}, bleu ${C().vannes[1]}, jaune ${C().vannes[2]}, vert ${C().vannes[3]}. Puis tire le levier.`],
    porte: ['La statue à gauche du pont porte un poème. Il donne les règles de la file.', 'Commence par les signes qui sont « à un bout » ou « juste avant ». Élimine les places impossibles.', () => `Le premier signe est ${NOM_SYMB[SYMBOLES[C().porte.perm[0]]]}, le dernier est ${NOM_SYMB[SYMBOLES[C().porte.perm[4]]]}.`],
    atelier: ['Les trouvailles brillent dans les lieux. Le tube du sas les achète.', 'Utilise la loupe pour voir tout ce qui se touche.', () => `Il faut ${T.couts.atelier[0]} perles.`],
    coffre: ["Le journal du capitaine, sur le bureau, explique son code.", "Regarde l'horloge de près, puis compte vraiment les bras sur le portrait.", () => `L'horloge dit ${C().heure[0]} h ${String(C().heure[1]).padStart(2, '0')}, et il reste ${24 - C().brasPerdus} bras.`],
    pince: ["L'affiche de l'atelier montre la forme de l'outil : ça tient, ça rebondit, ça coupe.", "Fouille le tonneau du pont, le tiroir du bureau et le coffre.", () => 'Manche + ressort + lames.'],
    filet: ['Un outil bien solide couperait ce filet.', "Touche la pince dans ton sac, puis le filet, à gauche sur le pont.", () => "Pense aussi à l'aquarium : sans lui, la pieuvre n'a pas de maison."],
    labo1: ['Réparer des objets cassés rapporte 4 fois plus que les vendre cassés.', 'La serre et les pieuvres logées gagnent des perles toutes seules.', () => `Il faut ${T.couts.labo[0]} perles.`],
    echo: ["Touche le masque pour l'écouter. Puis joue sur les cristaux.", "La pierre gravée le dit : la grotte commence par la fin.", () => 'Rejoue la mélodie à l\'envers : la dernière note en premier.'],
    meduses: ['Toucher une méduse change aussi ses deux voisines.', 'Avance dans le cercle et corrige toujours la méduse que tu viens de dépasser.', () => `Touche celles-ci, dans n'importe quel ordre : ${g.aideMeduses()}. La n° 1 est en haut, puis dans le sens de l'horloge.`],
    cristal: ['Il est bien accroché, en bas à droite de la salle des méduses.', 'Il faut le couper.', () => 'Touche la pince dans ton sac, puis le cristal.'],
    labo2: ['Le labo a besoin du cristal de glace et de perles.', 'Répare les boîtes à musique : elles valent cher.', () => `Il faut ${T.couts.labo[1]} perles et le cristal.`],
    badge: ['Le lecteur du couloir attend une carte.', 'Elle était dans le coffre du capitaine.', () => 'Touche le badge dans ton sac, puis le lecteur entre la vitre et la porte.'],
    maths: ['Les motifs sont des nombres. Le Professeur calcule.', 'Compare les exemples : un signe ajoute, un autre enlève, le dernier choisit.', () => 'Bulle = plus. Tache = moins. Couronne = garder le plus grand des deux. On calcule de gauche à droite.'],
    radio: ["La consigne posée sur la console cite quatre endroits déjà visités.", 'Cloche : touche-la et compte les coups. Grotte : la fresque est une phrase de pieuvre. Équipage : compte les noms du mot dans la bouteille verte, en bas de la salle des méduses.', () => `Rouge ${C().cloche}, bleu ${C().fresque}, jaune 5, vert ${C().irisRadio}.`],
    ...indices2(g),
    ...indices3(g),
    libre: ['Tous les chapitres sont finis. Il reste la station à embellir !', 'Le sonar du labo fait revenir les trouvailles plus vite.', () => 'Le gramophone de la Grande Roue est le plus rentable.'],
  };
  g.indices = () => {
    const [id] = g.objectif();
    const n = g.S.indices[id] || 0;
    return { id, n, lus: INDICES[id].slice(0, n).map((x) => (typeof x === 'function' ? x() : x)), prix: g.travaille('encre') ? 0 : T.prixIndices[n] };
  };
  g.acheterIndice = () => {
    const h = g.indices();
    if (h.n >= 3 || g.S.perles < h.prix) return false;
    g.S.perles -= h.prix;
    g.S.indices[h.id] = h.n + 1;
    g.sale = true;
    return true;
  };

  // ---------- Ce que dit Iris ----------
  g.phraseIris = () => {
    const c = C();
    if (!g.S.resolu.vannes) return c.ordreIris.map((i) => [i, c.vannes[i]]);
    if (g.S.resolu.maths && !g.S.resolu.radio) return [[3, c.irisRadio]];
    if (g.S.faits.chaine && !g.S.resolu.anneaux) return g.S.codes2.anneaux.map((n, i) => [i, n]);
    if (g.gris()) return g.rendus() < 3 ? [] : [[3, g.S.codes3.iris]];
    return Object.keys(LIEUX).filter((l) => !LIEUX[l].ch && g.ouvert(l)).map((l) => [COULEURS.indexOf(LIEUX[l].couleur), Math.min(5, g.nbTrouvailles(l))]);
  };

  // ---------- Documents du carnet ----------
  const DOCS = {
    ...docs2(g),
    ...docs3(g),
    maren1: () => ['Carnet de Maren', "Jour 12. Les pieuvres parlent avec leur peau ! Je donne 2 crevettes à Iris : elle devient rayée. J'en donne 5 : des étoiles partout.\n\nJour 14. Une seule crevette : des points. J'en ajoute 2 : les points deviennent des anneaux.\n\nJour 15. Il manque un motif entre les anneaux et les étoiles : les vagues. Elle compte !\n\nEt la couleur ? Elle dit de QUOI Iris parle. Abel refuse de me croire. Pourtant elle connaît notre générateur mieux que lui."],
    poeme: () => ['La statue du Marsouin', `« Cinq signes gardent ma porte,\nde gauche à droite, en file.\n\n${C().porte.indices.map(phraseIndice).join('\n')}\n\nQui se trompe réveille mes planches. »`],
    oriol: () => ['Journal du capitaine Oriol', "Mon code a changé.\n\nD'abord l'heure exacte où tout s'est arrêté, en trois chiffres. Ensuite le nombre de bras de mes trois amies du portrait.\n\nEt qu'on ne me réponde pas vingt-quatre. Moi, je les ai comptés."],
    maren2: () => ['Carnet de Maren, jour 31', "Les pieuvres reviennent chaque nuit devant les hublots. Toujours le même message : elles veulent qu'on descende.\n\nOriol a rangé le badge du Module 7 ici, avec ces vieilles lames. Il a peur qu'on parte sans lui.\n\nMoi je crois qu'elles nous invitent."],
    pierre: () => ['Pierre gravée', '« La grotte rend tout ce que le masque chante.\n\nMais elle est vieille, et elle commence toujours par la fin. »'],
    sacha: () => ['Mot dans une bouteille', "Si quelqu'un lit ceci : nous allons bien !\n\nMaren a tout compris, Oriol a pris son parapluie, Abel râle, Lou chante, et moi je dessine.\n\nOn a suivi la lumière.\n\nSacha"],
    consigne: () => ['Consigne radio', "Fréquence de secours, pour qui viendra après nous :\n\nRouge : les coups de la cloche du Marsouin.\nBleu : ce que dit la fresque de la grotte.\nJaune : combien nous étions (Sacha a mis tous nos noms dans une bouteille).\nVert : demande à Iris. Elle est au courant."],
    final: () => ['Message capté', "« Ici Maren ! Tu as réparé la station ? Formidable !\n\nPersonne n'a disparu. Les pieuvres ont une ville, tout en bas. Elles nous ont invités, et on n'a plus voulu repartir.\n\nAu fait, le tube du sas... c'est nous qui achetions tes trouvailles ! On en avait besoin pour décorer.\n\nFinis la station. On remonte te voir bientôt. Et on ne viendra pas seuls. »"],
  };
  g.doc = (id) => DOCS[id]();
  return g;
}
