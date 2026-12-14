// Chapitre 2 : fenêtres des énigmes, et mini-jeux de réparation (morceaux, accords, vis).
import { EQUIPAGE, SUSPECTS, ENDROITS, TENUS, BIDONS, notePartition } from './partie2.js';
import { BUTIN } from './partie.js';
import {
  P, ctx, surCalque, rr, rond, ovale, poly, ligne, txt, bloc, icone, objet, signe, etoile, halo, titre, motif,
} from './dessin.js';
import { ZOOMS, L, tete, BT, dess, zone, D, lire } from './zooms.js';
import { anneaux, COUL_ANNEAUX } from './ville.js';
import { humain, suspect, pepin } from './personnages.js';

const TOUR = Math.PI * 2;
const ICO_LIEU = ['marche', 'theatre', 'fontaine', 'toits'];
const ICO_TENU = ['lanterne', 'filet', 'trompette', 'parapluie'];
const NOMS_RUE = ['Barnabé', 'Dame Nacre', 'Maren', 'Maestro', 'Tante Sépia'];
export const NOTES5 = ['rouge', 'orange', 'jaune', 'vert', 'bleu'];
const TOUCHES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '<', '0', 'OK'];

// Grande image découpée en morceaux (affiche, objet à recoller). Une seule à la fois.
const image = document.createElement('canvas');
image.width = image.height = 840;
const ic = image.getContext('2d');
function peindreImage(fn) {
  ic.setTransform(2, 0, 0, 2, 0, 0);
  ic.clearRect(0, 0, 420, 420);
  surCalque(ic, fn);
}
export function imageObjet(id) {
  peindreImage(() => { // anneaux décentrés : tous les morceaux sont différents
    rr(-5, -5, 430, 430, 0, P.sarcelle, { lw: 0 });
    for (let i = 9; i > 0; i--) rond(150, 170, i * 44, [P.sarcelle, P.accent, P.violet][i % 3], { lw: 0 });
    for (const [x, y, r] of [[46, 50, 20], [370, 70, 26], [56, 350, 28], [364, 366, 18], [210, 396, 12], [390, 220, 13]]) { rond(x, y, r, P.glace, { lw: 5 }); }
    halo(210, 210, 190, P.secondary, 0.6);
    objet(id, 210, 214, 8.2);
  });
}
export function imageAffiche() {
  peindreImage(() => {
    rr(-5, -5, 430, 430, 0, P.creme, { lw: 0 });
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TOUR; poly([[210, 226], [210 + Math.cos(a) * 420, 226 + Math.sin(a) * 420], [210 + Math.cos(a + 0.17) * 420, 226 + Math.sin(a + 0.17) * 420]], i % 2 ? P.orange : P.secondary, { lw: 0 }); }
    rr(12, 12, 396, 396, 8, 'rgba(0,0,0,0)', { lw: 8 });
    suspect(1, 210, 212, 1.85, { fige: true });
    txt('LE MAESTRO', 210, 48, { t: 44, al: 'center', col: P.danger, bord: 8 });
    txt('ce soir seulement', 210, 380, { t: 28, al: 'center', bord: 8 });
    txt('♪', 60, 190, { t: 66, al: 'center', col: P.violet, bord: 7 });
    txt('♫', 362, 250, { t: 66, al: 'center', col: P.accent, bord: 7 });
  });
}
function morceau(i, w, h, x, y, lw, lh) {
  const sw = image.width / w;
  const sh = image.height / h;
  ctx().drawImage(image, (i % w) * sw, Math.floor(i / w) * sh, sw, sh, x, y, lw, lh);
}

const B2 = {
  zero: BT('zero', 40, 470, 200, 58, 'Recommencer', { col: 'mauve', t: 19 }),
  peser: BT('peser', 130, 0, 240, 62, 'Peser'),
  ecoute: BT('ecoute', 130, 0, 240, 60, 'Réécouter', { col: 'mauve' }),
  accuser: BT('accuser', 256, 610, 214, 62, 'Vérifier'),
  relire: BT('relire', 30, 610, 214, 62, 'Témoignages', { col: 'mauve', t: 19 }),
  iris2: BT('iris2', 130, 606, 240, 56, 'Voir Iris', { col: 'primary' }),
  visser: BT('visser', 110, 452, 280, 78, 'Visser !', { t: 28, col: 'lueur' }),
  fin2: BT('fin2ok', 110, 560, 280, 66, 'Continuer'),
  panneau: BT('annuaireV', 130, 612, 240, 56, 'Le panneau', { col: 'mauve' }),
};
const posSigne = (i, y) => [92 + (i % 3) * 158, y + (i >= 3 ? 94 : 0)];
const posPerle = (i) => [58 + (i % 5) * 96 + (i > 4 ? 48 : 0), 448 + (i > 4 ? 84 : 0)];
const posChoix = (s, k) => [k ? 340 : 196, 106 + s * 122, 132, 104];
const posLueur = (r) => { const s = Math.min(440 / r.w, 500 / r.h, 92); return [(L - s * r.w) / 2, 112, s]; };
export const caseLueur = (r, x, y) => { // numéro de case sous un point de la fenêtre, ou -1
  const [x0, y0, s] = posLueur(r);
  const i = Math.floor((x - x0) / s);
  const j = Math.floor((y - y0) / s);
  if (i < 0 || j < 0 || i >= r.w || j >= r.h) return -1;
  // on garde une petite marge : le doigt peut couper un coin sans se tromper
  if (Math.hypot(x - x0 - (i + 0.5) * s, y - y0 - (j + 0.5) * s) > s * 0.46) return -1;
  return r.cases.includes(j * r.w + i) ? j * r.w + i : -1;
};
const grilleMorceaux = (z) => [40, 96, 420 / z.w, 420 / z.h];
const titreObjet = (z, s) => { tete(BUTIN[z.objet.slice(0, -1)].nom); txt(s, L / 2, 78, { t: 18, al: 'center', col: P.mauve }); };

// Croquis de Sacha : comment les pieuvres écrivent les nombres.
const doc = ZOOMS.doc;
const { h: hDoc, dessine: dDoc } = doc;
doc.h = (g, z) => (z.doc === 'croquis' ? 560 : hDoc(g, z));
doc.dessine = (g, z) => {
  dDoc(g, z);
  if (z.doc !== 'croquis') return;
  txt('Elles comptent leurs maisons !', L / 2, 100, { t: 21, al: 'center', col: P.encre });
  txt('paquets', 270, 128, { t: 16, al: 'center', col: P.danger });
  txt('+ reste', 352, 128, { t: 16, al: 'center', col: P.danger });
  [[6, 1, 0], [7, 1, 1], [8, 1, 2], [12, 2, 0], [13, 2, 1]].forEach(([n, a, b], i) => {
    const y = 174 + i * 70;
    txt(String(n), 130, y, { t: 40, al: 'center', col: P.danger });
    for (const d of [-5, 5]) ligne([[188, y + d], [212, y + d]], P.encre, 4);
    signe(P.vert, a, 276, y, 28);
    signe(P.vert, b, 346, y, 28);
  });
  txt('... et ça continue. Sacha', L / 2, 524, { t: 19, al: 'center', col: P.encre });
};

Object.assign(ZOOMS, {
  annuaire: {
    h: () => 520,
    dessine(g) {
      tete('Habitants de la place');
      NOMS_RUE.forEach((n, i) => {
        const y = 118 + i * 78;
        rr(30, y - 33, 440, 66, 10, P.bois, { lw: 4 });
        txt(n, 56, y + 1, { t: 25, bord: 5 });
        const v = g.S.codes2.habitants[i];
        signe(P.vert, Math.floor(v / 6), 350, y, 26);
        signe(P.vert, v % 6, 418, y, 26);
      });
    },
    zones() {},
  },

  adresse: {
    h: () => 690,
    dessine(g) {
      tete('Sonnette');
      txt('Quel numéro pour Maren ?', L / 2, 84, { t: 20, al: 'center', col: P.mauve });
      rr(160, 104, 180, 72, 10, P.encre, { lw: 4 });
      for (let i = 0; i < 2; i++) txt(g.memo.adresse[i] ?? '·', 214 + i * 72, 141, { t: 44, al: 'center', col: g.memo.adresse[i] ? P.lueur : P.mauve });
      TOUCHES.forEach((s, i) => dess(g, BT(`k${s}`, 86 + (i % 3) * 112, 196 + Math.floor(i / 3) * 102, 102, 84, s, { t: 32, col: s === 'OK' ? P.lueur : s === '<' ? P.mauve : P.secondary })));
      D(g, B2.panneau);
    },
    zones(g, add) {
      TOUCHES.forEach((s, i) => add(`k${s}`, 86 + (i % 3) * 112, 196 + Math.floor(i / 3) * 102, 102, 90, s, () => g.toucheAdresse(s)));
      zone(add, B2.panneau, () => g.ouvrir('annuaire'));
    },
  },

  bidons: {
    h: () => 560,
    dessine(g) {
      const [caps, but] = BIDONS[g.S.codes2.bidons];
      const m = g.memo.bidons;
      tete("L'huile d'Abel");
      bloc(`Abel : « Il me faut ${but} litres pile. Pas une goutte de plus. »`, 40, 92, 420, { t: 20 });
      caps.forEach((cap, i) => {
        const x = 92 + i * 158;
        const h = 90 + cap * 12;
        const y = 420;
        const a = m.vu[i];
        if (m.sel === i) halo(x, y - h / 2, 110, P.lueur, 0.8);
        rr(x - 46, y - h, 92, h, 14, P.encre, { lw: 5, encre: m.sel === i ? P.lueur : P.metal });
        if (a > 0.05) rr(x - 40, y - 6 - (a / cap) * (h - 12), 80, (a / cap) * (h - 12), 9, P.secondary, { lw: 0 });
        for (let k = 1; k < cap; k++) ligne([[x + 28, y - 6 - (k / cap) * (h - 12)], [x + 40, y - 6 - (k / cap) * (h - 12)]], P.metal, 2.5);
        rr(x - 18, y - h - 18, 36, 20, 5, P.metal, { lw: 4 });
        txt(String(m.e[i]), x, y - 36, { t: 42, al: 'center', bord: 8, col: m.e[i] === but ? P.lueur : P.creme });
        txt(`${cap} L`, x, y + 24, { t: 20, al: 'center', col: P.mauve });
      });
      D(g, B2.zero);
      txt(`Coups : ${m.coups}`, 360, 500, { t: 20, al: 'center', col: P.mauve });
    },
    zones(g, add) {
      for (let i = 0; i < 3; i++) add(`bidon${i}`, 20 + i * 158, 160, 146, 296, 'Bidon', () => g.bidon(i));
      zone(add, B2.zero, () => g.viderBidons());
    },
  },

  balance: {
    h: () => 700,
    dessine(g) {
      const m = g.memo.balance;
      tete('La fausse perle');
      bloc(m.pesees.length < 2 ? 'Une des 9 perles est fausse : plus légère. Tu as droit à 2 pesées.' : 'Plus de pesée ! Touche la fausse perle.', 40, 86, 420, { t: 19, col: m.pesees.length < 2 ? P.fg : P.lueur });
      const a = m.penche * 0.17;
      poly([[230, 330], [270, 330], [258, 180], [242, 180]], P.bois, { lw: 4.5 });
      const c = ctx();
      c.save();
      c.translate(250, 178);
      c.rotate(a);
      ligne([[-150, 0], [150, 0]], P.encre, 13);
      ligne([[-148, 0], [148, 0]], P.secondary, 6);
      c.restore();
      for (const k of [-1, 1]) {
        const x = 250 + k * 148 * Math.cos(a);
        const y = 178 + k * 148 * Math.sin(a);
        ligne([[x - 52, y + 76], [x, y], [x + 52, y + 76]], P.encre, 3.5);
        m.place.forEach((p, i, la) => { if (p !== k) return; const n = la.slice(0, i).filter((q) => q === k).length; rond(x - 36 + (n % 4) * 24, y + 62 - Math.floor(n / 4) * 20, 12, P.creme, { lw: 3 }); txt(String(i + 1), x - 36 + (n % 4) * 24, y + 63 - Math.floor(n / 4) * 20, { t: 14, al: 'center', col: P.encre }); });
        ovale(x, y + 80, 62, 11, P.secondary, { lw: 4 });
        txt(k < 0 ? 'gauche' : 'droite', x, y + 108, { t: 17, al: 'center', col: P[k < 0 ? 'bleu' : 'orange'] });
      }
      m.pesees.forEach((s, i) => txt(s, 250, 352 + i * 25, { t: 18, al: 'center', col: P.lueur }));
      for (let i = 0; i < 9; i++) {
        const [x, y] = posPerle(i);
        const col = [P.bleu, P.metal2, P.orange][m.place[i] + 1];
        rond(x, y, 37, col, { lw: 4 });
        rond(x, y, 26, P.creme, { lw: 3.5 });
        txt(String(i + 1), x, y + 1, { t: 24, al: 'center', col: P.encre });
      }
      if (m.pesees.length < 2) D(g, B2.peser, { y: 612 });
    },
    zones(g, add) {
      for (let i = 0; i < 9; i++) { const [x, y] = posPerle(i); add(`perle${i}`, x - 44, y - 40, 88, 80, `Perle ${i + 1}`, () => g.perle(i)); }
      if (g.memo.balance.pesees.length < 2) zone(add, { ...B2.peser, y: 612 }, () => g.peser());
    },
  },

  affiche: {
    h: () => 570,
    dessine(g) {
      tete("L'affiche");
      txt('Fais glisser les morceaux dans le trou', L / 2, 80, { t: 18, al: 'center', col: P.mauve });
      rr(32, 100, 436, 436, 10, P.encre, { lw: 5, encre: P.secondary });
      const m = g.memo.affiche;
      m.cases.forEach((p, i) => {
        if (p === 8 && !m.fini) return;
        const x = 40 + (i % 3) * 140;
        const y = 108 + Math.floor(i / 3) * 140;
        morceau(p, 3, 3, x + (m.fini ? 0 : 2), y + (m.fini ? 0 : 2), m.fini ? 140 : 136, m.fini ? 140 : 136);
      });
    },
    zones(g, add) { if (!g.memo.affiche.fini) for (let i = 0; i < 9; i++) add(`a${i}`, 40 + (i % 3) * 140, 108 + Math.floor(i / 3) * 140, 140, 140, '', () => g.glisser(i)); },
  },

  partition: {
    h: () => 710,
    dessine(g) {
      tete('La mélodie du Maestro');
      const p = g.S.codes2.partition;
      for (let l = 0; l < 4; l++) {
        const y = 118 + l * 84;
        rr(34, y - 36, 432, 72, 10, l === 3 ? P.encre : P.creme, { lw: 4, encre: l === 3 ? P.lueur : P.encre });
        for (let k = -1; k < 2; k++) ligne([[44, y + k * 17], [456, y + k * 17]], l === 3 ? P.metal2 : 'rgba(9,7,32,0.25)', 2.5);
        for (let i = 0; i < 4; i++) {
          const n = l * 4 + i;
          const x = 94 + i * 104;
          const v = l < 3 ? notePartition(p, n) : g.memo.partition[i];
          const on = g.memo.noteJouee === n;
          if (v === undefined) txt('?', x, y + 2, { t: 40, al: 'center', col: i === g.memo.partition.length ? P.lueur : P.mauve });
          else signe(l < 3 ? P.violet : P.orange, v, x, y, on ? 34 : 28, { contour: on ? P.secondary : P.encre });
        }
      }
      for (let i = 0; i < 6; i++) signe(g.appui === `n${i}` ? P.lueur : P.vert, i, ...posSigne(i, 490), 40);
      txt('Finis la dernière ligne', L / 2, 664, { t: 18, al: 'center', col: P.mauve });
    },
    zones(g, add) {
      for (let l = 0; l < 4; l++) add(`ligne${l}`, 34, 82 + l * 84, 432, 72, 'Écouter', () => g.jouerLigne(l));
      for (let i = 0; i < 6; i++) { const [x, y] = posSigne(i, 490); add(`n${i}`, x - 56, y - 45, 112, 90, 'Note', () => g.noter(i)); }
    },
  },

  temoins: {
    h: () => 696,
    dessine(g) {
      tete('Qui était où ?');
      txt('Endroit', 262, 88, { t: 18, al: 'center', col: P.mauve });
      txt('Objet', 406, 88, { t: 18, al: 'center', col: P.mauve });
      SUSPECTS.forEach((n, s) => {
        const y = 158 + s * 122;
        suspect(s, 100, y - 14, 0.48, { t: g.temps + s });
        txt(n, 100, y + 42, { t: 16, al: 'center' });
        for (const k of [0, 1]) {
          const [x, yy, w, h] = posChoix(s, k);
          const v = g.memo.temoins[k][s];
          rr(x, yy, w, h, 13, g.appui === `q${k}${s}` ? P.mauve : v === null ? P.metal2 : k ? P.prune : P.sarcelle, { lw: 4 });
          if (v === null) txt('?', x + w / 2, yy + h / 2 + 2, { t: 44, al: 'center', col: P.mauve });
          else { icone((k ? ICO_TENU : ICO_LIEU)[v], x + w / 2, yy + 42, 1.45); txt((k ? TENUS : ENDROITS)[v].replace(/^(une?|au|à la|sur les) /, ''), x + w / 2, yy + 86, { t: 17, al: 'center' }); }
        }
      });
      D(g, B2.relire);
      D(g, B2.accuser);
    },
    zones(g, add) {
      for (let s = 0; s < 4; s++) for (const k of [0, 1]) add(`q${k}${s}`, ...posChoix(s, k), k ? 'Objet' : 'Endroit', () => g.choisir(k, s));
      zone(add, B2.relire, () => lire(g, 'temoins'));
      zone(add, B2.accuser, () => g.accuser());
    },
  },

  anneaux: {
    h: () => 680,
    dessine(g) {
      tete('Les trois anneaux');
      txt('Le bon signe doit être sous la flèche', L / 2, 80, { t: 18, al: 'center', col: P.mauve });
      anneaux(g, 250, 310, 0.98);
      COUL_ANNEAUX.forEach((k, i) => dess(g, BT(`tour${i}`, 34 + i * 148, 516, 136, 72, 'Tourner', { col: P[k], t: 20 })));
      D(g, B2.iris2);
    },
    zones(g, add) {
      COUL_ANNEAUX.forEach((k, i) => add(`tour${i}`, 34 + i * 148, 516, 136, 78, `Anneau ${k}`, () => g.tournerAnneau(i)));
      zone(add, B2.iris2, () => g.ouvrir('iris'));
    },
  },

  lueurs: {
    h: (g) => { const r = g.memo.lueurs; return 150 + posLueur(r)[2] * r.h; },
    dessine(g) {
      const m = g.memo.lueurs;
      tete(`Lanternes volées ${m.n + 1}/3`);
      txt('Un seul trait, toutes les lanternes', L / 2, 82, { t: 18, al: 'center', col: P.mauve });
      const [x0, y0, s] = posLueur(m);
      const pos = (i) => [x0 + ((i % m.w) + 0.5) * s, y0 + (Math.floor(i / m.w) + 0.5) * s];
      if (m.trace.length > 1) { const pts = m.trace.map(pos); ligne(pts, P.encre, s * 0.3); ligne(pts, P.orange, s * 0.18); }
      for (const i of m.cases) {
        const [x, y] = pos(i);
        const on = m.trace.includes(i);
        if (on) halo(x, y, s * 0.62, P.secondary, 0.7);
        rond(x, y, s * 0.31, on ? P.secondary : P.metal2, { lw: 4, encre: i === m.trace[m.trace.length - 1] ? P.creme : P.encre });
        icone('lampe', x, y + 2, (s / 92) * (on ? 0.95 : 0.8));
        if (i === m.trace[0]) etoile(x + s * 0.26, y - s * 0.26, s * 0.13, P.danger, { lw: 2.5 });
      }
    },
    zones(g, add) {
      const m = g.memo.lueurs;
      const [x0, y0, s] = posLueur(m);
      if (!m.fini) for (const i of m.cases) add(`l${i}`, x0 + (i % m.w) * s, y0 + Math.floor(i / m.w) * s, s, s, '', () => g.lueur(i, true));
    },
  },

  // ---------- Mini-jeux de réparation ----------
  morceaux: {
    h: () => 550,
    dessine(g, z) {
      titreObjet(z, 'Touche deux morceaux pour les échanger');
      const [x0, y0, w, h] = grilleMorceaux(z);
      rr(x0 - 7, y0 - 7, 434, 434, 10, P.encre, { lw: 4, encre: P.bois });
      z.cases.forEach((p, i) => {
        const x = x0 + (i % z.w) * w;
        const y = y0 + Math.floor(i / z.w) * h;
        const k = z.fini ? 0 : 2;
        morceau(p, z.w, z.h, x + k, y + k, w - k * 2, h - k * 2);
        if (z.sel === i) rr(x + 4, y + 4, w - 8, h - 8, 6, 'rgba(184,242,122,0.25)', { lw: 6, encre: P.lueur });
      });
    },
    zones(g, add, z) {
      const [x0, y0, w, h] = grilleMorceaux(z);
      if (!z.fini) z.cases.forEach((_, i) => add(`m${i}`, x0 + (i % z.w) * w, y0 + Math.floor(i / z.w) * h, w, h, '', () => g.echanger(z, i)));
    },
  },

  accords: {
    h: () => 520,
    dessine(g, z) {
      titreObjet(z, z.joue ? 'Écoute et regarde...' : 'À toi ! Même ordre.');
      objet(z.fini ? z.objet.slice(0, -1) : z.objet, 250, 160, 2.5);
      for (let i = 0; i < z.seq.length; i++) rond(250 + (i - (z.seq.length - 1) / 2) * 32, 238, 9, i < z.saisi ? P.lueur : P.encre, { lw: 3.5 });
      NOTES5.forEach((k, i) => {
        const e = z.eclat[i];
        const x = 30 + i * 89;
        if (e > 0.05) halo(x + 42, 340, 100, P[k], e);
        rr(x, 264 + e * 6, 84, 150, 14, P[k], { lw: 5, encre: e > 0.1 ? P.creme : P.encre });
        ctx().globalAlpha = 0.35; rr(x + 10, 274 + e * 6, 64, 12, 5, '#ffffff', { lw: 0 }); ctx().globalAlpha = 1;
        motif(i + 1, x + 42, 356 + e * 6, 26, 26, P.creme);
      });
      D(g, B2.ecoute, { y: 436, o: { actif: !z.joue } });
    },
    zones(g, add, z) {
      if (z.fini) return;
      NOTES5.forEach((k, i) => add(`acc${i}`, 28 + i * 89, 256, 88, 166, k, () => g.accord(z, i)));
      zone(add, { ...B2.ecoute, y: 436 }, () => g.jouerAccords(z));
    },
  },

  vis: {
    h: () => 560,
    dessine(g, z) {
      titreObjet(z, "Visse quand l'aiguille passe dans le vert");
      const c = ctx();
      const x = 250;
      const y = 258;
      rond(x, y, 148, P.metal, { lw: 6 });
      rond(x, y, 122, P.encre, { lw: 4 });
      c.beginPath();
      c.arc(x, y, 102, z.cible - z.large, z.cible + z.large);
      c.lineWidth = 32;
      c.strokeStyle = P.vert;
      c.stroke();
      objet(z.fini ? z.objet.slice(0, -1) : z.objet, x, y, 2.5);
      ligne([[x + Math.cos(z.a) * 66, y + Math.sin(z.a) * 66], [x + Math.cos(z.a) * 126, y + Math.sin(z.a) * 126]], P.encre, 15);
      ligne([[x + Math.cos(z.a) * 68, y + Math.sin(z.a) * 68], [x + Math.cos(z.a) * 124, y + Math.sin(z.a) * 124]], P.secondary, 8);
      for (let i = 0; i < z.n; i++) { // les vis déjà serrées
        const vx = 250 + (i - (z.n - 1) / 2) * 46;
        const ok = i < z.faites;
        rond(vx, 428, 14, ok ? P.lueur : P.metal2, { lw: 4 });
        const a = ok ? 0.8 : 0;
        for (const q of [0, Math.PI / 2]) ligne([[vx - Math.cos(a + q) * 7, 428 - Math.sin(a + q) * 7], [vx + Math.cos(a + q) * 7, 428 + Math.sin(a + q) * 7]], P.encre, 3);
      }
      D(g, B2.visser);
    },
    zones(g, add, z) { if (!z.fini) zone(add, B2.visser, () => g.clavier && g.visser(z)); }, // au doigt : dès l'appui, voir main.js
  },

  fin2: {
    h: () => 660,
    dessine(g) {
      const t = g.temps;
      titre('Chapitre 2', L / 2, 70, 44, P.secondary, t);
      txt('terminé !', L / 2, 124, { t: 28, al: 'center', col: P.lueur, bord: 6 });
      Object.keys(EQUIPAGE).forEach((q, i) => humain(q, 74 + i * 88, 216 + Math.sin(t * 4 + i) * 5, 0.82, { t: t + i, coucou: i % 2 === 0 }));
      halo(250, 350, 110, P.secondary, 0.7);
      pepin(250, 350 - Math.abs(Math.sin(t * 5)) * 14, 0.9, { t });
      icone('lampe', 316, 356, 1.4);
      [`${Math.floor(g.S.gagne)} perles gagnées`, 'Un fantôme démasqué', `Station restaurée à ${g.restauration()} %`].forEach((l, i) => txt(l, L / 2, 440 + i * 36, { t: 23, al: 'center' }));
      D(g, B2.fin2);
    },
    zones(g, add) { zone(add, B2.fin2, () => g.fermer()); },
  },
});
