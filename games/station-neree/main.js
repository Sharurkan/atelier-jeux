// La Station Nérée : point and click des abysses. Réglages, actions, boucle, interface.
import {
  startGame, createCanvas2D, createUI, input, isTouch, juice, fx2d, tone, rng, fxRng, params, pickLook,
  applyPalette, clamp, damp,
} from '@kit/index.js';
import '@kit/ui.css';
import './style.css';
import { creerPartie, BUTIN, LIEUX, OBJETS, SYMBOLES } from './partie.js';
import { aideAnneaux } from './partie2.js';
import {
  P, initDessin, surCalque, ctx as C, rr, rond, txt, bloc, couper, titre, halo, icone, objet, bouton, panneau, pieuvre, yeux, forme, trace, bancal, brosse, ligne,
} from './dessin.js';
import { fondBase, vieBase, zonesBase, pic, algue } from './base.js';
import { fondLieu, vieLieu, zonesLieu, nuitGrotte, lieuDe } from './lieux.js';
import { ZOOMS, LARGEUR_ZOOM, allumees, question } from './zooms.js';
import './ville.js';
import { fondAile, vieAile, zonesAile, vieTrappe, zoneTrappe } from './aile.js';
import { fondDome, vieDome, zonesDome, boutonsDome, vieEchelle, zoneEchelle } from './dome.js';
import { caseLueur } from './zooms2.js';
import { caseVitrail } from './zooms3.js';
import { brancherActions, memo2, JEUX } from './actions2.js';
import { brancherActions3, memo3 } from './actions3.js';
import { PIECES3 } from './partie3.js';

// ---------- Réglages (à ajuster en jouant) ----------
const TUNING = {
  couts: { // prix des niveaux 1, 2, 3
    atelier: [60, 240, 700], serre: [90, 280, 750], labo: [190, 520, 900], aquarium: [120, 320, 800], chambre: [80, 260, 650],
    hangar: [300, 1100, 2200], cuisine: [320, 900, 1900], musique: [300, 850, 1800], dortoir: [340, 950, 2000],
    quai: [900, 2600, 4800], jeux: [700, 1900, 3800], boutique: [800, 2200, 4200], nurserie: [900, 2400, 4500],
  },
  serre: [0, 14, 34, 80], // perles par minute, par niveau
  salairePieuvre: 18, // perles par minute et par pieuvre logée
  cuisine: [0, 30, 70, 150], // perles par minute, par niveau
  boutique: [0, 60, 140, 300], // perles par minute, par niveau
  lots: [0, 60, 130, 260], // perles par partie gagnée à la salle de jeux
  salaireEquipe: 16, // par membre d'équipage logé
  prixIndices: [0, 10, 25],
  recompenses: { vannes: 30, porte: 20, coffre: 40, pince: 20, boulon: 50, echo: 30, meduses: 50, maths: 60, radio: 300, adresse: 80, huile: 100, balance: 120, affiche: 140, partition: 160, temoins: 220, anneaux: 220, lueurs: 800,
    guichet: 150, paires: 160, wagons: 240, lasers: 200, reflets: 200, tubes: 300, picross: 320, coeur: 1500 },
  repousse: 22, // secondes pour qu'une trouvaille revienne dans un lieu
  trouvaillesMax: 5,
  boulonRepare: 75, // secondes par objet réparé tout seul
  melodies: [3, 4, 5], // notes par manche
  noteDuree: 0.55,
  melangeAffiche: 34, // coups de mélange de l'affiche
  vis: { vitesse: 1.9, parNiveau: 0.22, large: 0.42 }, // aiguille (radians par seconde), demi-zone verte
  absenceMax: 120, // minutes comptées quand le jeu est fermé
  absencePart: 0.5,
};

// Un seul look, demandé par Bryan : dessin animé sombre, vieux mystère, pieuvres toutes rondes.
const LOOKS = {
  mystere: {
    palette: {
      bg: '#0d0b2b', fg: '#f6eed6', primary: '#ff7fae', secondary: '#ffd25e', accent: '#2fa3a0', danger: '#e0455e', muted: '#35406e',
      encre: '#090720', creme: '#f6eed6', panneau: '#2c1f5c', orange: '#ff9447', mousse: '#74a84a', violet: '#7a4bb5', mauve: '#a78ad6', joue: '#ff9dc0',
      lueur: '#b8f27a', glace: '#9be4f2', metal: '#6f7fa6', metal2: '#38406b', bois: '#9c6440', brun: '#5a3550', prune: '#47266b', nuit: '#262052', sarcelle: '#1f6470',
      eau1: '#1d5f78', eau2: '#1e2259', rouge: '#f0526a', bleu: '#4c9cf5', jaune: '#ffd25e', vert: '#63cf7d',
    },
  },
};
const LOOK = pickLook(LOOKS);

// ---------- Mise en place ----------
const W = 540;
const HAUT = 72; // barre du haut
const BAS = 136; // sac + boutons
const SCENE = 752;
const appli = document.getElementById('app');
// Portrait : la hauteur suit l'écran du téléphone.
const H = Math.round(clamp((W * (appli.clientHeight || innerHeight)) / (appli.clientWidth || innerWidth), 960, 1180));
const OY = HAUT + (H - HAUT - BAS - SCENE) / 2; // origine de la scène
const view = createCanvas2D({ width: W, height: H });
applyPalette(LOOK.palette);
initDessin(view.ctx, LOOK.palette);
const ui = createUI();
input.bindPointer(view.canvas, view.toLocal);

const g = creerPartie(TUNING);
const memoNeuve = () => ({ vannes: [0, 0, 0, 0], porte: [0, 1, 2, 3, 4], coffre: [], etabli: [], radio: [0, 0, 0, 0], maths: null, ...memo2(), ...memo3() });
Object.assign(g, {
  appui: null, focus: -1, survol: -1, clavier: false, pile: [], vols: [],
  lampe: { x: 270, y: 380 }, irisE: { scale: 1 }, perlesE: { scale: 1 }, affiche: 0,
  memo: memoNeuve(), aile: 0, anneauA: [0, 0, 0], anneauCible: [0, 0, 0], anneauPose: false,
  vanneA: [0, 0, 0, 0], roueY: [0, 0, 0, 0, 0], cloche: { e: 0, sonne: false },
  echo: { lueur: 0, eclat: [0, 0, 0, 0, 0], seq: null, joue: false, saisi: [], tour: 0, jeton: 0 },
  medE: [0, 0, 0, 0, 0, 0, 0], rideau: { r: 1, actif: false }, zoomE: { scale: 1 }, ambiance: 3,
});

// ---------- Sons ----------
const GAMME = [262, 330, 392, 494, 587];
const SONS = {
  clic: () => tone({ type: 'sine', freq: 520, to: 700, dur: 0.06, vol: 0.2 }),
  non: () => { tone({ type: 'triangle', freq: 190, to: 130, dur: 0.16, vol: 0.28 }); tone({ type: 'triangle', freq: 150, to: 95, dur: 0.2, vol: 0.26, delay: 0.13 }); },
  ouvre: () => tone({ type: 'sine', freq: 300, to: 620, dur: 0.12, vol: 0.18 }),
  ferme: () => tone({ type: 'sine', freq: 560, to: 280, dur: 0.1, vol: 0.15 }),
  prend: () => { tone({ type: 'sine', freq: 620, to: 1240, dur: 0.12, vol: 0.22 }); tone({ type: 'triangle', freq: 1480, dur: 0.14, vol: 0.12, delay: 0.08 }); },
  perles: () => [880, 1175, 1568].forEach((f, i) => tone({ type: 'sine', freq: f, dur: 0.14, vol: 0.18, vary: 0.02, delay: i * 0.05 })),
  tresor: () => [392, 494, 587, 784].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.22, vol: 0.2, vary: 0, delay: i * 0.08 })),
  gagne: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.34, vol: 0.2, vary: 0, delay: i * 0.1 })),
  travaux: () => { for (let i = 0; i < 4; i++) tone({ noise: true, freq: 1500, to: 300, dur: 0.09, vol: 0.34, delay: i * 0.13 }); SONS.tresor(); },
  mecanique: () => { tone({ type: 'square', freq: 150, to: 210, dur: 0.06, vol: 0.1 }); tone({ noise: true, freq: 900, to: 300, dur: 0.06, vol: 0.2 }); },
  peur: () => { tone({ type: 'sine', freq: 520, to: 340, dur: 0.7, vol: 0.14, attack: 0.1 }); tone({ type: 'sine', freq: 548, to: 352, dur: 0.75, vol: 0.12, attack: 0.1 }); },
  cloche: () => { tone({ type: 'sine', freq: 392, dur: 1.2, vol: 0.32, vary: 0 }); tone({ type: 'sine', freq: 933, dur: 0.7, vol: 0.12, vary: 0 }); },
  pieuvre: () => { tone({ type: 'sine', freq: 420, to: 840, dur: 0.12, vol: 0.2 }); tone({ type: 'sine', freq: 760, to: 520, dur: 0.14, vol: 0.18, delay: 0.12 }); },
  indice: () => [660, 990].forEach((f, i) => tone({ type: 'sine', freq: f, dur: 0.2, vol: 0.18, delay: i * 0.1 })),
  plouf: () => { tone({ noise: true, freq: 700, to: 120, dur: 0.5, vol: 0.28 }); tone({ type: 'sine', freq: 260, to: 90, dur: 0.4, vol: 0.2 }); },
};
g.son = (n) => SONS[n]?.();
g.secoue = (k) => juice.shake(k, 12);

// ---------- Effets ----------
const etincelles = (x, y, cols = [P.secondary, P.creme], count = 16) => fx2d.burst({ x, y, count, colors: cols, speed: [50, 240], size: [3, 7], shape: 'circle', life: [0.35, 0.8] });
g.vole = (id, x, y) => { // de la scène vers le sac
  const v = { id, x, y: y + OY, s: 1.1 };
  etincelles(v.x, v.y);
  g.vols.push(v);
  juice.tween(v, { y: v.y - 46, s: 1.7 }, 0.22, juice.ease.outBack, () => juice.tween(v, { x: OBJETS[id] ? 60 : 500, y: H - 104, s: 0.5 }, 0.42, juice.ease.inQuad, () => { g.vols.splice(g.vols.indexOf(v), 1); }));
};
function gain(n, x, y) {
  g.gagner(n);
  fx2d.text(x, y, `+${n}`, { color: P.secondary, size: 32, rise: 70, life: 1.1 });
  etincelles(x, y, [P.creme, P.secondary], 22);
  juice.punch(g.perlesE, 'scale', 0.35);
  g.son('perles');
}
function victoire(id, texte) {
  g.resoudre(id);
  gain(TUNING.recompenses[id], W / 2, H * 0.42);
  g.son('gagne');
  juice.flash(P.lueur, 0.4, 0.4);
  g.dire(texte, 6);
}
function rate(texte) {
  g.son('non');
  juice.shake(0.45, 12);
  juice.flash(P.danger, 0.25, 0.3);
  if (texte) g.dire(texte);
}

Object.assign(g, { etincelles, gain, victoire, rate, fermerTout: () => fermerTout(), reparerObjet: (id) => reparerObjet(id) });
brancherActions(g, TUNING);
brancherActions3(g, TUNING);

// ---------- Fenêtres et déplacements ----------
g.ouvrir = (id, args = {}) => {
  const z = { id, ...args };
  if (g.zoom) g.pile.push(g.zoom);
  g.zoom = z;
  g.msg.t = 0;
  g.focus = -1;
  g.preparer(id);
  if (id === 'maths' && !g.memo.maths) g.memo.maths = { n: 0, q: question(0) };
  if (id === 'iris') g.son('pieuvre'); else g.son('ouvre');
  juice.punch(g.zoomE, 'scale', -0.08, 0.3);
  g.sale = true;
};
g.fermer = () => {
  const z = g.zoom;
  g.zoom = g.pile.pop() || null;
  g.focus = -1;
  g.son('ferme');
  g.sale = true;
  if (z?.id === 'assembler') g.memo.etabli = [];
  if (z?.id === 'doc' && z.doc === 'final' && !g.S.fin) { g.S.fin = true; g.pile = []; g.ouvrir('fin'); g.son('gagne'); g.sauver(); }
  if (z?.id === 'fin') g.dire('Toc, toc, toc... Ça vient de SOUS la station ! Une trappe s\'est ouverte, en bas.', 8);
  if (z?.id === 'doc' && z.doc === 'final2' && !g.S.fin2 && g.S.resolu.lueurs) { g.S.fin2 = true; g.pile = []; g.ouvrir('fin2'); g.son('gagne'); g.sauver(); }
  if (z?.id === 'doc' && z.doc === 'final3' && !g.S.fin3 && g.S.resolu.coeur) { g.S.fin3 = true; g.pile = []; g.ouvrir('fin3'); g.son('gagne'); g.sauver(); }
  if (z?.id === 'fin3') g.dire('Rouage fait tourner le manège. Les bébés pieuvres veulent encore un tour !', 7);
  if (z?.id === 'fin2') g.dire('La fête commence sur la place ! Et la station peut encore s\'embellir.', 7);
};
function fermerTout() { g.zoom = null; g.pile = []; g.sale = true; }
// Volet rond de dessin animé entre deux écrans.
function rideau(fn) {
  if (g.rideau.actif) return;
  g.rideau.actif = true;
  g.son('plouf');
  juice.tween(g.rideau, { r: 0 }, 0.32, juice.ease.inQuad, () => {
    fn();
    g.sale = true;
    juice.tween(g.rideau, { r: 1 }, 0.4, juice.ease.outQuad, () => { g.rideau.actif = false; });
  });
}
const ARRIVEES = {
  pont: "Le Marsouin, un vieux bateau. On dirait qu'on t'observe...",
  cabine: 'La cabine du capitaine. La poussière a deux ans, au moins.',
  entree: 'La lampe éclaire où tu touches. Et ce gros masque... il respire ?',
  salle: 'Des méduses éteintes, et au milieu, quelqu\'un qui ronfle.',
  couloir: 'Module 7. Toc, toc, toc. Ça vient de derrière le volet.',
  controle: "La salle de contrôle. Cinq crochets, zéro scaphandre.",
  place: 'Octopolis ! Presque toutes les fenêtres sont éteintes. Quelque chose de blanc file sur un toit...',
  marche: 'Le marché. Abel est là ! Il fait semblant de ne pas être content.',
  facade: 'Le théâtre hanté. Il fait très noir, et la porte grince toute seule.',
  scene: 'La scène. Un chef d\'orchestre sans baguette, et un chant, quelque part dessous.',
  puits: 'Le puits sans fond. Trois anneaux, une grosse chaîne, et Oriol dans sa chaise.',
  guichet: 'Une fête foraine, toute grise. Et une ombre en chapeau vient de passer...',
  manege: 'Un manège arrêté. Ses bêtes regardent toutes dans la même direction : toi.',
  miroirs: 'Le palais des miroirs. Cent fois toi. Et un reflet qui n\'est pas le tien.',
  coulisse: 'Les coulisses ! Des tubes, des flacons... C\'est ici que finissent les couleurs. Et Sacha est déjà là.',
  roue: 'La Grande Roue. Tout en haut, quelque chose fait tic, tac.',
  sommet: 'Quelqu\'un t\'attend. Un œil rond, un grand chapeau...',
  nid: 'Des dizaines de lanternes. Et le fantôme... Il pleure ?',
};
g.aller = (vue) => rideau(() => {
  fermerTout();
  g.tenu = null;
  g.echo.jeton++;
  g.echo.joue = false;
  if (!vue && g.vue) g.aile = (LIEUX[lieuDe(g.vue)].ch || 1) - 1;
  if (vue === 'puits') g.poserAnneaux();
  g.vue = vue;
  g.ecran = vue ? 'lieu' : 'base';
  g.lampe.x = 270;
  g.lampe.y = 380;
  if (vue && !g.S.vu[vue]) { g.S.vu[vue] = true; g.dire(ARRIVEES[vue], 6); } else g.msg.t = 0;
  if (vue === 'salle' && !g.S.meduses) melangerMeduses();
  g.sauver();
});
g.changerAile = (n = 1 - g.aile) => rideau(() => { // 0 station, 1 aile basse, 2 dôme
  g.aile = n;
  if (n === 2 && !g.S.vu.dome) { g.S.vu.dome = true; g.dire('Un vieux dôme de verre, et une méduse-ballon toute dégonflée. Répare le quai pour t\'envoler !', 8); } else if (n === 1 && !g.S.vu.aile) { g.S.vu.aile = true; g.dire('Une aile oubliée ! Et un vieux sous-marin, le Nautile. Répare le hangar pour le remettre à l\'eau.', 8); } else g.msg.t = 0;
});

// ---------- Énigmes ----------
g.calin = () => {
  juice.punch(g.irisE, 'scale', 0.14, 0.5);
  g.son('pieuvre');
  fx2d.text(W / 2 + fxRng.range(-70, 70), H / 2 - 170, '♥', { color: P.primary, size: 46, rise: 80, life: 1 });
};
g.tournerVanne = (i) => {
  g.memo.vannes[i] = (g.memo.vannes[i] + 1) % 6;
  juice.tween(g.vanneA, { [i]: Math.round((g.vanneA[i] + Math.PI / 3) / (Math.PI / 3)) * (Math.PI / 3) }, 0.25, juice.ease.outBack);
  g.son('mecanique');
};
g.essayerVannes = () => {
  if (g.memo.vannes.every((v, i) => v === g.S.codes.vannes[i])) {
    fermerTout();
    victoire('vannes', 'La lumière revient ! La porte du sas marche. Touche-la pour partir plonger.');
    juice.shake(0.6);
  } else rate("Pfiou ! Juste de la vapeur. Iris secoue la tête.");
};
g.tournerRoue = (i) => {
  g.memo.porte[i] = (g.memo.porte[i] + 1) % SYMBOLES.length;
  g.roueY[i] = -26;
  juice.tween(g.roueY, { [i]: 0 }, 0.22, juice.ease.outBack);
  g.son('mecanique');
};
g.essayerPorte = () => {
  if (g.memo.porte.every((v, i) => v === g.S.codes.porte.perm[i])) {
    fermerTout();
    victoire('porte', 'Criiiic... La porte s\'ouvre toute seule. Courage !');
    g.son('peur');
  } else rate('Les planches grognent. Mauvais ordre.');
};
g.toucheCoffre = (s) => {
  const m = g.memo.coffre;
  if (s === '<') { m.pop(); g.son('clic'); } else if (s !== 'OK') { if (m.length < 5) { m.push(s); g.son('mecanique'); } } else {
    const { heure, brasPerdus } = g.S.codes;
    if (m.join('') === `${heure[0]}${String(heure[1]).padStart(2, '0')}${24 - brasPerdus}`) {
      fermerTout();
      g.prendre('lame');
      g.prendre('badge');
      g.lire('maren2');
      victoire('coffre', 'Des lames rouillées, un badge, et une page du carnet de Maren !');
      juice.after(0.5, () => { g.vole('lame', 470, 540); g.vole('badge', 490, 520); });
      juice.after(1.6, () => { if (g.vue === 'cabine' && !g.zoom) g.ouvrir('doc', { doc: 'maren2' }); });
    } else { g.memo.coffre = []; rate(m.length < 5 ? 'Il faut cinq chiffres.' : 'Clonk. Ce n\'est pas ça.'); }
  }
};
g.poserEtabli = (o) => {
  const e = g.memo.etabli;
  if (e.includes(o) || e.length > 2) return;
  e.push(o);
  g.son('mecanique');
  g.sale = true;
  if (e.length < 3) return;
  if (['manche', 'ressort', 'lame'].every((x) => e.includes(x))) {
    juice.after(0.45, () => {
      for (const x of ['manche', 'ressort', 'lame']) g.retirer(x);
      g.memo.etabli = [];
      g.prendre('pince');
      fermerTout();
      victoire('pince', 'Une grosse pince ! Touche-la dans ton sac pour la prendre en main.');
    });
  } else juice.after(0.45, () => { g.memo.etabli = []; g.sale = true; rate('Ça tombe en morceaux. Autre idée ?'); });
};
g.couperFilet = () => {
  if (g.tenu !== 'pince') {
    g.son('pieuvre');
    g.dire(g.a('pince') ? 'Elle regarde ton sac avec espoir...' : 'Pauvre petite, coincée dans ce filet ! Il faudrait couper ces cordes.');
    return;
  }
  g.tenu = null;
  fx2d.burst({ x: 122, y: 606 + OY, count: 40, colors: [P.bois, P.creme, P.orange], speed: [100, 380], size: [3, 8], gravity: 300 });
  juice.shake(0.5);
  g.adopter('boulon');
  gain(TUNING.recompenses.boulon, 122, 560 + OY);
  g.son('gagne');
  g.dire(`Libre ! Boulon te fait un câlin. ${g.niveau('aquarium') ? 'Il file à l\'aquarium.' : 'Il lui faut un aquarium, à la station.'}`, 7);
};
g.sonner = () => {
  if (g.cloche.sonne) return;
  g.cloche.sonne = true;
  const n = g.S.codes.cloche;
  for (let i = 0; i < n; i++) {
    juice.after(0.05 + i * 0.7, () => {
      if (g.vue !== 'pont') return;
      g.son('cloche');
      g.cloche.e = 1;
      juice.tween(g.cloche, { e: 0 }, 0.66, juice.ease.outQuad);
      fx2d.text(475, 300 + OY, 'DONG', { color: P.secondary, size: 30, rise: 60, life: 0.6 });
    });
  }
  juice.after(n * 0.7 + 0.2, () => { g.cloche.sonne = false; if (g.vue === 'pont') g.dire('La cloche sonne toute seule, et toujours autant de coups.'); });
};

// Grotte : mélodie à rejouer à l'envers.
function eclat(i) {
  g.echo.eclat[i] = 1;
  juice.tween(g.echo.eclat, { [i]: 0 }, 0.5, juice.ease.outQuad);
  tone({ type: 'sine', freq: GAMME[i], dur: 0.6, vol: 0.3, vary: 0 });
  tone({ type: 'triangle', freq: GAMME[i] * 2, dur: 0.35, vol: 0.1, vary: 0 });
}
g.ecouter = () => {
  const e = g.echo;
  if (e.joue) return;
  const n = TUNING.melodies[e.tour];
  if (!e.seq || e.seq.length !== n) {
    e.seq = [];
    while (e.seq.length < n) { const x = rng.int(0, 4); if (x !== e.seq[e.seq.length - 1]) e.seq.push(x); }
  }
  e.joue = true;
  e.saisi = [];
  const jeton = ++e.jeton;
  e.seq.forEach((x, i) => juice.after(0.3 + i * TUNING.noteDuree, () => {
    if (e.jeton !== jeton) return;
    e.lueur = 1;
    juice.tween(e, { lueur: 0 }, 0.45, juice.ease.outQuad);
    eclat(x);
  }));
  juice.after(0.4 + n * TUNING.noteDuree, () => { if (e.jeton === jeton) { e.joue = false; g.dire(`À toi ! Manche ${e.tour + 1} sur 3.`, 3); } });
};
g.cristal = (i) => {
  const e = g.echo;
  if (e.joue) return;
  eclat(i);
  etincelles([66, 166, 270, 374, 474][i], 490 + OY, [P.creme, P.glace], 8);
  if (g.S.resolu.echo) return;
  if (!e.seq) { g.dire('Joli son ! Le masque a bougé un sourcil. Touche-le pour l\'écouter.'); return; }
  e.saisi.push(i);
  const k = e.saisi.length - 1;
  if (e.seq[e.seq.length - 1 - k] !== i) {
    e.saisi = [];
    juice.after(0.35, () => rate('Le masque grimace. Réécoute-le.'));
    return;
  }
  if (e.saisi.length < e.seq.length) return;
  e.tour++;
  e.seq = null;
  if (e.tour >= TUNING.melodies.length) {
    juice.after(0.5, () => {
      victoire('echo', 'Le masque éclate de rire et roule sur le côté. Un passage !');
      juice.shake(0.8, 16);
    });
  } else {
    e.joue = true;
    const jeton = ++e.jeton;
    g.son('indice');
    juice.after(1, () => { if (e.jeton === jeton) { e.joue = false; g.ecouter(); } });
  }
};

// Méduses : toucher change aussi les deux voisines.
const bascule = (m, i) => { for (const d of [6, 0, 1]) m[(i + d) % 7] = !m[(i + d) % 7]; };
function melangerMeduses() {
  const m = Array(7).fill(true);
  rng.shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, rng.int(3, 5)).forEach((i) => bascule(m, i));
  g.S.meduses = m;
}
g.solutionMeduses = () => {
  for (let k = 0; k < 128; k++) {
    const m = [...(g.S.meduses || [])];
    const la = [0, 1, 2, 3, 4, 5, 6].filter((i) => k & (1 << i));
    la.forEach((i) => bascule(m, i));
    if (m.length && m.every(Boolean)) return la;
  }
  return [];
};
g.aideMeduses = () => g.solutionMeduses().map((i) => i + 1).join(', ') || 'entre d\'abord dans la salle';
g.meduse = (i) => {
  bascule(g.S.meduses, i);
  for (const d of [6, 0, 1]) { g.medE[(i + d) % 7] = 1; juice.tween(g.medE, { [(i + d) % 7]: 0 }, 0.5, juice.ease.outElastic); }
  tone({ type: 'sine', freq: 330 + i * 55, to: 500 + i * 55, dur: 0.2, vol: 0.24 });
  g.sale = true;
  if (!g.S.meduses.every(Boolean)) return;
  victoire('meduses', 'Toute la salle brille ! La petite pieuvre ouvre un œil...');
  juice.after(1.6, () => {
    if (g.S.pieuvres.includes('lichen')) return;
    g.adopter('lichen');
    g.son('pieuvre');
    etincelles(270, 318 + OY, [P.mousse, P.lueur, P.secondary], 40);
    g.dire('« Bwouh ! » Lichen a très bien dormi. Elle adore les plantes : elle vient avec toi.', 7);
  });
};
g.repondre = (i) => {
  const m = g.memo.maths;
  if (i !== m.q.r) { m.n = 0; m.q = question(0); rate('Il fait « non » avec quatre bras. On recommence.'); return; }
  m.n++;
  g.son('indice');
  etincelles(W / 2, H / 2, [P.lueur, P.creme], 20);
  if (m.n < 3) { m.q = question(m.n); return; }
  fermerTout();
  g.adopter('encre');
  victoire('maths', 'Le Professeur applaudit, ouvre la porte... et fait ses valises pour la station !');
};
g.tournerRadio = (i) => {
  g.memo.radio[i] = (g.memo.radio[i] + 1) % 10;
  g.son('mecanique');
  tone({ noise: true, freq: 2000 + g.memo.radio[i] * 300, to: 1200, dur: 0.12, vol: 0.08 });
};
g.essayerRadio = () => {
  const c = g.S.codes;
  if ([c.cloche, c.fresque, 5, c.irisRadio].every((v, i) => v === g.memo.radio[i])) {
    fermerTout();
    g.lire('final');
    victoire('radio', 'Quelqu\'un répond !');
    juice.shake(0.5);
    juice.after(1.8, () => { if (g.vue === 'controle') { fermerTout(); g.ouvrir('doc', { doc: 'final' }); } });
  } else rate('Krrrshhh... Que des bulles.');
};

// ---------- Commerce ----------
g.vendre = (id, n, i = 4) => {
  g.S.butin[id] -= n;
  if (!g.S.butin[id]) delete g.S.butin[id];
  gain(g.prix(id) * n, clamp(120 + (i % 3) * 150, 80, 460), yZoom() + 150 + Math.floor(i / 3) * 116);
  g.sale = true;
  g.sauver();
};
g.toutVendre = () => {
  let total = 0;
  for (const [id, n] of Object.entries(g.S.butin)) if (!id.endsWith('*')) { total += g.prix(id) * n; delete g.S.butin[id]; }
  if (!total) { g.son('non'); g.dire('Tout est cassé. Répare à l\'atelier, ou vends à l\'unité.'); return; }
  gain(total, W / 2, H / 2);
  g.sale = true;
  g.sauver();
};
g.travaux = (p) => {
  if (!g.ameliorer(p)) { g.son('non'); g.dire(g.manque(p) || 'Pas assez de perles. Pars plonger !'); return; }
  g.son('travaux');
  juice.shake(0.5);
  fx2d.burst({ x: W / 2, y: H / 2, count: 60, colors: [P.bois, P.creme, P.secondary, P.lueur], speed: [120, 460], size: [3, 9], gravity: 260 });
  const n = g.niveau(p);
  const suite = { labo1: 'Une lampe ! La Grotte qui chante est ouverte.', labo2: 'Un scaphandre ! Le Module 7 est ouvert.', atelier1: 'L\'établi est prêt. Répare, puis vends plus cher !', hangar1: 'Le Nautile flotte ! Touche-le pour partir à Octopolis.', hangar2: 'Des phares tout neufs ! Le Théâtre hanté est ouvert.', hangar3: 'Un treuil solide ! Le Puits sans fond est ouvert.', quai1: 'La méduse se gonfle ! Touche-la pour partir au Carnaval.', quai2: 'Une boussole ! Le Palais des Miroirs est ouvert.', quai3: 'Des ailes ! La Grande Roue est ouverte.', jeux1: 'Les machines clignotent ! Touche « Jouer » quand tu veux.', nurserie1: 'Crac ! Deux bébés pieuvres sortent de leurs œufs !' }[p + n];
  g.dire(suite || (p === 'aquarium' && g.S.pieuvres[n - 1] ? 'Une pieuvre emménage. Splash !' : 'Tout neuf. Iris applaudit de ses huit bras !'));
  if (p === 'aquarium' && n === 1 && g.S.pieuvres.length) g.son('pieuvre');
};
g.tournerTuyau = (z, i) => {
  const r = z.r;
  if (r.fini) return;
  r.cases[i] = ((r.cases[i] << 1) | (r.cases[i] >> 3)) & 15;
  r.ang[i] = -Math.PI / 2;
  juice.tween(r.ang, { [i]: 0 }, 0.16, juice.ease.outQuad);
  g.son('mecanique');
  const avant = z.on.size;
  z.on = allumees(r);
  if (z.on.size > avant) tone({ type: 'sine', freq: 400 + z.on.size * 40, dur: 0.1, vol: 0.12 });
  if (z.on.size < r.cases.length) return;
  r.fini = true;
  g.repare(z);
};
function reparerObjet(id) {
  const ok = id.slice(0, -1);
  if (!--g.S.butin[id]) delete g.S.butin[id];
  g.S.butin[ok] = (g.S.butin[ok] || 0) + 1;
  g.sale = true;
  g.sauver();
}
g.recommencer = () => rideau(() => {
  fermerTout();
  g.nouvelle();
  g.memo = memoNeuve();
  g.anneauPose = false;
  g.aile = 0;
  Object.assign(g.echo, { seq: null, joue: false, saisi: [], tour: 0 });
  g.tenu = null;
  g.vue = null;
  g.ecran = 'base';
  g.affiche = 0;
  g.sauver();
  g.dire('Tu te réveilles dans le sas. Il fait noir. Là-haut, sur le toit, quelqu\'un te regarde...', 9);
});
function continuer() {
  if (!g.charger()) { g.recommencer(); return; }
  rideau(() => {
    g.vue = null;
    g.aile = 0;
    g.ecran = 'base';
    g.affiche = g.S.perles;
    if (g.chapitre2() && !g.S.vu.aile) g.dire('Toc, toc, toc... Ça vient de SOUS la station ! Une trappe s\'est ouverte, en bas.', 9);
    else g.dire(g.absence ? `Pendant ton absence, la station a gagné ${g.absence} perles !` : 'Te revoilà ! Iris te fait coucou.', 6);
  });
}

// ---------- Zones à toucher ----------
let zones = [];
const yZoom = () => (g.zoom ? Math.max(HAUT + 4, (H - ZOOMS[g.zoom.id].h(g, g.zoom)) / 2 - 8) : 0);
const XZ = (W - LARGEUR_ZOOM) / 2;
const NAV = [0, 1, 2, 3].map((i) => [10 + i * 132, H - 66, 124, 56]);
const emplacement = (i) => [10 + i * 60, H - 130, 56, 56];
function calculerZones() {
  zones = [];
  const add = (dx, dy, serre) => (id, x, y, w, h, nom, fn, opts = {}) => {
    // Toute zone fait au moins 60 px : confortable au doigt.
    const mx = serre ? 0 : Math.max(0, 60 - w) / 2;
    const my = serre ? 0 : Math.max(0, 60 - h) / 2;
    zones.push({ id, x: x + dx - mx, y: y + dy - my, w: w + mx * 2, h: h + my * 2, nom, fn, ...opts });
  };
  if (g.ecran === 'titre') {
    const z = add(0, 0);
    if (g.existe()) z('continuer', 110, H - 236, 320, 76, 'Continuer', continuer);
    z('nouvelle', 110, H - 140, 320, 76, 'Nouvelle partie', () => (g.existe() && !g.surNouvelle ? (g.surNouvelle = true, g.son('non')) : g.recommencer()));
    return;
  }
  if (g.zoom) {
    const y = yZoom();
    add(XZ, y, true)('fermer', LARGEUR_ZOOM - 62, -8, 70, 66, 'Fermer', g.fermer);
    ZOOMS[g.zoom.id].zones(g, add(XZ, y, true), g.zoom);
    return;
  }
  const z = add(0, 0, true);
  z('menu', W - 66, 6, 62, 60, 'Réglages', () => g.ouvrir('menu'));
  const base = g.ecran === 'base';
  const dedans = !base && LIEUX[lieuDe(g.vue)].vues[1] === g.vue;
  z('nav', ...NAV[0], base ? 'Plonger' : dedans ? 'Sortir' : 'Base', () => {
    if (!base) g.aller(dedans ? LIEUX[lieuDe(g.vue)].vues[0] : null);
    else if (g.aile === 2 && !g.niveau('quai')) { g.dire('La méduse-ballon est dégonflée. Répare le quai d\'abord.'); g.son('non'); } else if (g.aile === 1 && !g.niveau('hangar')) { g.dire('Le Nautile est en morceaux. Répare le hangar d\'abord.'); g.son('non'); } else if (g.S.resolu.vannes) g.ouvrir('carte', { ch: g.aile + 1 });
    else { g.dire('La porte du sas est bloquée. Il faut relancer le générateur.'); g.son('non'); }
  });
  z('carnet', ...NAV[1], 'Carnet', () => g.ouvrir('carnet'));
  z('loupe', ...NAV[2], 'Loupe', () => { g.repere = 2.6; g.son('indice'); });
  z('aide', ...NAV[3], 'Indice', () => g.ouvrir('indice'));
  g.S.objets.slice(0, 7).forEach((o, i) => z(`sac${o}`, ...emplacement(i), OBJETS[o], () => {
    g.tenu = g.tenu === o ? null : o;
    g.son(g.tenu ? 'ouvre' : 'ferme');
    g.dire(g.tenu ? `${OBJETS[o]} en main. Touche l'endroit où l'utiliser.` : `${OBJETS[o]} rangé.`, 3);
  }));
  z('butin', W - 72, H - 132, 64, 60, 'Trouvailles', () => {
    if (!g.S.resolu.vannes) { g.dire('Ton sac à trouvailles. Vide, pour le moment.'); g.son('clic'); } else if (base) g.ouvrir('vente');
    else { g.dire('Le tube du sas, à la station, achète tout ça.'); g.son('clic'); }
  });
  const zs = add(0, OY);
  if (base && g.aile) [zonesAile, zonesDome][g.aile - 1](g, zs);
  else if (base) { zoneTrappe(g, zs); zoneEchelle(g, zs); zonesBase(g, zs); } else zonesLieu(g, add(0, OY));
}
const sous = (x, y) => zones.findIndex((z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);

// ---------- Logique (pas fixe) ----------
let pas = 0;
const REG = [0, 0];
g.regard = (x, y) => {
  const dx = g.lampe.x - x;
  const dy = g.lampe.y - y;
  const d = Math.max(90, Math.hypot(dx, dy));
  REG[0] = dx / d;
  REG[1] = dy / d;
  return REG;
};
function activer(z) {
  g.surNouvelle = z.id === 'nouvelle' && g.surNouvelle;
  g.sale = true;
  z.fn();
}
function clavier() {
  const dx = (input.pressed('right') ? 1 : 0) - (input.pressed('left') ? 1 : 0);
  const dy = (input.pressed('down') ? 1 : 0) - (input.pressed('up') ? 1 : 0);
  if (dx || dy) {
    g.clavier = true;
    const a = zones[g.focus];
    const ax = a ? a.x + a.w / 2 : W / 2;
    const ay = a ? a.y + a.h / 2 : H / 2;
    let mieux = -1;
    let score = Infinity;
    zones.forEach((z, i) => {
      if (i === g.focus) return;
      const ex = z.x + z.w / 2 - ax;
      const ey = z.y + z.h / 2 - ay;
      const av = ex * dx + ey * dy;
      const s = av + Math.abs(dx ? ey : ex) * 2.2;
      if (av > 4 && s < score) { score = s; mieux = i; }
    });
    if (mieux < 0 && !a && zones.length) mieux = 0;
    if (mieux >= 0) { g.focus = mieux; g.son('clic'); }
  }
  if (input.pressed('action')) {
    if (g.ecran === 'titre' && g.focus < 0) g.focus = 0;
    else if (zones[g.focus]) activer(zones[g.focus]);
  }
  if (input.pressed('action2') && g.ecran !== 'titre') {
    if (g.zoom) g.fermer();
    else if (g.ecran === 'lieu') activer(zones.find((z) => z.id === 'nav'));
  }
}
function vieStation(dt) {
  const S = g.S;
  g.gagner((g.revenu() / 60) * dt);
  for (const l in LIEUX) {
    if (!g.ouvert(l)) continue;
    S.repousse[l] = (S.repousse[l] || 0) + dt * (g.niveau('labo') > 2 ? 2 : 1);
    if (S.repousse[l] < TUNING.repousse) continue;
    S.repousse[l] = 0;
    if (g.nbTrouvailles(l) < TUNING.trouvaillesMax) g.semer(l, 1);
  }
  // Boulon attend si le joueur trie ses objets : la liste ne bouge pas sous le doigt.
  if (g.travaille('boulon') && g.niveau('atelier') && !['reparer', 'vente', ...JEUX].includes(g.zoom?.id)) {
    S.boulonT += dt;
    const id = S.boulonT > TUNING.boulonRepare && Object.keys(S.butin).find((x) => x.endsWith('*'));
    if (id) {
      S.boulonT = 0;
      reparerObjet(id);
      g.dire(`Boulon a réparé : ${BUTIN[id.slice(0, -1)].nom} !`, 4);
      g.son('prend');
    }
  }
  if ((g.ecartSauve += dt) > 10) { g.ecartSauve = 0; g.sauver(); }
}
function ambiance(dt) {
  if ((g.ambiance -= dt) > 0) return;
  g.ambiance = fxRng.range(2.5, 6);
  const f = fxRng.pick([110, 131, 147, 165, 196]);
  tone({ type: 'sine', freq: f, dur: 4, vol: 0.09, attack: 1.4, vary: 0 });
  tone({ type: 'sine', freq: f * 1.5, dur: 3.4, vol: 0.05, attack: 1.2, vary: 0 });
  if (fxRng.chance(0.5)) for (let i = 0; i < 4; i++) tone({ type: 'sine', freq: 300 + i * 90, to: 520 + i * 120, dur: 0.07, vol: 0.05, delay: 1 + i * 0.09 });
  if (g.S && g.ecran === 'base' && g.niveau('musique')) fxRng.pick([[262, 330, 392, 523], [294, 349, 440, 587], [330, 392, 494, 659]]).forEach((n, i) => tone({ type: 'triangle', freq: n, dur: 0.5, vol: 0.06, vary: 0, delay: i * 0.22 }));
  if (fxRng.chance(0.18)) tone({ type: 'sawtooth', freq: 72, to: 58, dur: 0.9, vol: 0.035, attack: 0.2, delay: 0.6 });
}
// Jeux qui réagissent dès l'appui ou en glissant, sans attendre que le doigt se lève.
function jeuxDirects(dt, p) {
  const z = g.zoom;
  if (z?.id === 'vis' && !z.fini) {
    z.a += dt * z.vitesse * z.sens;
    if (p.pressed && zones[sous(p.x, p.y)]?.id === 'visser') g.visser(z);
  }
  if (z?.id === 'lueurs' && p.down) g.lueur(caseLueur(g.memo.lueurs, p.x - XZ, p.y - yZoom()), p.pressed);
  if (z?.id === 'picross' && p.down) g.verre(caseVitrail(p.x - XZ, p.y - yZoom()), p.pressed);
  for (let k = 0; k < 3; k++) g.anneauA[k] = damp(g.anneauA[k], g.anneauCible[k], 9, dt);
}
// Entre deux chapitres, la suite de l'histoire attend le retour à la station.
function histoire() {
  if (g.ecran !== 'base' || g.zoom || g.rideau.actif || !g.chapitre3()) return;
  if (!g.S.fin2) g.ouvrir('doc', { doc: 'final2' });
  else if (g.S.resolu.coeur && !g.S.fin3) g.ouvrir('doc', { doc: 'final3' });
  else if (!g.S.vu.ch3) { g.S.vu.ch3 = true; g.aile = 0; g.lire('maren4'); g.ouvrir('doc', { doc: 'maren4' }); g.son('peur'); g.sauver(); }
}
function update(dt) {
  g.temps += dt;
  g.msg.t = Math.max(0, g.msg.t - dt);
  g.repere = Math.max(0, g.repere - dt);
  ambiance(dt);
  if (g.S && g.ecran !== 'titre') {
    vieStation(dt);
    histoire();
    g.affiche = Math.abs(g.S.perles - g.affiche) < 1 ? g.S.perles : damp(g.affiche, g.S.perles, 9, dt);
  }
  if (g.sale || ++pas % 20 === 0) { calculerZones(); if (g.sale) decorSale = true; g.sale = false; }
  const p = input.pointer;
  if (!g.zoom && (p.down || (!isTouch && p.y > HAUT && p.y < H - BAS)) && (p.x || p.y)) {
    g.lampe.x = damp(g.lampe.x, p.x, 12, dt);
    g.lampe.y = damp(g.lampe.y, p.y - OY, 12, dt);
  }
  if (g.rideau.actif) { g.appui = null; return; }
  jeuxDirects(dt, p);
  g.survol = !isTouch ? sous(p.x, p.y) : -1;
  if (p.pressed) {
    g.clavier = false;
    const i = sous(p.x, p.y);
    g.appui = i >= 0 ? zones[i].id : '';
    fx2d.burst({ x: p.x, y: p.y, count: 5, colors: [P.creme, P.glace], speed: [30, 110], size: [2, 5], shape: 'circle', life: [0.2, 0.45], gravity: -120 });
  }
  if (p.released && g.appui !== null) {
    const i = sous(p.x, p.y);
    const id = g.appui;
    g.appui = null;
    if (i >= 0 && zones[i].id === id) activer(zones[i]);
    else if (i < 0 && id === '' && g.tenu) { g.dire('Ça ne sert à rien ici.', 2); g.son('non'); } else if (i < 0 && id === '' && g.zoom) g.fermer();
  }
  clavier();
  if (g.sale) { calculerZones(); decorSale = true; g.sale = false; }
}

// ---------- Dessin ----------
// Décor fixe peint une fois dans un calque, repeint seulement quand il change.
const calque = document.createElement('canvas');
const kc = calque.getContext('2d');
let decorSale = true;
let cleCalque = '';
function fondTitre(haut, bas) {
  const c = C();
  const gr = c.createLinearGradient(0, haut, 0, bas);
  gr.addColorStop(0, P.sarcelle);
  gr.addColorStop(0.45, P.eau2);
  gr.addColorStop(1, P.bg);
  c.fillStyle = gr;
  c.fillRect(0, haut, W, bas - haut);
  brosse(trace((p) => p.rect(0, haut, W, bas - haut)), [0, haut, W, bas - haut], [P.sarcelle, P.mauve, P.accent, P.bg], 90, 77, { alpha: 0.13, ep: 48, angle: -0.5, long: 0.5 });
  halo(400, haut + 170, 260, P.lueur, 0.7);
  rond(400, haut + 170, 58, P.creme, { lw: 0 });
  let y = bas - 330;
  pic(90, y + 120, 260, 420, P.nuit, 1);
  pic(470, y + 120, 240, 330, P.nuit, -1);
  // La station au loin, sur sa colline
  const ys = y; y -= 150;
  rr(176, y - 150, 190, 130, 8, P.bg, { lw: 0 });
  forme(trace((p) => { p.moveTo(160, y - 144); p.bezierCurveTo(190, y - 210, 350, y - 210, 382, y - 144); p.closePath(); }), P.bg, { lw: 0 });
  ligne([[270, y - 190], [264, y - 250]], P.bg, 8);
  for (let i = 0; i < 6; i++) rr(194 + (i % 3) * 56, y - 132 + (i > 2 ? 50 : 0), 38, 30, 5, i === 1 || i === 5 ? P.secondary : P.nuit, { lw: 0 });
  pic(270, ys + 120, 330, 320, P.bg, 1);
  y = ys;
  const sol = trace((p) => { p.moveTo(-10, y + 40); p.quadraticCurveTo(160, y - 60, 280, y - 30); p.quadraticCurveTo(440, y - 10, 550, y + 60); p.lineTo(550, bas + 5); p.lineTo(-10, bas + 5); p.closePath(); });
  forme(sol, P.prune, { vers: P.bg, y0: y - 40, y1: bas - 60, lw: 6 });
  brosse(sol, [0, y - 40, W, 380], [P.mauve, P.accent, P.encre], 50, 4, { alpha: 0.2, ep: 16 });
  algue(34, bas, 330, P.sarcelle, 1, 18);
  algue(510, bas, 380, P.sarcelle, -1, 20);
}
function peindreFond() {
  const cle = `${g.ecran}|${g.vue}|${view.canvas.width}x${view.canvas.height}`;
  if (!decorSale && cle === cleCalque) return;
  decorSale = false;
  const etat = g.S && g.ecran !== 'titre' ? JSON.stringify([g.aile, g.S.pieces, g.S.resolu, g.S.badge, g.S.codes.heure, g.S.faits]) : '';
  if (cle + etat === peindreFond.vu) { cleCalque = cle; return; }
  peindreFond.vu = cle + etat;
  cleCalque = cle;
  if (calque.width !== view.canvas.width || calque.height !== view.canvas.height) { calque.width = view.canvas.width; calque.height = view.canvas.height; }
  const e = calque.width / W;
  kc.setTransform(e, 0, 0, e, 0, 0);
  surCalque(kc, () => {
    if (g.ecran === 'titre') { fondTitre(0, H); return; }
    kc.translate(0, OY);
    if (g.ecran === 'base') [fondBase, fondAile, fondDome][g.aile](g, -OY, H - OY); else fondLieu(g, -OY, H - OY);
  });
}
function brume(t) {
  for (let i = 0; i < 4; i++) halo(((t * (9 + i * 4) + i * 190) % 900) - 180, H - 190 - i * 34, 210, i % 2 ? P.accent : P.mauve, 0.16);
}
function ecranTitre() {
  const t = g.temps;
  brume(t);
  yeux(70, H - 330, 1.2, t, P.secondary);
  yeux(474, H - 392, 1, t + 1.3, P.lueur);
  yeux(120, H - 560, 0.8, t + 2.2, P.danger);
  const y = H * 0.67;
  halo(270, y, 250, P.primary, 0.4);
  pieuvre(270, y + Math.sin(t * 1.3) * 8, 2.15, { t, chapeau: 'noeud', n: [0, 1, 0, 3, 0, 5][Math.floor(t / 1.6) % 6], regard: [(clamp(input.pointer.x || 270, 0, W) - 270) / 270, 0.1] });
  titre('LA STATION', 270, H * 0.12, 52, P.secondary, t);
  titre('NÉRÉE', 270, H * 0.12 + 92, 104, P.lueur, t + 1);
  txt("Où est passé l'équipage ?", 270, H * 0.12 + 176, { t: 24, al: 'center', bord: 6 });
  for (const z of zones) bouton(z.x, z.y, z.w, z.h, z.id === 'nouvelle' && g.surNouvelle ? 'Effacer la partie ?' : z.nom, { t: 27, col: z.id === 'continuer' ? P.lueur : g.surNouvelle ? P.danger : P.orange, appui: g.appui === z.id });
}
function barres() {
  const c = C();
  const base = g.ecran === 'base';
  // Haut : perles, revenu, objectif
  forme(bancal(-8, -12, W + 16, HAUT + 6, 3, 2), P.panneau, { lw: 5 });
  c.save();
  c.translate(34, 32);
  c.scale(g.perlesE.scale, g.perlesE.scale);
  icone('perle', 0, 0, 1.15);
  c.restore();
  txt(String(Math.floor(g.affiche)), 60, 25, { t: 27, col: P.secondary });
  const r = g.revenu();
  txt(r ? `+${r} / min` : 'perles', 60, 50, { t: 15, col: r ? P.lueur : P.mauve });
  const o = couper(g.objectif()[1], 290, 18, true);
  o.slice(0, 2).forEach((l, i) => txt(l, 168, (o.length > 1 ? 22 : 33) + i * 22, { t: 18 }));
  rond(W - 35, 32, 23, g.appui === 'menu' ? P.mauve : P.metal2, { lw: 4 });
  for (let i = 0; i < 3; i++) ligne([[W - 45, 24 + i * 8], [W - 25, 24 + i * 8]], P.creme, 3.5);
  // Bas : sac et boutons
  forme(bancal(-8, H - BAS - 4, W + 16, BAS + 20, 3, 4), P.panneau, { lw: 5 });
  for (let i = 0; i < 7; i++) {
    const [x, y, w, h] = emplacement(i);
    const ob = g.S.objets[i];
    const tenu = ob && g.tenu === ob;
    rr(x, y, w, h, 11, tenu ? P.lueur : P.bg, { lw: tenu ? 5 : 3, encre: tenu ? P.creme : P.encre });
    if (ob) icone(ob, x + w / 2, y + h / 2 + (tenu ? Math.sin(g.temps * 7) * 2 : 0), tenu ? 1.2 : 1.05);
  }
  const n = Object.values(g.S.butin).reduce((a, b) => a + b, 0);
  rr(W - 70, H - 130, 60, 56, 13, P.bois, { lw: 4 });
  rr(W - 70, H - 130, 60, 18, 9, P.brun, { lw: 4 });
  txt(String(n), W - 40, H - 91, { t: 25, al: 'center', col: P.secondary, bord: 5 });
  const NOMS = [[base ? 'Plonger' : 'Base', base ? 'plonger' : 'maison'], ['Carnet', 'carnet'], ['Loupe', 'loupe'], ['Indice', 'ampoule']];
  NAV.forEach(([x, y, w, h], i) => {
    let [s, ico] = NOMS[i];
    if (i === 0) { const z = zones.find((q) => q.id === 'nav'); if (z) s = z.nom; if (s === 'Sortir') ico = 'retour'; }
    const id = ['nav', 'carnet', 'loupe', 'aide'][i];
    const col = [P.orange, P.mauve, P.glace, P.secondary][i];
    bouton(x, y, w, h - 5, '', { col, appui: g.appui === id });
    const d = g.appui === id ? 4 : 0;
    icone(ico, x + 24, y + h / 2 - 2 + d, ico === 'plonger' ? 0.72 : 0.82);
    txt(s, x + 45, y + h / 2 - 1 + d, { t: 18, col: P.encre });
  });
}
function message() {
  const { texte, t } = g.msg;
  if (t <= 0 || !texte) return;
  const c = C();
  const L = couper(texte, 452, 20);
  const h = L.length * 27 + 26;
  const y = H - BAS - h - 16;
  c.globalAlpha = Math.min(1, t * 4);
  rr(20, y, 500, h, 18, P.creme, { lw: 5 });
  bloc(texte, 44, y + 27, 452, { t: 20, col: P.encre });
  c.globalAlpha = 1;
}
function etiquettes() {
  if (g.repere > 0 && !g.zoom) {
    const k = Math.min(1, g.repere * 2);
    const c = C();
    c.globalAlpha = k;
    for (const z of zones) {
      if (z.y < HAUT || z.y > H - BAS - 10) continue;
      const x = z.x + z.w / 2;
      const y = z.y + z.h / 2;
      const r = 20 + Math.sin(g.temps * 6) * 3;
      rond(x, y, r, 'rgba(255,255,255,0.22)', { lw: 7 });
      rond(x, y, r, 'rgba(0,0,0,0)', { lw: 3.5, encre: z.id[0] === 't' && z.nom === 'Ça brille !' ? P.secondary : P.lueur });
    }
    c.globalAlpha = 1;
  }
  const z = zones[g.clavier ? g.focus : g.survol];
  if (!z) return;
  if (g.clavier) rr(z.x - 2, z.y - 2, z.w + 4, z.h + 4, 14, 'rgba(0,0,0,0)', { lw: 5, encre: P.creme });
  if (g.zoom || !z.nom || z.y > H - 70 || g.ecran === 'titre') return;
  const c = C();
  c.font = 'bold 18px "Trebuchet MS", system-ui, sans-serif';
  const w = c.measureText(z.nom).width + 34;
  const x = clamp(z.x + z.w / 2, w / 2 + 6, W - w / 2 - 6);
  const y = clamp(z.y - 8, HAUT + 22, H - 160);
  rr(x - w / 2, y - 17, w, 34, 12, P.encre, { lw: 3, encre: P.lueur });
  txt(z.nom, x, y + 1, { t: 17, al: 'center' });
}
function prixPieces() { // petites pancartes : travaux possibles
  for (const z of zones) {
    if (z.prix == null) continue;
    const x = z.x + 50;
    const y = z.y + 19 + (z.ok ? Math.sin(g.temps * 5) * 2.5 : 0);
    rr(x - 46, y - 16, 88, 32, 10, z.ok ? P.lueur : P.metal2, { lw: 4 });
    icone('perle', x - 28, y, 0.6);
    txt(String(z.prix), x - 12, y + 1, { t: 19, col: z.ok ? P.encre : P.fg });
  }
}
function fenetre() {
  const c = C();
  const z = g.zoom;
  const def = ZOOMS[z.id];
  const h = def.h(g, z);
  const y = yZoom();
  c.fillStyle = 'rgba(6,4,24,0.66)';
  c.fillRect(0, 0, W, H);
  c.save();
  c.translate(W / 2, y + h / 2);
  c.scale(g.zoomE.scale, g.zoomE.scale);
  c.translate(-LARGEUR_ZOOM / 2, -h / 2);
  panneau(0, 0, LARGEUR_ZOOM, h, def.papier ? P.creme : P.panneau);
  def.dessine(g, z);
  rond(LARGEUR_ZOOM - 26, 24, 25, g.appui === 'fermer' ? P.orange : P.danger, { lw: 5 });
  icone('croix', LARGEUR_ZOOM - 26, 24, 0.95);
  c.restore();
}
function render() {
  peindreFond();
  view.begin(null);
  const c = C();
  const o = juice.offset;
  c.save();
  c.translate(o.x, o.y);
  c.drawImage(calque, 0, 0, W, H);
  if (g.ecran === 'titre') { ecranTitre(); c.restore(); } else {
    c.save();
    c.translate(0, OY);
    if (g.ecran === 'base') { [vieBase, vieAile, vieDome][g.aile](g); if (g.aile === 2) boutonsDome(g); else { vieTrappe(g); vieEchelle(g); } } else { vieLieu(g); if (lieuDe(g.vue) === 'grotte' && !(g.vue === 'salle' && g.S.resolu.meduses)) nuitGrotte(g, -OY, H - OY); }
    c.restore();
    if (g.ecran === 'base' && g.S.resolu.vannes) prixPieces();
    brume(g.temps);
    c.restore();
    barres();
    message();
    if (g.zoom) { fenetre(); message(); }
  }
  etiquettes();
  for (const v of g.vols) { halo(v.x, v.y, 50 * v.s, P.secondary, 0.6); objet(v.id, v.x, v.y, v.s); }
  fx2d.draw(c);
  if (g.rideau.r < 0.995) { // volet rond
    const r = Math.max(0, g.rideau.r) * 720;
    c.beginPath();
    c.rect(-5, -5, W + 10, H + 10);
    c.arc(W / 2, H / 2, r, 0, Math.PI * 2, true);
    c.fillStyle = P.encre;
    c.fill();
  }
  ui.syncFlash();
}

// ---------- Lancement ----------
startGame({
  update,
  render,
  state: () => ({
    ecran: g.ecran, aile: g.aile, vue: g.vue, zoom: g.zoom?.id ?? null, H, OY,
    perles: g.S ? Math.floor(g.S.perles) : 0, revenu: g.S ? g.revenu() : 0,
    pieces: g.S?.pieces, objets: g.S?.objets, butin: g.S?.butin, resolu: g.S ? Object.keys(g.S.resolu) : [], pieuvres: g.S?.pieuvres,
    objectif: g.S ? g.objectif()[0] : null, message: g.msg.t > 0 ? g.msg.texte : '', rideau: g.rideau.actif, tenu: g.tenu,
    zones: zones.map((z) => ({ id: z.id, x: Math.round(z.x + z.w / 2), y: Math.round(z.y + z.h / 2) })),
    ...(params.get('solutions') !== null && g.S ? { codes: g.S.codes, meduses: g.solutionMeduses(), melodie: g.echo.seq, joue: g.echo.joue, maths: g.memo.maths?.q.r, codes2: g.S.codes2, codes3: g.S.codes3, wagons: g.cheminWagons(), faits: g.S.faits, memo: g.memo, z: g.zoom && { ...g.zoom, on: null }, tours: g.S.anneaux ? aideAnneaux(g.S.anneaux, g.S.codes2.anneaux) : null } : {}),
  }),
  onPause() { // Échap : ferme la fenêtre, ou ouvre les réglages
    if (g.ecran === 'titre') return;
    if (g.zoom) g.fermer(); else g.ouvrir('menu');
  },
});
document.addEventListener('visibilitychange', () => { if (document.hidden && g.ecran !== 'titre') g.sauver(); });
addEventListener('pagehide', () => { if (g.ecran !== 'titre') g.sauver(); });

// Mode test : départ direct, et sauts d'étape (?etape=3&vue=salle&zoom=vente).
if (params.test && params.get('screen') !== 'title') {
  g.nouvelle();
  g.ecran = 'base';
  g.dire('Tu te réveilles dans le sas. Il fait noir. Là-haut, sur le toit, quelqu\'un te regarde...', 9);
  const e = params.num('etape', 0);
  const R = g.S.resolu;
  if (e >= 1) { R.vannes = true; g.S.perles = 160; g.S.carnet = ['maren1']; g.S.butin = { coquille: 2, perle: 1, 'montre*': 2, hublot: 1 }; }
  if (e >= 2) { Object.assign(R, { porte: true, coffre: true, pince: true }); g.S.objets = ['pince', 'badge', 'bouchon']; g.S.pris = { manche: true, ressort: true, lame: true, bouchon: true }; Object.assign(g.S.pieces, { atelier: 1, labo: 1, aquarium: 1 }); g.S.pieuvres = ['boulon']; g.S.carnet.push('poeme', 'oriol', 'maren2'); }
  if (e >= 3) { Object.assign(R, { echo: true, meduses: true, maths: true }); g.S.badge = true; g.S.pris.cristal = true; g.S.objets = ['pince']; Object.assign(g.S.pieces, { atelier: 2, labo: 2, aquarium: 2, serre: 2, chambre: 2 }); g.S.pieuvres = ['boulon', 'lichen', 'encre']; g.S.perles = 1240; }
  if (e >= 4) { R.radio = true; for (const k in g.S.pieces) if (!PIECES3[k]) g.S.pieces[k] = 3; }
  if (e >= 5) { Object.assign(R, { adresse: true }); g.S.fin = true; g.S.vu.aile = true; g.S.pieces.hangar = 1; g.S.objets = ['pince', 'cuillere', 'bouchon']; }
  if (e >= 6) { Object.assign(R, { huile: true, balance: true }); Object.assign(g.S.faits, { bouchon: true }); Object.assign(g.S.pieces, { hangar: 2, cuisine: 1, musique: 1, dortoir: 1 }); }
  if (e >= 7) { Object.assign(R, { affiche: true, partition: true }); Object.assign(g.S.faits, { lanterne: true, billet: true, baguette: true }); Object.assign(g.S.pieces, { cuisine: 2, musique: 2, dortoir: 2 }); }
  if (e >= 8) { R.temoins = true; Object.assign(g.S.pieces, { hangar: 3 }); g.S.perles = 4000; g.S.faits.chaine = true; }
  if (e >= 9) { Object.assign(R, { anneaux: true, lueurs: true }); for (const k in g.S.pieces) if (!PIECES3[k]) g.S.pieces[k] = 3; }
  if (e >= 10) { g.S.fin2 = true; g.S.vu.ch3 = true; g.S.vu.dome = true; g.S.carnet.push('maren4'); g.S.perles = 6000; g.S.objets = ['pince']; }
  if (e >= 11) { Object.assign(R, { guichet: true, paires: true }); g.S.faits.tourniquet = true; g.S.objets.push('manivelle'); Object.assign(g.S.pieces, { quai: 1, jeux: 1, boutique: 1, nurserie: 1 }); }
  if (e >= 12) { Object.assign(R, { wagons: true, lasers: true, reflets: true }); g.S.faits.manege = true; g.S.objets.push('flaconR'); Object.assign(g.S.pieces, { quai: 2, jeux: 2, boutique: 2, nurserie: 2 }); }
  if (e >= 13) { Object.assign(R, { tubes: true, picross: true }); Object.assign(g.S.faits, { roue: true, flaconR: true, flaconB: true, flaconJ: true }); g.S.objets = ['pince']; g.S.pieces.quai = 3; }
  if (e >= 14) { R.coeur = true; g.S.fin3 = true; for (const k in g.S.pieces) g.S.pieces[k] = 3; }
  g.aile = params.num('aile', 0);
  if (params.get('vue')) { g.poserAnneaux(); g.vue = params.get('vue'); g.ecran = 'lieu'; g.msg.t = 0; if (g.vue === 'salle') melangerMeduses(); }
  const zo = params.get('zoom');
  if (zo) { if (JEUX.includes(zo)) { const o = params.get('objet') || 'montre*'; g.S.butin[o] = 1; g.reparer(o, zo); } else g.ouvrir(zo, { ch: params.num('ch', 1), doc: params.get('doc') || 'poeme', nom: params.get('nom') || 'atelier' }); }
  if (e && !params.get('vue')) g.msg.t = 0;
  g.affiche = g.S.perles;
  calculerZones();
}
