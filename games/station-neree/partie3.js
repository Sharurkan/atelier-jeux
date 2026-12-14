// Chapitre 3, « Le Carnaval sans couleurs » : lieux, trouvailles, énigmes, textes, indices.
import { rng } from '@kit/index.js';

export const LIEUX3 = {
  carnaval: { nom: 'Le Carnaval englouti', vues: ['guichet', 'manege'], couleur: 'rouge', ch: 3, butin: ['pomme', 'peluche', 'ballon', 'robot', 'pomme', 'trompette'] },
  palais: { nom: 'Le Palais des Miroirs', vues: ['miroirs', 'coulisse'], couleur: 'bleu', ch: 3, butin: ['peluche', 'robot', 'cheval', 'ballon', 'couronne', 'cheval'] },
  granderoue: { nom: 'La Grande Roue', vues: ['roue', 'sommet'], couleur: 'jaune', ch: 3, butin: ['ballon', 'cheval', 'gramophone', 'peluche', 'gramophone', 'robot'] },
};
export const BUTIN3 = {
  pomme: { nom: "Pomme d'amour", prix: 80 },
  peluche: { nom: 'Peluche de poulpe', prix: 110 },
  ballon: { nom: 'Ballon-méduse', prix: 140 },
  robot: { nom: 'Robot à clef', prix: 460, brise: 85, t: [4, 5] },
  cheval: { nom: 'Petit cheval de bois', prix: 580, brise: 105, t: [5, 5] },
  gramophone: { nom: 'Gramophone', prix: 720, brise: 130, t: [5, 5] },
};
export const CACHETTES3 = {
  guichet: [[60, 330], [486, 400], [230, 640], [350, 690], [480, 660], [90, 700]],
  manege: [[46, 420], [500, 430], [60, 640], [200, 710], [350, 706], [500, 690]],
  miroirs: [[270, 630], [60, 640], [480, 640], [180, 710], [370, 710], [270, 90]],
  coulisse: [[500, 330], [270, 620], [400, 690], [70, 690], [190, 700], [490, 600]],
  roue: [[40, 300], [500, 300], [60, 640], [400, 690], [490, 620], [200, 710]],
  sommet: [[60, 200], [480, 200], [60, 560], [490, 560], [180, 700], [380, 700]],
};
export const OBJETS3 = { ticket: "Ticket d'entrée", manivelle: 'Manivelle', flaconR: 'Flacon de rouge', flaconB: 'Flacon de bleu', flaconJ: 'Flacon de jaune' };
export const FLACONS = ['flaconR', 'flaconB', 'flaconJ'];
export const PIECES3 = {
  quai: {
    nom: 'Quai aux méduses',
    effets: ['Une méduse-ballon dégonflée.', 'La méduse-ballon vole : ouvre le Carnaval englouti.', 'Une boussole : ouvre le Palais des Miroirs.', 'Des ailes : ouvre la Grande Roue.'],
  },
  jeux: {
    nom: 'Salle de jeux',
    effets: ['Des machines éteintes.', 'Joue quand tu veux : chaque partie gagnée rapporte des perles.', 'De plus gros lots.', 'Le jackpot des abysses.'],
  },
  boutique: {
    nom: 'Boutique',
    effets: ['Un comptoir vide.', 'On y vend des souvenirs, même sans toi.', 'Une vitrine : les clients font la queue.', 'La boutique la plus chic des abysses.'],
  },
  nurserie: {
    nom: 'Nurserie',
    effets: ['Des œufs tout seuls dans le noir.', 'Deux bébés pieuvres ! Tous les revenus +10 %.', 'Quatre bébés pieuvres : revenus +20 %.', 'Six bébés pieuvres : revenus +35 %.'],
  },
};

// ---------- Guichet : trouver 4 couleurs dans l'ordre ----------
export const COUL6 = ['rouge', 'bleu', 'jaune', 'vert', 'orange', 'mauve'];
export const NOM6 = ['rouge', 'bleu', 'jaune', 'vert', 'orange', 'mauve'];
export const codeGuichet = () => rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4);
export const reponseGuichet = (code, essai) => { // [bien placés, mal placés]
  const bien = essai.filter((c, i) => c === code[i]).length;
  return [bien, essai.filter((c) => code.includes(c)).length - bien];
};

// ---------- Paires ----------
export const CARTES = ['hippo', 'poisson', 'crabe', 'tortue', 'etoile', 'coquillage', 'ancre', 'ballon'];
export const tirePaires = () => rng.shuffle([...CARTES.keys(), ...CARTES.keys()]);

// ---------- Wagons : [x, y, longueur, vertical]. Le premier (l'hippocampe) sort à droite. ----------
export const NIVEAUX_WAGONS = [ // calculés à l'avance : 11 à 18 coups
  [[0, 2, 2, 0], [4, 3, 2, 1], [0, 1, 3, 0], [1, 4, 3, 0], [2, 2, 2, 1], [3, 0, 2, 1], [4, 0, 2, 0], [0, 4, 2, 1], [5, 1, 2, 1], [1, 5, 3, 0], [0, 3, 2, 0], [5, 3, 2, 1]],
  [[0, 2, 2, 0], [4, 1, 2, 0], [1, 0, 2, 0], [5, 3, 2, 1], [1, 1, 2, 0], [3, 1, 2, 1], [2, 3, 3, 1], [3, 0, 3, 0], [0, 3, 3, 1], [3, 4, 2, 0], [3, 3, 2, 0]],
  [[0, 2, 2, 0], [2, 4, 2, 0], [5, 2, 3, 1], [3, 0, 3, 0], [4, 3, 3, 1], [4, 1, 2, 1], [0, 5, 3, 0], [1, 0, 2, 1], [3, 1, 2, 1], [0, 3, 2, 1], [2, 1, 2, 1], [2, 3, 2, 0]],
  [[1, 2, 2, 0], [2, 1, 2, 0], [2, 0, 2, 0], [4, 2, 3, 1], [2, 4, 2, 1], [0, 4, 2, 0], [5, 3, 2, 1], [4, 0, 2, 0], [3, 5, 2, 0], [0, 1, 2, 1], [1, 3, 3, 0], [4, 1, 2, 0]],
  [[1, 2, 2, 0], [1, 4, 2, 1], [3, 4, 2, 0], [4, 1, 2, 0], [2, 4, 2, 1], [1, 0, 2, 0], [3, 5, 3, 0], [0, 0, 3, 1], [5, 2, 3, 1], [4, 2, 2, 1], [0, 3, 3, 0], [3, 0, 2, 0]],
  [[0, 2, 2, 0], [4, 3, 2, 1], [0, 1, 3, 0], [1, 4, 3, 0], [2, 2, 2, 1], [3, 0, 2, 1], [4, 0, 2, 0], [0, 4, 2, 1], [5, 1, 2, 1], [1, 5, 3, 0], [0, 3, 2, 0], [5, 3, 2, 1]],
];
export function coupsWagons(w) {
  const pris = new Array(36).fill(false);
  for (const [x, y, l, v] of w) for (let k = 0; k < l; k++) pris[(y + (v ? k : 0)) * 6 + x + (v ? 0 : k)] = true;
  const la = [];
  w.forEach(([x, y, l, v], i) => {
    const p = v ? y : x;
    const libre = (q) => q >= 0 && q < 6 && !pris[v ? q * 6 + x : y * 6 + q];
    for (let d = 1; libre(p - d); d++) la.push([i, p - d]);
    for (let d = 1; libre(p + l - 1 + d); d++) la.push([i, p + d]);
  });
  return la;
}
export const poserWagon = (w, [i, p]) => w.map((c, k) => (k !== i ? c : c[3] ? [c[0], p, c[2], c[3]] : [p, c[1], c[2], c[3]]));
export function resoudreWagons(w) {
  const cle = (x) => x.map((c) => (c[3] ? c[1] : c[0])).join('');
  const vu = new Set([cle(w)]);
  const file = [[w, null, null]]; // état, coup, parent
  for (let n = 0; n < file.length; n++) {
    const [e] = file[n];
    if (e[0][0] === 4) { const ch = []; for (let q = file[n]; q[1]; q = q[2]) ch.unshift(q[1]); return ch; }
    for (const c of coupsWagons(e)) {
      const s = poserWagon(e, c);
      const k = cle(s);
      if (!vu.has(k)) { vu.add(k); file.push([s, c, file[n]]); }
    }
  }
  return null;
}

// ---------- Rayon et miroirs (6 x 6). d : 0 haut, 1 droite, 2 bas, 3 gauche. Miroir 0 = « / », 1 = « \ » ----------
const PAS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const COTE = 6;
export function rayon(r) {
  let x = 0;
  let y = r.entree;
  let d = 1;
  const cases = [];
  for (let n = 0; n < 160 && x >= 0 && y >= 0 && x < COTE && y < COTE; n++) {
    const i = y * COTE + x;
    cases.push(i);
    if (r.miroirs[i] !== undefined) d = r.miroirs[i] ? 3 - d : d ^ 1;
    x += PAS[d][0];
    y += PAS[d][1];
  }
  return { cases, fin: [x, y], gagne: x === r.sortie[0] && y === r.sortie[1] && r.cristaux.every((i) => cases.includes(i)) };
}
export function tireRayon() {
  for (;;) {
    const entree = rng.int(0, COTE - 1);
    let [x, y, d] = [0, entree, 1];
    const miroirs = {};
    const vus = [];
    let droit = 0;
    let ok = true;
    while (x >= 0 && y >= 0 && x < COTE && y < COTE) {
      const i = y * COTE + x;
      if (vus.includes(i)) { ok = false; break; }
      vus.push(i);
      if (droit > 0 && rng.chance(0.5)) { const m = rng.int(0, 1); miroirs[i] = m; d = m ? 3 - d : d ^ 1; droit = 0; } else droit++;
      x += PAS[d][0];
      y += PAS[d][1];
    }
    const droits = vus.filter((i) => miroirs[i] === undefined);
    const n = Object.keys(miroirs).length;
    if (!ok || n < 6 || n > 9 || droits.length < 4 || (x < 0 && y === entree)) continue;
    const solution = { ...miroirs };
    const cristaux = rng.shuffle(droits).slice(0, 3);
    const vides = rng.shuffle([...Array(COTE * COTE).keys()].filter((i) => !vus.includes(i))).slice(0, 6);
    for (const i of vides) { miroirs[i] = rng.int(0, 1); }
    const r = { entree, sortie: [x, y], cristaux, solution, miroirs, fini: false };
    do for (const i in solution) miroirs[i] = rng.int(0, 1); while (rayon(r).gagne || rayon(r).cases.length > 14);
    return r;
  }
}

// ---------- Reflets : 12 pieuvres, 5 reflets faux ----------
const HUM = ['content', 'triste'];
const CHAP = ['noeud', 'casque', 'feuille', 'lunettes', 'foulard', 'casquette', 'bonnet', 'perles', null];
const COLS = ['primary', 'orange', 'mousse', 'violet', 'glace', 'secondary', 'accent', 'danger'];
export function tireReflets() {
  const vrais = Array.from({ length: 12 }, () => ({ col: rng.pick(COLS), n: rng.int(0, 5), chapeau: rng.pick(CHAP), humeur: rng.pick(HUM), dort: rng.chance(0.2) }));
  const faux = rng.shuffle([...Array(12).keys()]).slice(0, 5);
  const autre = (la, v) => rng.pick(la.filter((x) => x !== v));
  const reflets = vrais.map((p, i) => {
    const k = faux.indexOf(i);
    const q = { ...p };
    if (k === 0) q.col = autre(COLS, p.col);
    if (k === 1) q.n = autre([0, 1, 2, 3, 4, 5], p.n);
    if (k === 2) q.chapeau = autre(CHAP, p.chapeau);
    if (k === 3) q.humeur = p.humeur === 'triste' ? 'content' : 'triste';
    if (k === 4) q.dort = !p.dort;
    if (k === 3) { q.dort = false; p.dort = false; } // la bouche se voit toujours : seule l'humeur change
    return q;
  });
  return { vrais, reflets, faux, trouves: [] };
}

// ---------- Tubes : trier les couleurs (4 doses par tube) ----------
export const verser = (t, a, b) => { // nombre de doses versées de a vers b
  if (a === b || !t[a].length || t[b].length > 3) return 0;
  const c = t[a][t[a].length - 1];
  if (t[b].length && t[b][t[b].length - 1] !== c) return 0;
  let n = 0;
  while (t[a].length && t[a][t[a].length - 1] === c && t[b].length < 4) { t[b].push(t[a].pop()); n++; }
  return n;
};
export const tubesFinis = (t) => t.every((x) => !x.length || (x.length === 4 && x.every((c) => c === x[0])));
export function resoudreTubes(depart) {
  const vu = new Set();
  let n = 0;
  const cherche = (t, ch) => {
    if (tubesFinis(t)) return ch;
    const k = t.map((x) => x.join('')).sort().join('|');
    if (vu.has(k) || ++n > 6000) return null;
    vu.add(k);
    for (let a = 0; a < t.length; a++) {
      if (!t[a].length || (t[a].length === 4 && t[a].every((c) => c === t[a][0]))) continue;
      let vide = false;
      for (let b = 0; b < t.length; b++) {
        if (!t[b].length) { if (vide || t[a].every((c) => c === t[a][0])) continue; vide = true; }
        const s = t.map((x) => [...x]);
        if (!verser(s, a, b)) continue;
        const r = cherche(s, [...ch, [a, b]]);
        if (r) return r;
      }
    }
    return null;
  };
  return cherche(depart.map((x) => [...x]), []);
}
export function tireTubes() {
  for (;;) {
    const d = rng.shuffle([0, 1, 2, 3, 4].flatMap((c) => [c, c, c, c]));
    const t = [0, 1, 2, 3, 4].map((i) => d.slice(i * 4, i * 4 + 4));
    t.push([], []);
    const solution = t.some((x) => x.length && x.every((c) => c === x[0])) ? null : resoudreTubes(t);
    if (solution) return { tubes: t, depart: t.map((x) => [...x]), solution, sel: -1 };
  }
}

// ---------- Vitrail : dessin caché 7 x 7 ----------
export const VITRAUX = [
  ['un cœur', '.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'],
  ['une pieuvre', '..###..', '.#####.', '.#.#.#.', '.#####.', '..###..', '.#####.', '#.#.#.#'],
  ['un poisson', '..##..#', '.####.#', '##.####', '#######', '.####.#', '..##..#', '...#...'],
  ['un parapluie', '...#...', '..###..', '.#####.', '#######', '...#...', '.#.#...', '.###...'],
  ['une ancre', '..###..', '..#.#..', '..###..', '...#...', '#..#..#', '##.#.##', '.#####.'],
];
export const lettres = (n) => VITRAUX[n].slice(1).join('');
export const suites = (la) => { const s = la.map((x) => (x ? '#' : '.')).join('').split('.').filter(Boolean).map((x) => x.length); return s.length ? s : [0]; };
export const ligneDe = (g, i) => [0, 1, 2, 3, 4, 5, 6].map((k) => g[i * 7 + k]);
export const colonneDe = (g, i) => [0, 1, 2, 3, 4, 5, 6].map((k) => g[k * 7 + i]);

export const tirage3 = () => {
  const hippos = rng.int(3, 7);
  return {
    hippos,
    animaux: rng.shuffle([...Array(10).keys()].map((i) => (i < hippos ? 'hippo' : ['poisson', 'crabe', 'tortue'][i % 3]))),
    heure: rng.pick([1, 2, 3, 4, 5, 7, 8, 9]),
    nacelle: rng.int(1, 5),
    nacelles: Array.from({ length: 8 }, () => rng.int(0, 5)),
    eteinte: rng.int(0, 7),
    iris: rng.int(1, 5),
    wagons: rng.int(0, 5),
    vitrail: rng.int(0, VITRAUX.length - 1),
  };
};

// ---------- Étapes ----------
export const SUITE3 = [
  ['quai1', 'Réparer le quai aux méduses, tout en haut', (g) => g.niveau('quai') < 1],
  ['guichet', 'Trouver le code du guichet, au Carnaval', (g) => !g.S.resolu.guichet],
  ['tourniquet', 'Donner le ticket au crabe', (g) => !g.S.faits.tourniquet],
  ['paires', 'Jouer aux paires avec le manège', (g) => !g.S.resolu.paires],
  ['manege', 'Remettre le manège en marche', (g) => !g.S.faits.manege],
  ['wagons', "Faire sortir l'hippocampe", (g) => !g.S.resolu.wagons],
  ['quai2', 'Améliorer le quai : une boussole', (g) => g.niveau('quai') < 2],
  ['lasers', 'Guider la lumière dans le palais', (g) => !g.S.resolu.lasers],
  ['reflets', 'Trouver les reflets qui mentent', (g) => !g.S.resolu.reflets],
  ['tubes', 'Trier les couleurs volées', (g) => !g.S.resolu.tubes],
  ['quai3', 'Améliorer le quai : des ailes', (g) => g.niveau('quai') < 3],
  ['roue', 'Faire tourner la Grande Roue', (g) => !g.S.faits.roue],
  ['picross', 'Réparer le vitrail', (g) => !g.S.resolu.picross],
  ['iris3', 'Rendre ses couleurs à Iris', (g) => FLACONS.some((f) => !g.S.faits[f])],
  ['coeur', "Réveiller le cœur de l'automate", (g) => !g.S.resolu.coeur],
];

export function indices3(g) {
  const c = () => g.S.codes3;
  const prix = (n) => () => `Il faut ${g.T.couts.quai[n]} perles.`;
  const ou = (i, w) => `colonne ${(i % w) + 1}, ligne ${Math.floor(i / w) + 1}`;
  return {
    quai1: ['Il y a un Dôme tout en haut. Touche « Monter », en bas à gauche de la station.', 'Le quai est en haut à gauche du Dôme.', prix(0)],
    guichet: ["L'étoile dit : bonne couleur, bonne place. Le rond dit : bonne couleur, mauvaise place.", 'Les 4 couleurs sont toutes différentes. Change une ou deux couleurs à la fois.', () => (g.memo.guichet ? `Les deux premières couleurs : ${g.memo.guichet.code.slice(0, 2).map((x) => NOM6[x]).join(', puis ')}.` : "Touche d'abord le guichet.")],
    tourniquet: ['Le crabe garde le tourniquet.', 'Le guichet vient de te donner un papier.', () => 'Touche le ticket dans ton sac, puis le crabe.'],
    paires: ['Retourne deux cartes. Si elles sont pareilles, elles restent.', 'Au bout de 5 erreurs, deux cartes changent de place. Commence par les coins.', () => "D'accord : à partir de maintenant, le manège ne mélange plus rien."],
    manege: ["Le manège n'a plus de courant, mais il a un trou carré sur le côté.", 'Le jeu des paires t\'a donné un outil qui tourne.', () => 'Touche la manivelle dans ton sac, puis le manège.'],
    wagons: ['Un wagon avance seulement dans sa longueur. Touche-le, puis touche une case libre devant lui.', "Regarde ce qui bloque la sortie, puis ce qui bloque ce bloqueur.", () => g.aideWagons()],
    quai2: ['Les robots et les chevaux réparés valent une fortune.', 'La salle de jeux paie à chaque partie gagnée.', prix(1)],
    lasers: ['Touche un miroir pour le tourner. Le rayon doit passer par les 3 cristaux.', 'Pars de la sortie et remonte le chemin.', () => { const r = g.memo.lasers; if (!r) return 'Touche d\'abord la lampe du palais.'; const la = Object.keys(r.solution).filter((i) => r.miroirs[i] !== r.solution[i]); return la.length ? `Miroirs à tourner : ${la.map((i) => ou(i, COTE)).join(' ; ')}.` : 'Tout est bon !'; }],
    reflets: ['Compare chaque pieuvre avec son reflet, juste en dessous.', 'Regarde le chapeau, la couleur, les motifs, la bouche et les yeux.', () => (g.memo.reflets ? `Les menteurs : ${g.memo.reflets.faux.map((i) => `rangée ${i > 5 ? 2 : 1}, place ${(i % 6) + 1}`).join(' ; ')}.` : "Touche d'abord le grand miroir.")],
    tubes: ['On verse une couleur sur la même couleur, ou dans un tube vide.', 'Garde toujours un tube vide le plus longtemps possible.', () => 'Voilà un tube vide en plus ! Ferme puis rouvre les tubes.'],
    quai3: ['Les gramophones sont rares, mais très chers.', 'Boutique et nurserie rapportent sans rien faire.', prix(2)],
    roue: ['La roue est coincée, comme le manège.', 'Elle a le même trou carré.', () => 'Touche la manivelle dans ton sac, puis la Grande Roue.'],
    picross: ['Les nombres disent combien de cases se suivent, dans chaque ligne et chaque colonne.', 'Commence par les grands nombres : 7 remplit toute la ligne. Touche deux fois pour mettre une croix.', () => `C'est ${VITRAUX[c().vitrail][0]}. Lignes 1 à 3 : ${VITRAUX[c().vitrail].slice(1, 4).map((l) => l.replaceAll('#', '■').replaceAll('.', '□')).join('  ')}`],
    iris3: ['Tu as des flacons de couleur dans ton sac.', 'Iris attend sur le toit de la station.', () => 'Touche un flacon dans ton sac, puis Iris. Fais pareil avec les trois.'],
    coeur: ["Le journal de l'automate, dans les coulisses du palais, parle de ses quatre cadrans.", 'Hippocampes : sur le manège, seulement eux. Heure : dans un miroir, tout est à l\'envers. Nacelle : la seule qui est éteinte.', () => `Rouge ${c().hippos}, bleu ${c().heure}, jaune ${c().nacelle}, vert ${c().iris}.`],
  };
}
export function docs3() {
  return {
    maren4: () => ['Le lendemain de la fête', "Au réveil, Iris était toute grise. Boulon, Lichen et le Professeur aussi !\n\nUne pieuvre sans couleurs ne peut plus parler. Iris essaie, et rien ne vient.\n\nCette nuit, Sacha a vu une ombre en chapeau haut de forme, avec un seul œil qui brille. Et une musique de manège venait d'en haut.\n\nIl y avait une fête foraine, autrefois. Elle a coulé il y a très longtemps.\n\nMaren"],
    reglement: () => ['Règlement du Carnaval', "« Pour entrer, devinez mes 4 couleurs, dans l'ordre. Elles sont toutes différentes.\n\nUne étoile : une couleur est à sa place.\nUn rond : une couleur est dans le code, mais ailleurs.\n\nJe ne dis pas laquelle. Ce serait trop facile.\n\nLa Direction »"],
    rouage: () => ["Journal de l'automate", "Jour 12 403. Toujours personne. Mon manège est devenu tout gris.\n\nJour 12 404. J'ai vu la lumière d'une fête, en bas. Des pieuvres de toutes les couleurs ! Je vais en emprunter un peu. Pour repeindre. Alors les enfants reviendront.\n\nSi mon cœur s'arrête, voici ses cadrans :\n\nRouge : les hippocampes de mon manège.\nBleu : l'heure de ma pendule, la vraie.\nJaune : le signe de la nacelle éteinte.\nVert : ce que dit une amie qui a retrouvé ses couleurs.\n\nRouage"],
    final3: () => ['Le voleur de couleurs', "« Je m'appelle Rouage. Je voulais seulement que quelqu'un revienne sur mon manège.\n\nJe ne savais pas que leurs couleurs étaient leur voix. Pardon, Iris. »\n\nIris l'a regardé longtemps. Puis elle est devenue rose avec un cœur dessus.\n\nLes pieuvres ont repeint tout le carnaval, huit pinceaux chacune. Ce soir, le manège tourne, et il y a la queue jusqu'à Octopolis.\n\nRouage a une place dans ta salle de jeux. Il dit que c'est le plus beau jour depuis 12 404 jours."],
  };
}
