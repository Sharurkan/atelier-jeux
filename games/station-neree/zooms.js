// Fenêtres par-dessus le jeu : énigmes, améliorations, vente, carnet...
// Chaque fenêtre : h (hauteur), dessine(g, z), zones(g, ajoute, z). Repère : 500 px de large, origine en haut à gauche.
import { rng, isMuted, toggleMute } from '@kit/index.js';
import { BUTIN, LIEUX, OBJETS, PIECES, PIEUVRES, SYMBOLES, COULEURS } from './partie.js';
import {
  P, ctx, rr, rond, ovale, ligne, courbe, txt, bloc, couper, pieuvre, TENUES, icone, objet, signe, bouton, etoile, halo, titre,
} from './dessin.js';
import { horloge } from './lieux.js';
import { EQUIPAGE } from './partie2.js';
import { humain } from './personnages.js';

export const L = 500;
const TOUR = Math.PI * 2;
export const tete = (s, col = P.secondary) => txt(s, L / 2, 46, { t: 29, al: 'center', col, bord: 6 });
export const lire = (g, doc) => g.ouvrir('doc', { doc });
// Bouton : le même rectangle sert au dessin et au toucher.
export const BT = (id, x, y, w, h, s, o = {}) => ({ id, x, y, w, h, s, o });
export const dess = (g, b) => bouton(b.x, b.y, b.w, b.h, b.s, { ...b.o, appui: g.appui === b.id });
export const zone = (add, b, fn) => add(b.id, b.x, b.y, b.w, b.h, b.s, fn);

// ---------- Réparation : réseau de tuyaux à relier ----------
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // haut, droite, bas, gauche
export function nouveauReseau([w, h]) {
  const cases = Array.from({ length: w * h }, () => 0);
  const src = rng.int(0, w * h - 1);
  const vu = new Set([src]);
  const pile = [src];
  while (pile.length) { // arbre couvrant au hasard
    const i = rng.chance(0.7) ? pile[pile.length - 1] : rng.pick(pile);
    const voisins = [0, 1, 2, 3].filter((d) => {
      const x = (i % w) + DIR[d][0];
      const y = Math.floor(i / w) + DIR[d][1];
      return x >= 0 && y >= 0 && x < w && y < h && !vu.has(y * w + x);
    });
    if (!voisins.length) { pile.splice(pile.indexOf(i), 1); continue; }
    const d = rng.pick(voisins);
    const j = i + DIR[d][0] + DIR[d][1] * w;
    cases[i] |= 1 << d;
    cases[j] |= 1 << ((d + 2) % 4);
    vu.add(j);
    pile.push(j);
  }
  const solution = [...cases];
  const r = { w, h, src, cases, solution, ang: cases.map(() => 0), fini: false };
  do for (let i = 0; i < cases.length; i++) for (let k = rng.int(0, 3); k > 0; k--) tourner(r, i); while (allumees(r).size === cases.length);
  return r;
}
const tourner = (r, i) => { r.cases[i] = ((r.cases[i] << 1) | (r.cases[i] >> 3)) & 15; };
export function allumees(r) {
  const on = new Set([r.src]);
  const file = [r.src];
  while (file.length) {
    const i = file.pop();
    for (let d = 0; d < 4; d++) {
      if (!(r.cases[i] & (1 << d))) continue;
      const x = (i % r.w) + DIR[d][0];
      const y = Math.floor(i / r.w) + DIR[d][1];
      if (x < 0 || y < 0 || x >= r.w || y >= r.h) continue;
      const j = y * r.w + x;
      if (!on.has(j) && r.cases[j] & (1 << ((d + 2) % 4))) { on.add(j); file.push(j); }
    }
  }
  return on;
}
const taille = (r) => Math.min(440 / r.w, 460 / r.h, 116);

// ---------- Calcul des pieuvres : bulle = plus, tache = moins, couronne = le plus grand ----------
const OPS = [(a, b) => a + b, (a, b) => a - b, (a, b) => Math.max(a, b)];
const EXEMPLES = [[1, 0, 2, 3], [5, 1, 3, 2], [2, 2, 5, 5], [2, 0, 2, 4], [4, 1, 1, 3], [4, 2, 1, 4]];
export function question(n) {
  for (;;) {
    const termes = n === 0 ? 2 : 3;
    const q = [rng.int(1, 5)];
    let v = q[0];
    let ok = true;
    for (let i = 1; i < termes; i++) {
      const op = n === 2 && i === 2 ? 2 : rng.int(0, n === 0 ? 1 : 2);
      const b = rng.int(1, 5);
      v = OPS[op](v, b);
      ok &&= v >= 0 && v <= 5;
      q.push(op, b);
    }
    if (ok && (n === 0 || q[1] !== q[3])) return { q, r: v };
  }
}
function operateur(op, x, y, s = 1) {
  if (op === 0) { rond(x, y, 12 * s, 'rgba(0,0,0,0)', { lw: 7 * s }); rond(x, y, 12 * s, 'rgba(0,0,0,0)', { lw: 3.5 * s, encre: P.glace }); }
  if (op === 1) { ovale(x, y, 14 * s, 11 * s, P.danger, { lw: 3 * s }, 0.3); rond(x + 12 * s, y + 10 * s, 5 * s, P.danger, { lw: 2.5 * s }); }
  if (op === 2) { ligne([[x - 14 * s, y + 9 * s], [x - 14 * s, y - 8 * s], [x - 5 * s, y + 1 * s], [x, y - 11 * s], [x + 5 * s, y + 1 * s], [x + 14 * s, y - 8 * s], [x + 14 * s, y + 9 * s], [x - 14 * s, y + 9 * s]], P.secondary, 4 * s); }
}

// ---------- Portrait : on peut vraiment compter les bras ----------
const ABSENTS = [2, 5, 6];
function portraitPieuvre(x, y, col, perdus, chapeau) {
  const bras = (i, w, k) => {
    const a = (-0.12 + (i / 7) * 1.24) * Math.PI;
    const q = (r, d = 0) => [x + Math.cos(a + d) * r, y + 8 + Math.sin(a + d) * r * 0.92];
    courbe([q(34), q(66, 0.1), q(88), q(100, 0.02), q(95, 0.13)], k, w);
  };
  const la = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !ABSENTS.slice(0, perdus).includes(i));
  for (const i of la) bras(i, 18, P.encre);
  for (const i of la) bras(i, 11, col);
  for (const i of ABSENTS.slice(0, perdus)) { // petit pansement
    const a = (-0.12 + (i / 7) * 1.24) * Math.PI;
    const px = x + Math.cos(a) * 49;
    const py = y + 8 + Math.sin(a) * 46;
    rond(px, py, 10, P.creme, { lw: 3.5 });
    ligne([[px - 4, py], [px + 4, py]], P.danger, 3);
    ligne([[px, py - 4], [px, py + 4]], P.danger, 3);
  }
  pieuvre(x, y, 1, { col, bras: 0, fige: true, chapeau });
}

const COL_PIEUVRE = { iris: 'primary', boulon: 'orange', lichen: 'mousse', encre: 'violet' };
const B = {
  levier: BT('levier', 130, 428, 240, 64, 'Tirer le levier'),
  irisV: BT('irisv', 40, 508, 200, 56, 'Voir Iris', { col: 'primary' }),
  carnetV: BT('carnetv', 260, 508, 200, 56, 'Carnet', { col: 'mauve' }),
  ouvrirP: BT('ouvrirp', 130, 250, 240, 64, 'Ouvrir'),
  poeme: BT('poeme', 130, 330, 240, 56, 'Relire le poème', { col: 'mauve' }),
  ameliorer: BT('ameliorer', 60, 0, 380, 70, ''),
  reparer: BT('reparer', 30, 0, 210, 60, 'Réparer', { ico: 'clef', col: 'lueur' }),
  assembler: BT('assembler', 260, 0, 210, 60, 'Assembler', { ico: 'pince', col: 'lueur', t: 19 }),
  toutVendre: BT('toutvendre', 80, 0, 340, 64, 'Tout vendre', { t: 20 }),
  emettre: BT('emettre', 130, 366, 240, 64, 'Émettre'),
  consigneR: BT('consigner', 40, 448, 200, 56, 'Consigne', { col: 'mauve' }),
  irisR: BT('irisr', 260, 448, 200, 56, 'Voir Iris', { col: 'primary' }),
  indice: BT('indice', 80, 0, 340, 66, ''),
  son: BT('sonmenu', 90, 100, 320, 62, ''),
  reset: BT('reset', 90, 182, 320, 62, ''),
  autreCarte: BT('autrecarte', 90, 540, 320, 60, '', { col: 'mauve', t: 20 }),
  page: BT('page', 100, 600, 300, 54, '', { col: 'mauve', t: 19 }),
  fin: BT('finok', 110, 500, 280, 66, 'Continuer'),
};
const couleur = (b) => ({ ...b, o: { ...b.o, col: P[b.o.col] || b.o.col } });
export const D = (g, b, plus = {}) => dess(g, { ...couleur(b), ...plus, o: { ...couleur(b).o, ...(plus.o || {}) } });

// ---------- Les fenêtres ----------
const hauteurDoc = (g, z) => Math.max(330, Math.min(720, couper(g.doc(z.doc)[1], 410, 21).reduce((n, l) => n + 21 * 1.35 * (l ? 1 : 0.55), 0) + 130));
const casesVente = (g) => Object.entries(g.S.butin).filter(([, n]) => n > 0);
const casesRepare = (g) => casesVente(g).filter(([id]) => id.endsWith('*'));
const posCase = (i, y0 = 92) => [28 + (i % 3) * 151, y0 + Math.floor(i / 3) * 116, 142, 106];
const posGrille = (r) => { const s = taille(r); return [(L - s * r.w) / 2, 96, s]; };
const hautPiece = (z) => (z.nom === 'atelier' || z.nom === 'dortoir' ? 590 : z.nom === 'aquarium' ? 640 : 480);
const posObjet = (i) => [40 + (i % 4) * 108, 300 + Math.floor(i / 4) * 104, 96, 94];
const docsConnus = (g) => [...g.S.carnet].reverse();
const pageDocs = (g, z) => docsConnus(g).slice((z.page || 0) * 7, (z.page || 0) * 7 + 7);
const lieuxDe = (z) => Object.entries(LIEUX).filter(([, l]) => (l.ch || 1) === (z.ch || 1));
const FERME = { epave: '', grotte: 'Trop sombre. Il faut la lampe du labo.', module: 'Trop profond. Il faut un scaphandre.', ville: 'Le hangar doit réparer le Nautile.', theatre: 'Trop sombre. Il faut des phares.', puits: 'Trop profond. Il faut un treuil.', carnaval: 'Le quai doit regonfler la méduse.', palais: 'On s\'y perd. Il faut une boussole.', granderoue: 'Trop haut. Il faut des ailes.' };
const CARTES_CH = ['Autour de la station', 'Vers Octopolis', 'Vers le Carnaval'];
const carteSuivante = (g, z) => ((z.ch || 1) % (g.chapitre3() ? 3 : 2)) + 1;
const haut = (s, w, t) => couper(s, w, t).reduce((n, l) => n + t * 1.35 * (l ? 1 : 0.55), 0);
const hautIndices = (g) => 132 + haut(g.objectif()[1], 420, 22) + g.indices().lus.reduce((n, s) => n + haut(s, 394, 20) + 12, 0);

export const ZOOMS = {
  doc: {
    papier: true,
    h: hauteurDoc,
    dessine(g, z) {
      const [t, s] = g.doc(z.doc);
      txt(t, L / 2, 48, { t: 25, al: 'center', col: P.danger });
      ligne([[60, 72], [440, 70]], P.encre, 3);
      bloc(s, 45, 102, 410, { t: 21, col: P.encre, gras: false });
    },
    zones() {},
  },

  iris: {
    h: () => 560,
    dessine(g) {
      const ph = g.phraseIris();
      const t = g.temps;
      const k = Math.floor(t / 1.1) % (ph.length + 1);
      const s = ph[k];
      tete('Iris', P.primary);
      halo(250, 230, 210, s ? P[COULEURS[s[0]]] : P.primary, 0.45);
      pieuvre(250, 234, 2.35 * g.irisE.scale, { col: s ? P[COULEURS[s[0]]] : g.couleurDe('iris'), n: s ? s[1] : 0, t, chapeau: 'noeud', regard: [0, Math.sin(t) * 0.3], parle: s && t % 0.5 < 0.25 ? 1 : 0 });
      const x0 = 250 - (ph.length - 1) * 48;
      ph.forEach(([c, n], i) => signe(P[COULEURS[c]], n, x0 + i * 96, 452, i === k ? 41 : 35, { contour: i === k ? P.creme : P.encre, lw: i === k ? 5 : 4 }));
      txt(g.gris() ? (g.rendus() < 3 ? `Plus de couleurs, plus de mots. (${g.rendus()} / 3)` : 'Merci ! Et un chiffre, rien que pour toi.') : g.S.faits.chaine && !g.S.resolu.anneaux ? 'Trois signes. Comme trois anneaux ?' : g.S.resolu.vannes ? (g.S.resolu.maths && !g.S.resolu.radio ? 'Elle insiste sur un seul signe.' : 'Rouge, bleu, jaune... comme sur la carte ?') : 'Sa peau change. Elle te dicte quelque chose !', 250, 522, { t: 20, al: 'center' });
    },
    zones(g, add) { add('calin', 120, 90, 260, 300, 'Câlin', () => g.calin()); },
  },

  vannes: {
    h: () => 586,
    dessine(g) {
      tete('Le générateur');
      COULEURS.forEach((c, i) => {
        const x = 140 + (i % 2) * 220;
        const y = 152 + (i >> 1) * 178;
        const a = g.vanneA[i];
        rr(x - 92, y - 76, 184, 162, 14, P.metal2, { lw: 4 });
        for (let k = 0; k < 6; k++) { const q = a + (k / 6) * TOUR; ligne([[x - 30, y], [x - 30 + Math.cos(q) * 44, y + Math.sin(q) * 44]], P.encre, 13); ligne([[x - 30, y], [x - 30 + Math.cos(q) * 43, y + Math.sin(q) * 43]], P[c], 6); }
        rond(x - 30, y, 45, 'rgba(0,0,0,0)', { lw: 17 });
        rond(x - 30, y, 45, 'rgba(0,0,0,0)', { lw: 9, encre: P[c] });
        rond(x - 30, y, 13, P[c], { lw: 4 });
        rr(x + 30, y - 32, 52, 62, 8, P.encre, { lw: 0 });
        txt(String(g.memo.vannes[i]), x + 56, y, { t: 42, al: 'center', col: P.lueur });
      });
      D(g, B.levier);
      D(g, B.irisV);
      D(g, B.carnetV);
    },
    zones(g, add) {
      COULEURS.forEach((c, i) => add(`vanne${i}`, 48 + (i % 2) * 220, 76 + (i >> 1) * 178, 184, 162, `Vanne ${c}`, () => g.tournerVanne(i)));
      zone(add, B.levier, () => g.essayerVannes());
      zone(add, B.irisV, () => g.ouvrir('iris'));
      zone(add, B.carnetV, () => (g.S.carnet.includes('maren1') ? lire(g, 'maren1') : (g.dire('Aucune note. Il y avait un carnet par terre, dans le sas.'), g.son('non'))));
    },
  },

  porte: {
    h: () => 410,
    dessine(g) {
      tete('Porte à signes');
      for (let i = 0; i < 5; i++) {
        const x = 28 + i * 90;
        rr(x, 92, 84, 130, 10, P.metal2, { lw: 4.5 });
        rr(x + 8, 104, 68, 106, 7, P.encre, { lw: 0 });
        icone(SYMBOLES[g.memo.porte[i]], x + 42, 157 + g.roueY[i], 1.45);
        for (const [y, k] of [[110, -1], [204, 1]]) ligne([[x + 34, y], [x + 42, y + k * 6], [x + 50, y]], P.mauve, 3.5);
      }
      D(g, B.ouvrirP);
      D(g, B.poeme);
    },
    zones(g, add) {
      for (let i = 0; i < 5; i++) add(`roue${i}`, 28 + i * 90, 88, 84, 138, 'Signe suivant', () => g.tournerRoue(i));
      zone(add, B.ouvrirP, () => g.essayerPorte());
      zone(add, B.poeme, () => (g.S.carnet.includes('poeme') ? lire(g, 'poeme') : (g.dire('Quel poème ? Il faudrait fouiller le pont, près de la statue.'), g.son('non'))));
    },
  },

  coffre: {
    h: () => 640,
    dessine(g) {
      tete('Coffre du capitaine');
      rr(80, 84, 340, 76, 10, P.encre, { lw: 4 });
      for (let i = 0; i < 5; i++) {
        const ch = g.memo.coffre[i];
        txt(ch ?? '·', 118 + i * 66, 122, { t: 44, al: 'center', col: ch ? P.lueur : P.mauve });
      }
      for (let i = 0; i < 12; i++) {
        const s = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '<', '0', 'OK'][i];
        dess(g, BT(`k${s}`, 86 + (i % 3) * 112, 184 + Math.floor(i / 3) * 106, 102, 88, s, { t: 32, col: s === 'OK' ? P.lueur : s === '<' ? P.mauve : P.secondary }));
      }
    },
    zones(g, add) {
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '<', '0', 'OK'].forEach((s, i) => add(`k${s}`, 86 + (i % 3) * 112, 184 + Math.floor(i / 3) * 106, 102, 94, s, () => g.toucheCoffre(s)));
    },
  },

  horloge: {
    h: () => 520,
    dessine(g) { tete("L'horloge arrêtée"); horloge(250, 290, 190, g.S.codes.heure); },
    zones() {},
  },

  portrait: {
    h: () => 640,
    dessine(g) {
      tete('« Mes trois amies »');
      rr(26, 80, 448, 532, 6, P.prune, { lw: 5 });
      const c = g.S.codes;
      [[142, 172, 'primary', 'noeud'], [360, 226, 'secondary', null], [196, 440, 'glace', null]].forEach(([x, y, k, ch], i) => portraitPieuvre(x, y, P[k], i === c.brasQui ? c.brasPerdus : 0, ch));
      txt('Oriol', 420, 580, { t: 24, al: 'center', col: P.mauve });
    },
    zones() {},
  },

  fresque: {
    h: () => 480,
    dessine(g) {
      tete('La fresque');
      rr(30, 84, 440, 360, 16, P.bois, { lw: 5, vers: P.brun, y0: 84, y1: 444 });
      pieuvre(250, 260, 2.3, { fige: true, col: P.bleu, n: g.S.codes.fresque });
      for (const [x, y, k] of [[80, 130, 1], [420, 140, -1], [84, 400, 1], [416, 404, -1]]) { ctx().save(); ctx().translate(x, y); ctx().scale(k, 1); icone('poisson', 0, 0, 0.9); ctx().restore(); }
    },
    zones() {},
  },

  maths: {
    h: () => 700,
    dessine(g) {
      const m = g.memo.maths;
      tete('Professeur Encre', P.mauve);
      pieuvre(96, 128, 0.82, { col: P.violet, chapeau: 'lunettes', t: g.temps, regard: [0.6, 0.6] });
      txt('Chaque motif est un nombre.', 176, 108, { t: 19 });
      txt('Chaque signe, un calcul.', 176, 138, { t: 19 });
      for (let i = 0; i < 3; i++) { rond(188 + i * 32, 168, 10, i < m.n ? P.lueur : P.encre, { lw: 3.5 }); }
      rr(26, 196, 448, 190, 10, P.encre, { lw: 4, encre: P.bois });
      EXEMPLES.forEach(([a, op, b, r], i) => {
        const x = 54 + (i >= 3 ? 222 : 0);
        const y = 228 + (i % 3) * 62;
        signe(P.mauve, a, x, y, 22, { lw: 3 });
        operateur(op, x + 44, y, 0.85);
        signe(P.mauve, b, x + 88, y, 22, { lw: 3 });
        for (const d of [-4, 4]) ligne([[x + 118, y + d], [x + 132, y + d]], P.creme, 3.5);
        signe(P.mauve, r, x + 162, y, 22, { lw: 3 });
      });
      const { q } = m.q;
      const nb = (q.length + 1) / 2;
      const x0 = 250 - ((nb - 1) * 106 + 116) / 2;
      for (let i = 0; i < nb; i++) {
        signe(P.vert, q[i * 2], x0 + i * 106, 446, 35);
        if (i) operateur(q[i * 2 - 1], x0 + i * 106 - 53, 446, 1.1);
      }
      for (const d of [-6, 6]) ligne([[x0 + nb * 106 - 62, 446 + d], [x0 + nb * 106 - 42, 446 + d]], P.creme, 5);
      txt('?', x0 + nb * 106 + 4, 448, { t: 52, al: 'center', col: P.secondary, bord: 6 });
      for (let i = 0; i < 6; i++) signe(g.appui === `rep${i}` ? P.lueur : P.orange, i, 92 + (i % 3) * 158, 544 + (i >= 3 ? 94 : 0), 41);
    },
    zones(g, add) { for (let i = 0; i < 6; i++) add(`rep${i}`, 36 + (i % 3) * 158, 499 + (i >= 3 ? 94 : 0), 112, 90, 'Répondre', () => g.repondre(i)); },
  },

  radio: {
    h: () => 530,
    dessine(g) {
      tete('Radio de secours');
      rr(34, 84, 432, 76, 10, P.encre, { lw: 4 });
      const c = ctx();
      c.beginPath();
      for (let i = 0; i <= 60; i++) c[i ? 'lineTo' : 'moveTo'](50 + i * 6.7, 122 + Math.sin(i * 0.5 + g.temps * 9) * 16 * Math.sin(i * 0.13 + g.temps * 2));
      c.lineWidth = 3.5;
      c.strokeStyle = P.lueur;
      c.stroke();
      COULEURS.forEach((k, i) => {
        const x = 84 + i * 111;
        rond(x, 230, 46, P[k], { lw: 5 });
        rond(x, 230, 31, P.encre, { lw: 0 });
        txt(String(g.memo.radio[i]), x, 232, { t: 40, al: 'center', col: P.creme });
        const a = -2.2 + g.memo.radio[i] * 0.49 - 0.0;
        ligne([[x + Math.cos(a - 0.01) * 34, 230 + Math.sin(a) * 34], [x + Math.cos(a) * 44, 230 + Math.sin(a) * 44]], P.creme, 6);
        txt(k, x, 302, { t: 19, al: 'center' });
      });
      D(g, B.emettre);
      D(g, B.consigneR);
      D(g, B.irisR);
    },
    zones(g, add) {
      COULEURS.forEach((k, i) => add(`bouton${i}`, 32 + i * 111, 176, 104, 140, `Bouton ${k}`, () => g.tournerRadio(i)));
      zone(add, B.emettre, () => g.essayerRadio());
      zone(add, B.consigneR, () => (g.S.carnet.includes('consigne') ? lire(g, 'consigne') : (g.dire('Une feuille est posée à gauche de la radio.'), g.son('non'))));
      zone(add, B.irisR, () => g.ouvrir('iris'));
    },
  },

  piece: {
    h: (g, z) => hautPiece(z),
    dessine(g, z) {
      const n = g.niveau(z.nom);
      const { nom, effets } = PIECES[z.nom];
      tete(nom);
      for (let i = 0; i < 3; i++) etoile(206 + i * 44, 92, 19, i < n ? P.secondary : P.metal2, { lw: 4 });
      txt('Maintenant', 40, 142, { t: 18, col: P.mauve });
      let y = 170 + bloc(effets[n], 40, 170, 420, { t: 21 });
      if (n < 3) {
        txt('Après travaux', 40, y + 14, { t: 18, col: P.lueur });
        y += 42;
        y += bloc(effets[n + 1], 40, y, 420, { t: 21, col: P.lueur });
      }
      const h = hautPiece(z);
      if (z.nom === 'atelier') { D(g, B.reparer, { y: 402, o: { actif: n > 0 } }); D(g, B.assembler, { y: 402, o: { actif: n > 0 } }); }
      if (z.nom === 'dortoir') {
        const la = g.equipe();
        if (!la.length) bloc("Tout l'équipage est encore à Octopolis. Aide-les, et ils reviendront.", 40, 372, 420, { t: 19, col: P.mauve });
        la.forEach((q, i) => { const ok = g.logesEquipe().includes(q); ctx().globalAlpha = ok ? 1 : 0.45; humain(q, 74 + i * 88, 392, 0.62, { t: g.temps + i, coucou: ok && i % 2 === 0, humeur: ok ? 'content' : 'triste' }); ctx().globalAlpha = 1; txt(EQUIPAGE[q].nom, 74 + i * 88, 456, { t: 17, al: 'center', col: ok ? P.lueur : P.mauve }); });
      }
      if (z.nom === 'aquarium') {
        if (!g.S.pieuvres.length) bloc("Personne pour l'instant. Des pieuvres attendent peut-être de l'aide, dehors.", 40, 360, 420, { t: 19, col: P.mauve });
        g.S.pieuvres.forEach((p, i) => {
          const yy = 372 + i * 66;
          const d = PIEUVRES[p];
          pieuvre(70, yy, 0.46, { col: g.couleurDe(p), chapeau: TENUES[p], t: g.temps + i, humeur: g.travaille(p) ? 'content' : 'triste' });
          txt(`${d.nom}, ${d.metier.toLowerCase()}`, 116, yy - 12, { t: 20, col: P[COL_PIEUVRE[p]] });
          txt(g.travaille(p) ? d.texte : "Attend une place à l'aquarium.", 116, yy + 14, { t: 16, gras: false });
        });
      }
      if (n < 3) {
        const c = g.cout(z.nom);
        const manque = g.manque(z.nom);
        D(g, B.ameliorer, { y: h - 96, s: manque || `Travaux : ${c} perles`, o: { actif: g.S.perles >= c && !manque, ico: 'perle' } });
      } else txt('Pièce terminée !', L / 2, h - 60, { t: 25, al: 'center', col: P.secondary, bord: 5 });
    },
    zones(g, add, z) {
      const h = hautPiece(z);
      if (z.nom === 'atelier') {
        const non = () => { g.dire("L'atelier est en ruine. D'abord, les travaux !"); g.son('non'); };
        zone(add, { ...B.reparer, y: 402 }, () => (g.niveau('atelier') ? g.ouvrir('reparer') : non()));
        zone(add, { ...B.assembler, y: 402 }, () => (g.niveau('atelier') ? g.ouvrir('assembler') : non()));
      }
      if (g.niveau(z.nom) < 3) add('ameliorer', 60, h - 96, 380, 70, 'Faire les travaux', () => g.travaux(z.nom));
    },
  },

  reparer: {
    h: () => 500,
    dessine(g) {
      tete('À réparer');
      const la = casesRepare(g);
      if (!la.length) {
        icone('clef', 250, 220, 2.4);
        bloc('Rien de cassé dans ton sac. Les lieux cachent des montres, des lanternes, des boîtes à musique...', 60, 320, 380, { t: 21 });
      }
      la.forEach(([id, n], i) => {
        const [x, y, w, h] = posCase(i);
        rr(x, y, w, h, 12, g.appui === `r${id}` ? P.mauve : P.metal2, { lw: 4 });
        objet(id, x + 42, y + 44, 1.2);
        txt(`x${n}`, x + 104, y + 34, { t: 22, al: 'center' });
        txt(`${g.prix(id)} > ${g.prix(id.slice(0, -1))}`, x + w / 2, y + 88, { t: 18, al: 'center', col: P.secondary });
      });
    },
    zones(g, add) {
      casesRepare(g).forEach(([id], i) => add(`r${id}`, ...posCase(i), BUTIN[id.slice(0, -1)].nom, () => g.reparer(id)));
    },
  },

  tuyaux: {
    h: (g, z) => 142 + taille(z.r) * z.r.h,
    dessine(g, z) {
      const r = z.r;
      tete(BUTIN[z.objet.slice(0, -1)].nom);
      txt('Relie toutes les cases à la pile', L / 2, 78, { t: 18, al: 'center', col: P.mauve });
      const [x0, y0, s] = posGrille(r);
      const on = z.on;
      const c = ctx();
      rr(x0 - 8, y0 - 2, s * r.w + 16, s * r.h + 14, 12, P.encre, { lw: 0 });
      for (let i = 0; i < r.cases.length; i++) {
        const x = x0 + ((i % r.w) + 0.5) * s;
        const y = y0 + 5 + (Math.floor(i / r.w) + 0.5) * s;
        rr(x - s / 2 + 3, y - s / 2 + 3, s - 6, s - 6, 10, on.has(i) ? P.sarcelle : P.metal2, { lw: 0 });
        c.save();
        c.translate(x, y);
        c.rotate(r.ang[i]);
        const col = on.has(i) ? P.lueur : P.metal;
        for (const [k, w] of [[P.encre, 0.26], [col, 0.14]]) for (let d = 0; d < 4; d++) if (r.cases[i] & (1 << d)) ligne([[0, 0], [DIR[d][0] * s * 0.44, DIR[d][1] * s * 0.44]], k, s * w);
        c.restore();
        const bouts = [0, 1, 2, 3].filter((d) => r.cases[i] & (1 << d)).length;
        if (i === r.src) { rr(x - s * 0.2, y - s * 0.24, s * 0.4, s * 0.48, 6, P.secondary, { lw: 4 }); etoile(x, y, s * 0.13, P.danger, { lw: 0 }); } else if (bouts === 1) { if (on.has(i)) halo(x, y, s * 0.5, P.secondary, 0.8); rond(x, y, s * 0.19, on.has(i) ? P.secondary : P.metal, { lw: 4 }); }
      }
    },
    zones(g, add, z) {
      const [x0, y0, s] = posGrille(z.r);
      if (!z.r.fini) for (let i = 0; i < z.r.cases.length; i++) add(`c${i}`, x0 + (i % z.r.w) * s, y0 + 5 + Math.floor(i / z.r.w) * s, s, s, '', () => g.tournerTuyau(z, i));
    },
  },

  assembler: {
    h: () => 530,
    dessine(g) {
      tete("Assembler");
      txt('« Ça tient, ça rebondit, ça coupe. »', L / 2, 88, { t: 20, al: 'center', col: P.mauve });
      for (let i = 0; i < 3; i++) {
        rr(60 + i * 134, 120, 112, 112, 14, P.encre, { lw: 4, encre: P.bois });
        const o = g.memo.etabli[i];
        if (o) icone(o, 116 + i * 134, 176, 2);
        if (i) txt('+', 49 + i * 134 + 4, 176, { t: 30, al: 'center', col: P.secondary });
      }
      txt('Ton sac', 40, 272, { t: 19, col: P.mauve });
      const la = g.S.objets;
      if (!la.length) bloc('Rien à assembler pour le moment. Fouille les tonneaux, les tiroirs, les coffres.', 40, 320, 420, { t: 20 });
      la.forEach((o, i) => {
        const [x, y, w, h] = posObjet(i);
        ctx().globalAlpha = g.memo.etabli.includes(o) ? 0.35 : 1;
        rr(x, y, w, h, 12, P.metal2, { lw: 4 });
        icone(o, x + w / 2, y + h / 2, 1.5);
        ctx().globalAlpha = 1;
      });
    },
    zones(g, add) {
      g.S.objets.forEach((o, i) => add(`o${o}`, ...posObjet(i), OBJETS[o], () => g.poserEtabli(o)));
      for (let i = 0; i < 3; i++) if (g.memo.etabli[i]) add(`e${i}`, 60 + i * 134, 120, 112, 112, 'Retirer', () => { g.memo.etabli.splice(i, 1); g.son('clic'); g.sale = true; });
    },
  },

  vente: {
    h: (g) => 204 + 116 * Math.min(5, Math.max(3, Math.ceil(casesVente(g).length / 3))),
    dessine(g) {
      tete('Le tube de vente');
      const la = casesVente(g);
      txt('Un acheteur mystère paie en perles.', L / 2, 78, { t: 18, al: 'center', col: P.mauve });
      if (!la.length) {
        rr(205, 160, 90, 190, 14, P.glace, { vers: P.eau1, y0: 160, y1: 350, lw: 5 });
        bloc('Ton sac est vide. Pars plonger et ramasse tout ce qui brille !', 60, 420, 380, { t: 22 });
        return;
      }
      la.slice(0, 15).forEach(([id, n], i) => {
        const [x, y, w, h] = posCase(i, 98);
        rr(x, y, w, h, 12, g.appui === `v${id}` ? P.mauve : P.metal2, { lw: 4 });
        objet(id, x + 42, y + 42, 1.15);
        txt(`x${n}`, x + 104, y + 34, { t: 22, al: 'center' });
        icone('perle', x + 44, y + 88, 0.52);
        txt(String(g.prix(id)), x + 60, y + 89, { t: 20, col: P.secondary });
      });
      D(g, B.toutVendre, { s: 'Tout vendre, sauf cassé', y: ZOOMS.vente.h(g) - 88, o: { actif: la.some(([id]) => !id.endsWith('*')) } });
    },
    zones(g, add) {
      casesVente(g).slice(0, 15).forEach(([id], i) => add(`v${id}`, ...posCase(i, 98), BUTIN[id.replace('*', '')].nom, () => g.vendre(id, 1, i)));
      if (casesVente(g).length) zone(add, { ...B.toutVendre, y: ZOOMS.vente.h(g) - 88 }, () => g.toutVendre());
    },
  },

  carte: { // ch : 1 autour de la station, 2 avec le Nautile, 3 avec la méduse-ballon
    h: (g) => (g.chapitre2() ? 630 : 560),
    dessine(g, z) {
      tete('Où plonger ?');
      lieuxDe(z).forEach(([id, l], i) => {
        const y = 88 + i * 148;
        const ok = g.ouvert(id);
        rr(30, y, 440, 130, 18, g.appui === `va${id}` ? P.mauve : ok ? P.sarcelle : P.metal2, { vers: P.bg, y0: y, y1: y + 170, lw: 5 });
        if (ok) signe(P[l.couleur], Math.min(5, g.nbTrouvailles(id)), 92, y + 65, 40);
        else { rond(92, y + 65, 40, P.encre, { lw: 4, encre: P[l.couleur] }); txt('?', 92, y + 68, { t: 44, al: 'center', col: P[l.couleur] }); }
        txt(l.nom, 152, y + 46, { t: 23 });
        txt(ok ? 'En route !' : FERME[id], 152, y + 84, { t: 17, gras: false, col: ok ? P.lueur : P.mauve });
      });
      if (g.chapitre2()) D(g, B.autreCarte, { s: CARTES_CH[carteSuivante(g, z) - 1] });
    },
    zones(g, add, z) {
      lieuxDe(z).forEach(([id, l], i) => add(`va${id}`, 30, 88 + i * 148, 440, 130, l.nom, () => {
        if (g.ouvert(id)) g.aller(l.vues[0]);
        else { g.dire(FERME[id]); g.son('non'); }
      }));
      if (g.chapitre2()) zone(add, B.autreCarte, () => { z.ch = carteSuivante(g, z); g.son('ouvre'); });
    },
  },

  indice: {
    h: (g) => Math.max(560, hautIndices(g) + 110),
    dessine(g, z) {
      const h = g.indices();
      tete("Besoin d'aide ?");
      txt('À faire', 40, 92, { t: 18, col: P.mauve });
      let y = 118 + bloc(g.objectif()[1], 40, 118, 420, { t: 22, gras: true, col: P.lueur }) + 14;
      h.lus.forEach((s) => { ovale(48, y, 6, 6, P.secondary, { lw: 2.5 }); y += bloc(s, 66, y, 394, { t: 20 }) + 12; });
      const bas = ZOOMS.indice.h(g, z) - 92;
      if (h.n < 3) D(g, B.indice, { y: bas, s: h.prix ? `Indice : ${h.prix} perles` : 'Indice gratuit', o: { actif: g.S.perles >= h.prix, ico: 'ampoule' } });
      else txt('Tu sais tout !', L / 2, bas + 40, { t: 22, al: 'center', col: P.secondary });
    },
    zones(g, add, z) { if (g.indices().n < 3) add('indice', 80, ZOOMS.indice.h(g, z) - 92, 340, 66, 'Indice', () => { if (g.acheterIndice()) g.son('indice'); else { g.son('non'); g.dire('Pas assez de perles. Va vendre des trouvailles !'); } }); },
  },

  carnet: { // 7 notes par page, les plus récentes d'abord
    h: () => 680,
    dessine(g, z) {
      tete('Carnet');
      txt('À faire', 40, 90, { t: 18, col: P.mauve });
      bloc(g.objectif()[1], 40, 116, 420, { t: 21, gras: true, col: P.lueur });
      if (!docsConnus(g).length) txt('Aucune note trouvée.', 40, 190, { t: 20 });
      pageDocs(g, z).forEach((d, i) => {
        const y = 166 + i * 60;
        rr(34, y, 432, 52, 10, g.appui === `d${d}` ? P.secondary : P.creme, { lw: 4 });
        txt(g.doc(d)[0], 56, y + 27, { t: 20, col: P.encre });
      });
      if (docsConnus(g).length > 7) D(g, B.page, { s: z.page ? 'Notes récentes' : 'Notes plus anciennes' });
    },
    zones(g, add, z) {
      pageDocs(g, z).forEach((d, i) => add(`d${d}`, 34, 166 + i * 60, 432, 56, 'Lire', () => lire(g, d)));
      if (docsConnus(g).length > 7) zone(add, B.page, () => { const n = Math.ceil(docsConnus(g).length / 7); z.page = ((z.page || 0) + 1) % n; g.son('ouvre'); });
    },
  },

  menu: {
    h: () => 350,
    dessine(g, z) {
      tete('Réglages');
      D(g, B.son, { s: isMuted() ? 'Son : coupé' : 'Son : activé', o: { col: P.lueur } });
      D(g, B.reset, { s: z.sur ? 'Tout effacer ? Oui !' : 'Recommencer à zéro', o: { col: z.sur ? P.danger : P.mauve } });
      txt('La partie se sauve toute seule.', L / 2, 292, { t: 19, al: 'center' });
    },
    zones(g, add, z) {
      zone(add, B.son, () => { toggleMute(); g.son('clic'); });
      zone(add, B.reset, () => { if (z.sur) g.recommencer(); else { z.sur = true; g.son('non'); } });
    },
  },

  fin: {
    h: () => 600,
    dessine(g) {
      titre('Chapitre 1', L / 2, 70, 44, P.secondary, g.temps);
      txt('terminé !', L / 2, 124, { t: 28, al: 'center', col: P.lueur, bord: 6 });
      ['iris', ...g.S.pieuvres].forEach((p, i, la) => pieuvre(250 + (i - (la.length - 1) / 2) * 112, 244 + Math.abs(Math.sin(g.temps * 4 + i)) * -12, 0.8, { col: P[COL_PIEUVRE[p]], chapeau: TENUES[p], t: g.temps + i }));
      const s = [`${Math.floor(g.S.gagne)} perles gagnées`, `${g.S.pieuvres.length + 1} pieuvres amies`, `Station restaurée à ${g.restauration()} %`];
      s.forEach((l, i) => txt(l, L / 2, 346 + i * 38, { t: 23, al: 'center' }));
      txt('Ils remontent bientôt. Que tout soit beau !', L / 2, 468, { t: 18, al: 'center', col: P.mauve });
      D(g, B.fin);
    },
    zones(g, add) { zone(add, B.fin, () => g.fermer()); },
  },
};
export const LARGEUR_ZOOM = L;
