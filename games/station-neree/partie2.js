// Chapitre 2, « Le Fantôme d'Octopolis » : lieux, trouvailles, énigmes tirées au sort, textes, indices.
import { rng } from '@kit/index.js';

export const LIEUX2 = {
  ville: { nom: 'Octopolis', vues: ['place', 'marche'], couleur: 'vert', ch: 2, butin: ['corail', 'bijou', 'corail', 'trompette', 'masqueT', 'boite', 'sextant'] },
  theatre: { nom: 'Le Théâtre hanté', vues: ['facade', 'scene'], couleur: 'mauve', ch: 2, butin: ['masqueT', 'trompette', 'bijou', 'trompette', 'couronne', 'corail'] },
  puits: { nom: 'Le Puits sans fond', vues: ['puits', 'nid'], couleur: 'orange', ch: 2, butin: ['bijou', 'telescope', 'couronne', 'masqueT', 'telescope', 'corail'] },
};
export const BUTIN2 = {
  corail: { nom: 'Corail rouge', prix: 34 },
  bijou: { nom: 'Bijou de sirène', prix: 50 },
  masqueT: { nom: 'Masque de théâtre', prix: 66 },
  trompette: { nom: 'Trompette', prix: 210, brise: 40, t: [4, 4] },
  couronne: { nom: 'Couronne', prix: 270, brise: 50, t: [4, 5] },
  telescope: { nom: 'Télescope', prix: 340, brise: 62, t: [5, 5] },
};
export const CACHETTES2 = {
  place: [[180, 560], [370, 590], [500, 560], [268, 300], [462, 616], [40, 540]],
  marche: [[60, 330], [268, 430], [480, 350], [200, 690], [360, 690], [500, 640]],
  facade: [[40, 560], [160, 640], [330, 690], [500, 660], [230, 710], [484, 250]],
  scene: [[80, 230], [470, 240], [250, 610], [60, 690], [330, 700], [500, 690]],
  puits: [[50, 480], [480, 470], [260, 640], [350, 710], [500, 610], [180, 700]],
  nid: [[60, 300], [490, 300], [270, 610], [340, 290], [200, 690], [350, 690]],
};
export const OBJETS2 = { huile: 'Huile lumineuse', billet: 'Billet de théâtre' };

export const PIECES2 = {
  hangar: {
    nom: 'Hangar',
    effets: ['Un vieux sous-marin en morceaux.', 'Le Nautile flotte : ouvre la ville d\'Octopolis.', 'Des phares : ouvre le Théâtre hanté.', 'Un treuil : ouvre le Puits sans fond.'],
  },
  cuisine: {
    nom: 'Cuisine',
    effets: ['Les casseroles ont disparu.', 'La soupe d\'algues se vend bien.', 'Un four ! Toute la ville commande.', 'Le meilleur restaurant des abysses.'],
  },
  musique: {
    nom: 'Salon de musique',
    effets: ['Un piano plein de sable.', 'Le piano joue : musique dans la station.', 'Une harpe en plus. Trouvailles vendues 10 % plus cher.', 'Un orchestre ! Trouvailles vendues 25 % plus cher.'],
  },
  dortoir: {
    nom: 'Dortoir',
    effets: ['Cinq lits cassés.', 'Place pour 2 membres d\'équipage.', 'Place pour 4 membres d\'équipage.', 'Place pour toute l\'équipe, et un petit lit en plus.'],
  },
};
export const EQUIPAGE = {
  abel: { nom: 'Abel', metier: 'mécanicien râleur' },
  lou: { nom: 'Lou', metier: 'chanteuse' },
  sacha: { nom: 'Sacha', metier: 'dessine tout' },
  oriol: { nom: 'Oriol', metier: 'capitaine' },
  maren: { nom: 'Maren', metier: 'parle pieuvre' },
};

// ---------- Témoins : 4 suspects, 4 endroits, 4 objets ----------
export const SUSPECTS = ['Tante Sépia', 'Maestro Ventouse', 'Barnabé', 'Dame Nacre'];
export const ENDROITS = ['au marché', 'au théâtre', 'à la fontaine', 'sur les toits'];
export const TENUS = ['une lanterne', 'un filet', 'une trompette', 'un parapluie'];
const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
const P4 = perms([0, 1, 2, 3]);
const CAS = P4.flatMap((l) => P4.map((o) => ({ l, o })));
const VRAI = {
  ici: (c, s, l) => c.l[s] === l,
  pasIci: (c, s, l) => c.l[s] !== l,
  tient: (c, s, o) => c.o[s] === o,
  pasTient: (c, s, o) => c.o[s] !== o,
  lien: (c, l, o) => c.o[c.l.indexOf(l)] === o,
  pasLien: (c, l, o) => c.o[c.l.indexOf(l)] !== o,
};
export const solutionsTemoins = (ind) => CAS.filter((c) => ind.every(([t, a, b]) => VRAI[t](c, a, b))).length;
function tireTemoins() {
  for (;;) {
    const sol = rng.pick(CAS);
    let la = [];
    for (const t in VRAI) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (VRAI[t](sol, a, b)) la.push([t, a, b]);
    rng.shuffle(la);
    const max = { ici: 1, tient: 1, lien: 2 }; // peu d'indices directs : il faut déduire
    la = la.filter(([t]) => !(t in max) || max[t]-- > 0);
    for (let i = la.length - 1; i >= 0; i--) {
      const reste = la.filter((_, j) => j !== i);
      if (solutionsTemoins(reste) === 1) la = reste;
    }
    if (la.length <= 8) return { l: [...sol.l], o: [...sol.o], indices: la };
  }
}
const phraseTemoin = ([t, a, b]) => ({
  ici: `${SUSPECTS[a]} était ${ENDROITS[b]}.`,
  pasIci: `${SUSPECTS[a]} n'était pas ${ENDROITS[b]}.`,
  tient: `${SUSPECTS[a]} avait ${TENUS[b]}.`,
  pasTient: `${SUSPECTS[a]} n'avait pas ${TENUS[b].replace(/^une? /, 'de ')}.`,
  lien: `${ENDROITS[a][0].toUpperCase() + ENDROITS[a].slice(1)}, on a vu ${TENUS[b]}.`,
  pasLien: `${ENDROITS[a][0].toUpperCase() + ENDROITS[a].slice(1)}, il n'y avait pas ${TENUS[b].replace(/^une? /, 'de ')}.`,
}[t]);

// ---------- Bidons d'huile : [contenances, but] ----------
export const BIDONS = [[[8, 5, 3], 4], [[10, 7, 3], 5], [[12, 8, 5], 6], [[9, 7, 4], 6], [[11, 7, 4], 2]];
export function cheminBidons([caps, but], depart) { // plus court chemin, pour l'indice et les tests
  const cle = (e) => e.join();
  const file = [[depart || [caps[0], 0, 0], []]];
  const vu = new Set([cle(file[0][0])]);
  while (file.length) {
    const [e, ch] = file.shift();
    if (e.includes(but)) return ch;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const v = a === b ? 0 : Math.min(e[a], caps[b] - e[b]);
      if (!v) continue;
      const n = [...e];
      n[a] -= v;
      n[b] += v;
      if (!vu.has(cle(n))) { vu.add(cle(n)); file.push([n, [...ch, [a, b]]]); }
    }
  }
  return null;
}

// ---------- Lanternes : un seul trait qui passe partout ----------
export const TAILLES_LUEURS = [[4, 4, 1], [5, 5, 3], [5, 6, 4]];
export function grilleLueurs(n) {
  const [w, h, trous] = TAILLES_LUEURS[n];
  const but = w * h - trous;
  for (;;) { // promenade au hasard : elle sert de solution
    const ch = [rng.int(0, w * h - 1)];
    const vu = new Set(ch);
    while (ch.length < but) {
      const i = ch[ch.length - 1];
      const libres = (j) => voisins(j, w, h).filter((k) => !vu.has(k));
      const la = libres(i);
      if (!la.length) break;
      // on préfère les cases qui ont peu de sorties : moins d'impasses
      const min = Math.min(...la.map((j) => libres(j).length));
      const j = rng.pick(rng.chance(0.7) ? la.filter((k) => libres(k).length === min) : la);
      ch.push(j);
      vu.add(j);
    }
    if (ch.length === but) return { w, h, cases: [...vu].sort((a, b) => a - b), solution: ch, trace: [ch[0]], fini: false };
  }
}
export const voisins = (i, w, h) => {
  const x = i % w;
  const y = Math.floor(i / w);
  const la = [];
  if (x > 0) la.push(i - 1);
  if (x < w - 1) la.push(i + 1);
  if (y > 0) la.push(i - w);
  if (y < h - 1) la.push(i + w);
  return la;
};

// ---------- Anneaux du puits : chaque bouton en entraîne un autre ----------
export const tournerAnneaux = (a, b) => {
  const n = [...a];
  if (b === 0) { n[0] += 1; n[1] += 1; }
  if (b === 1) { n[1] += 1; n[2] += 1; }
  if (b === 2) { n[2] += 1; n[0] += 4; }
  return n.map((x) => x % 6);
};
export function aideAnneaux(a, but) {
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (let k = 0; k < 6; k++) {
    let e = a;
    [i, j, k].forEach((n, b) => { for (let q = 0; q < n; q++) e = tournerAnneaux(e, b); });
    if (e.every((x, q) => x === but[q])) return [i, j, k];
  }
  return null;
}

export function tirage2() {
  const mesure = [];
  while (mesure.length < 4) { const x = rng.int(0, 5); if (x !== mesure[mesure.length - 1]) mesure.push(x); }
  const habitants = [];
  while (habitants.length < 5) { const n = rng.int(14, 35); if (!habitants.includes(n)) habitants.push(n); }
  const but = [rng.int(0, 5), rng.int(0, 5), rng.int(0, 5)];
  let anneaux;
  do anneaux = [rng.int(0, 5), rng.int(0, 5), rng.int(0, 5)]; while ((aideAnneaux(anneaux, but) || [0]).reduce((x, y) => x + y, 0) < 5);
  return {
    habitants, // numéros des maisons : Maren est la 3e de la liste
    bidons: rng.int(0, BIDONS.length - 1),
    partition: { mesure, saut: rng.pick([1, 2, 4, 5]) },
    temoins: tireTemoins(),
    anneaux: but,
    anneauxDepart: anneaux,
  };
}
export const notePartition = (p, i) => (p.mesure[i % 4] + p.saut * Math.floor(i / 4)) % 6;

// ---------- Étapes du chapitre ----------
export const SUITE = [
  ['hangar1', 'Réparer le hangar, sous la station', (g) => g.niveau('hangar') < 1],
  ['adresse', 'Sonner chez Maren, à Octopolis', (g) => !g.S.resolu.adresse],
  ['bouchon', 'Aider Abel : son baril fuit, au marché', (g) => !g.S.faits.bouchon],
  ['huile', "Mesurer l'huile lumineuse", (g) => !g.S.resolu.huile],
  ['balance', 'Trouver la fausse perle de Tante Sépia', (g) => !g.S.resolu.balance],
  ['hangar2', 'Installer des phares au hangar', (g) => g.niveau('hangar') < 2],
  ['lanterne', 'Rallumer la lanterne du théâtre', (g) => !g.S.faits.lanterne],
  ['portier', 'Convaincre Barnabé, le portier', (g) => !g.S.faits.billet],
  ['affiche', 'Remettre l\'affiche en ordre', (g) => !g.S.resolu.affiche],
  ['baguette', 'Trouver une baguette pour le Maestro', (g) => !g.S.faits.baguette],
  ['partition', "Finir la mélodie de l'orgue", (g) => !g.S.resolu.partition],
  ['temoins', 'Interroger les suspects, sur la place', (g) => !g.S.resolu.temoins],
  ['hangar3', 'Installer un treuil au hangar', (g) => g.niveau('hangar') < 3],
  ['chaine', 'Ouvrir la chaîne du puits', (g) => !g.S.faits.chaine],
  ['anneaux', 'Aligner les trois anneaux du puits', (g) => !g.S.resolu.anneaux],
  ['lueurs', 'Rallumer les lanternes du nid', (g) => !g.S.resolu.lueurs],
];

const nombre = (n) => ['uni', 'points', 'rayures', 'anneaux', 'vagues', 'étoiles'][n];
export function indices2(g) {
  const c = () => g.S.codes2;
  const T = g.T;
  const prix = (p, n) => () => `Il faut ${T.couts[p][n]} perles. Les objets réparés rapportent le plus.`;
  return {
    hangar1: ['Une trappe est ouverte en bas de la station. Touche « Descendre ».', 'Le hangar est en haut à gauche de la nouvelle aile.', prix('hangar', 0)],
    adresse: ["Le panneau de la place donne l'adresse de chacun, en langue de pieuvre. Sacha a laissé un croquis sur le banc.", 'Les pieuvres comptent par paquets de 6. Premier signe : combien de paquets. Deuxième signe : le reste.', () => { const n = c().habitants[2]; return `Maren : ${nombre(Math.floor(n / 6))} puis ${nombre(n % 6)}. Donc ${Math.floor(n / 6)} x 6 + ${n % 6} = ${n}.`; }],
    bouchon: ["Le baril d'Abel a un trou. Il faut quelque chose de rond pour le boucher.", "Un bouchon traîne au fond du tonneau, sur le pont du Marsouin. Touche le tonneau deux fois si besoin.", () => 'Touche le bouchon dans ton sac, puis le baril au marché.'],
    huile: ['Verser remplit un bidon, ou vide l\'autre. Rien ne se perd.', 'Remplis un bidon moyen, puis verse-le dans le petit : ce qui reste est utile.', () => `Verse dans cet ordre : ${cheminBidons(BIDONS[c().bidons]).map(([a, b]) => `${a + 1} vers ${b + 1}`).join(', ')}. (Recommence d'abord à zéro.)`],
    balance: ['La fausse perle est plus légère. Tu as deux pesées.', 'Ne compare pas deux groupes de 4. Pense à trois groupes égaux.', () => "Pèse 1-2-3 contre 4-5-6. Garde le groupe le plus léger (ou 7-8-9 si c'est égal). Puis pèse une perle contre une autre de ce groupe."],
    hangar2: ['Les trompettes et les boîtes à musique réparées valent cher.', "La cuisine et le dortoir rapportent des perles sans rien faire.", prix('hangar', 1)],
    lanterne: ['Il fait bien trop noir devant ce théâtre.', "L'huile lumineuse d'Abel brûle très bien.", () => "Touche l'huile dans ton sac, puis la lanterne à droite de la façade."],
    portier: ['Barnabé est très strict. Il veut quelque chose.', 'Tante Sépia t\'a donné un papier, au marché.', () => 'Touche le billet dans ton sac, puis Barnabé.'],
    affiche: ['Seule une pièce voisine du trou peut glisser.', 'Fais d\'abord toute la ligne du haut, puis n\'y touche plus.', () => 'Ensuite la colonne de gauche. Il ne reste alors que 4 cases à faire tourner.'],
    baguette: ['Un chef d\'orchestre sans baguette, ça ne va pas. Quelque chose de fin et de brillant ?', "Les tiroirs du capitaine Oriol, dans l'épave, cachent une cuillère d'argent.", () => 'Touche la cuillère dans ton sac, puis le Maestro.'],
    partition: ['Compare la première ligne et la deuxième, note par note.', 'Chaque ligne avance du même nombre de pas. Après les étoiles, on revient à uni.', () => `La dernière ligne : ${[12, 13, 14, 15].map((i) => nombre(notePartition(c().partition, i))).join(', ')}.`],
    temoins: ['Relis les témoignages. Commence par les phrases les plus sûres.', 'Quand un endroit ou un objet est pris, les autres ne peuvent plus l\'avoir.', () => SUSPECTS.map((s, i) => `${s} : ${ENDROITS[c().temoins.l[i]]}, ${TENUS[c().temoins.o[i]]}`).join('. ') + '.'],
    hangar3: ['Couronnes et télescopes : le théâtre en est plein.', "Le salon de musique fait monter tous les prix de vente.", prix('hangar', 2)],
    chaine: ['Cette chaîne est rouillée. Elle ne tiendrait pas face à un bon outil.', 'Tu as coupé un filet avec quelque chose, non ?', () => 'Touche la pince dans ton sac, puis la chaîne.'],
    anneaux: ['Iris connaît les trois signes. Va la voir sur le toit, ou avec le bouton « Voir Iris ».', 'Chaque bouton fait bouger deux anneaux. Règle-les un par un en comptant.', () => { const a = aideAnneaux(g.S.anneaux || c().anneauxDepart, c().anneaux) || [0, 0, 0]; return `Depuis ta position : bouton rouge ${a[0]} fois, bleu ${a[1]} fois, jaune ${a[2]} fois.`; }],
    lueurs: ['Le trait doit passer une seule fois par chaque lanterne.', "Occupe-toi d'abord des coins et des culs-de-sac.", () => (g.memo?.lueurs ? `Chemin (colonne, ligne) : ${g.memo.lueurs.solution.map((i) => `${(i % g.memo.lueurs.w) + 1},${Math.floor(i / g.memo.lueurs.w) + 1}`).join(' ; ')}.` : "Entre d'abord dans le nid, puis touche les lanternes.")],
  };
}

export function docs2(g) {
  return {
    croquis: () => ['Croquis de Sacha', ''], // dessiné à part
    maren3: () => ["L'affaire du fantôme", "Enfin te voilà ! Je suis Maren.\n\nOn devait remonter te voir, mais il y a un souci : un fantôme hante Octopolis. Chaque nuit, il vole des lanternes. Sans lumière, les pieuvres ont peur, et nous, on ne peut pas les laisser.\n\nAbel est au marché. Lou a disparu près du théâtre. Oriol surveille le vieux puits.\n\nAide-nous à démasquer ce fantôme !"],
    temoins: () => ['Témoignages', `La nuit du vol, chacun était à un endroit différent, avec un objet différent.\n\n${g.S.codes2.temoins.indices.map((i) => `- ${phraseTemoin(i)}`).join('\n')}`],
    dessin: () => ['Un dessin d\'enfant', "Trouvé sous le drap du fantôme. Huit petits bras, une lune, et quelques mots maladroits :\n\n« Il fé tro noir ou jabite.\nJe les rendré.\nPromi. »\n\nEt une flèche, vers le bas. Vers le puits."],
    oriol2: () => ['Oriol, au bord du puits', "J'ai tout entendu depuis ma chaise. Ce fantôme renifle, il chantonne, et il a fait tomber une tartine.\n\nUn vrai fantôme ne mange pas de tartines. Foi de capitaine.\n\nPour les anneaux, ta copine Iris connaît les signes. Elle est née ici, tu savais ?"],
    final2: () => ['Le fantôme démasqué', "Sous le drap : Pépin, le plus petit des krakens ! Il avait peur du noir, tout seul au fond du puits. Alors il prenait les lanternes.\n\nTante Sépia a pleuré. Barnabé aussi, mais il dit que non.\n\nLa ville a décidé : Pépin aura sa propre lanterne, et un lit dans ta station. L'équipage remonte avec toi.\n\nEt ce soir, il y a une fête. Tu es l'invitée d'honneur.\n\nMaren"],
  };
}
