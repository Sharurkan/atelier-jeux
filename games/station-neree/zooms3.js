// Chapitre 3 : fenêtres des énigmes du carnaval.
import { COUL6, CARTES, COTE, rayon, suites, ligneDe, colonneDe, lettres } from './partie3.js';
import { P, ctx, rr, rond, poly, ligne, txt, pieuvre, icone, signe, etoile, halo, titre } from './dessin.js';
import { ZOOMS, L, tete, BT, zone, D, lire } from './zooms.js';
import { horloge } from './lieux.js';
import { rouage, bebe } from './carnaval.js';
import { COULEURS } from './partie.js';

const sousTitre = (s) => txt(s, L / 2, 80, { t: 18, al: 'center', col: P.mauve });
const B3 = {
  essayer: BT('essayer', 256, 610, 204, 60, 'Essayer'),
  effacer: BT('effacer', 40, 610, 204, 60, 'Effacer', { col: 'mauve' }),
  zeroW: BT('zeroW', 130, 560, 240, 56, 'Recommencer', { col: 'mauve', t: 20 }),
  zeroT: BT('zeroT', 130, 548, 240, 56, 'Recommencer', { col: 'mauve', t: 20 }),
  battre: BT('battre', 130, 480, 240, 64, 'Réveiller'),
  journal: BT('journalC', 40, 560, 200, 56, 'Son journal', { col: 'mauve', t: 19 }),
  iris: BT('irisC', 260, 560, 200, 56, 'Voir Iris', { col: 'primary' }),
  fin3: BT('fin3ok', 110, 570, 280, 66, 'Continuer'),
};
const posCoul = (i) => [64 + i * 74, 560];
const posCarte = (i) => [38 + (i % 4) * 108, 100 + Math.floor(i / 4) * 112, 100, 104];
const CW = 70; // case des wagons
const caseW = (i) => [40 + (i % 6) * CW, 106 + Math.floor(i / 6) * CW];
const CR = 64; // case des rayons
const X0R = 58;
const Y0R = 112;
const posR = (x, y) => [X0R + (x + 0.5) * CR, Y0R + (y + 0.5) * CR];
const posReflet = (i, bas) => [250 + ((i % 6) - 2.5) * 73, (bas ? 396 : 140) + Math.floor(i / 6) * 112];
const posTube = (i, n) => { const haut = Math.ceil(n / 2); const r = i < haut ? 0 : 1; const k = r ? i - haut : i; const m = r ? n - haut : haut; return [250 + (k - (m - 1) / 2) * 98, 108 + r * 222]; };
const CP = 52; // case du vitrail
const X0P = 106;
const Y0P = 168;
export const caseVitrail = (x, y) => { const i = Math.floor((x - X0P) / CP); const j = Math.floor((y - Y0P) / CP); return i < 0 || j < 0 || i > 6 || j > 6 ? -1 : j * 7 + i; };

Object.assign(ZOOMS, {
  guichet: {
    h: () => 690,
    dessine(g) {
      const m = g.memo.guichet;
      tete('Guichet automatique');
      for (let l = 0; l < 8; l++) {
        const e = m.essais[l];
        const y = 102 + l * 51;
        const actuel = l === m.essais.length;
        rr(36, y - 22, 428, 45, 9, actuel ? P.prune : P.encre, { lw: 3.5, encre: actuel ? P.lueur : P.encre });
        for (let i = 0; i < 4; i++) {
          const v = e ? e.c[i] : actuel ? m.ligne[i] : undefined;
          if (v === undefined) rond(72 + i * 56, y, 8, P.metal2, { lw: 2.5 }); else signe(P[COUL6[v]], v, 72 + i * 56, y, 18, { lw: 3 });
        }
        if (e) for (let k = 0; k < 4; k++) { const x = 306 + k * 40; if (k < e.r[0]) etoile(x, y, 14, P.lueur, { lw: 3 }); else if (k < e.r[0] + e.r[1]) rond(x, y, 10, 'rgba(0,0,0,0)', { lw: 4.5, encre: P.creme }); else ligne([[x - 5, y], [x + 5, y]], P.metal2, 4); }
      }
      COUL6.forEach((k, i) => { const [x, y] = posCoul(i); ctx().globalAlpha = m.ligne.includes(i) ? 0.35 : 1; signe(P[k], i, x, y, 31); ctx().globalAlpha = 1; });
      txt('Étoile : bonne place. Rond : ailleurs.', L / 2, 508, { t: 17, al: 'center', col: P.mauve });
      D(g, B3.effacer);
      D(g, B3.essayer, { o: { actif: m.ligne.length === 4 } });
    },
    zones(g, add) {
      COUL6.forEach((k, i) => { const [x, y] = posCoul(i); add(`g${i}`, x - 37, y - 36, 74, 74, k, () => g.poserCouleur(i)); });
      zone(add, B3.effacer, () => g.effacerCouleur());
      zone(add, B3.essayer, () => g.essayerGuichet());
    },
  },

  paires: {
    h: () => 610,
    dessine(g) {
      const m = g.memo.paires;
      tete('Le jeu des paires');
      sousTitre(m.calme ? 'Plus rien ne bouge' : `Le manège tourne dans ${5 - (m.rates % 5)} erreurs`);
      m.cartes.forEach((c, i) => {
        const [x, y, w, h] = posCarte(i);
        const v = m.vue[i];
        const l = Math.max(0.06, Math.abs(Math.cos(v * Math.PI)));
        const face = v > 0.5;
        const cx = x + w / 2 + (m.glisse[i]?.[0] || 0);
        const cy = y + h / 2 + (m.glisse[i]?.[1] || 0);
        rr(cx - (w / 2) * l, cy - h / 2, w * l, h, 12, face ? (m.trouve[i] ? P.lueur : P.creme) : P.violet, { lw: 4.5 });
        if (l < 0.3) return;
        if (face) { ctx().save(); ctx().translate(cx, cy); ctx().scale(l, 1); icone(CARTES[c], 0, 0, 1.75); ctx().restore(); } else { rr(cx - (w / 2 - 9) * l, cy - h / 2 + 9, (w - 18) * l, h - 18, 7, 'rgba(0,0,0,0)', { lw: 3, encre: P.secondary }); etoile(cx, cy, 17 * l, P.secondary, { lw: 3.5 }); }
      });
    },
    zones(g, add) { g.memo.paires.cartes.forEach((_, i) => add(`p${i}`, ...posCarte(i), 'Carte', () => g.retourner(i))); },
  },

  wagons: {
    h: () => 636,
    dessine(g) {
      const m = g.memo.wagons;
      tete("Libère l'hippocampe");
      sousTitre('Touche un wagon, puis une case libre');
      rr(30, 96, 440, 440, 12, P.encre, { lw: 6, encre: P.bois });
      rr(456, 106 + 2 * CW + 4, 34, CW - 8, 4, P.vert, { lw: 4 });
      for (let i = 0; i < 36; i++) { const [x, y] = caseW(i); rr(x + 3, y + 3, CW - 6, CW - 6, 7, P.nuit, { lw: 0 }); }
      const COLW = ['primary', 'orange', 'bleu', 'mousse', 'violet', 'danger', 'accent', 'mauve', 'bois', 'sarcelle', 'metal', 'secondary'];
      m.w.forEach(([, , l, v], i) => {
        const [px, py] = m.pos[i];
        const x = 40 + px * CW;
        const y = 106 + py * CW;
        const w = (v ? 1 : l) * CW;
        const h = (v ? l : 1) * CW;
        if (m.sel === i) halo(x + w / 2, y + h / 2, Math.max(w, h) * 0.8, P.lueur, 0.8);
        rr(x + 5, y + 5, w - 10, h - 10, 14, P[COLW[i]], { lw: m.sel === i ? 6 : 4.5, encre: m.sel === i ? P.lueur : P.encre });
        if (i === 0) { rond(x + w / 2, y + h / 2, 26, P.creme, { lw: 3.5 }); icone('hippo', x + w / 2 + 1, y + h / 2 + 1, 0.98); for (const k of [-1, 1]) rond(x + w / 2 + k * 48, y + h / 2, 5, P.secondary, { lw: 2.5 }); }
        else { rr(x + 15, y + 15, w - 30, h - 30, 8, 'rgba(9,7,32,0.28)', { lw: 0 }); for (const k of [-1, 1]) rond(x + w / 2 + (v ? 0 : k * (w / 2 - 22)), y + h / 2 + (v ? k * (h / 2 - 22) : 0), 5, P.secondary, { lw: 2.5 }); }
      });
      D(g, B3.zeroW);
    },
    zones(g, add) {
      for (let i = 0; i < 36; i++) { const [x, y] = caseW(i); add(`w${i}`, x, y, CW, CW, '', () => g.toucherWagon(i % 6, Math.floor(i / 6))); }
      zone(add, B3.zeroW, () => g.remettreWagons());
    },
  },

  miroirH: {
    h: () => 520,
    dessine(g) {
      tete('Dans le miroir rond');
      const c = ctx();
      halo(250, 290, 230, P.glace, 0.5);
      rond(250, 290, 198, P.secondary, { lw: 6 });
      c.save(); c.translate(250, 290); c.scale(-1, 1); horloge(0, 0, 180, [g.S.codes3.heure, 0], false); c.restore();
      ligne([[150, 250], [196, 178]], 'rgba(255,255,255,0.6)', 10);
      ligne([[176, 262], [222, 190]], 'rgba(255,255,255,0.4)', 5);
    },
    zones() {},
  },

  lasers: {
    h: () => 560,
    dessine(g) {
      const r = g.memo.lasers;
      tete('La lampe du palais');
      sousTitre('Touche les miroirs. 3 cristaux, puis la sortie.');
      rr(X0R - 8, Y0R - 8, CR * COTE + 16, CR * COTE + 16, 10, P.encre, { lw: 5, encre: P.bois });
      for (let i = 0; i < COTE * COTE; i++) rr(X0R + (i % COTE) * CR + 3, Y0R + Math.floor(i / COTE) * CR + 3, CR - 6, CR - 6, 6, P.nuit, { lw: 0 });
      const k = rayon(r);
      const bord = ([x, y]) => [X0R + CR * Math.max(-0.08, Math.min(COTE + 0.08, x + 0.5)), Y0R + CR * Math.max(-0.08, Math.min(COTE + 0.08, y + 0.5))];
      const pts = [[X0R - 14, posR(0, r.entree)[1]], ...k.cases.map((i) => posR(i % COTE, Math.floor(i / COTE))), bord(k.fin)];
      const col = k.gagne ? P.lueur : P.danger;
      ctx().globalAlpha = 0.35; ligne(pts, col, 17); ctx().globalAlpha = 1;
      ligne(pts, col, 6);
      ligne(pts, '#ffffff', 2);
      for (const i of r.cristaux) { const [x, y] = posR(i % COTE, Math.floor(i / COTE)); const on = k.cases.includes(i); if (on) halo(x, y, 44, P.glace, 1); poly([[x, y - 21], [x + 13, y], [x, y + 21], [x - 13, y]], on ? P.glace : P.metal2, { lw: 4 }); }
      for (const i in r.miroirs) { const [x, y] = posR(i % COTE, Math.floor(i / COTE)); const a = r.angle[i]; const dx = Math.cos(a) * 23; const dy = Math.sin(a) * 23; ligne([[x - dx, y - dy], [x + dx, y + dy]], P.encre, 14); ligne([[x - dx, y - dy], [x + dx, y + dy]], P.glace, 7); rond(x, y, 5, P.secondary, { lw: 2.5 }); }
      const [ex, ey] = bord(r.sortie);
      rond(X0R - 14, posR(0, r.entree)[1], 15, P.danger, { lw: 4.5 });
      rond(ex, ey, 17, k.gagne ? P.lueur : P.encre, { lw: 5, encre: P.lueur });
      etoile(ex, ey, 9, P.lueur, { lw: 0 });
    },
    zones(g, add) { const r = g.memo.lasers; if (!r.fini) for (const i in r.miroirs) add(`r${i}`, X0R + (i % COTE) * CR, Y0R + Math.floor(i / COTE) * CR, CR, CR, 'Miroir', () => g.tournerMiroir(i)); },
  },

  reflets: {
    h: () => 590,
    dessine(g) {
      const m = g.memo.reflets;
      tete('Les reflets menteurs');
      const c = ctx();
      rr(22, 84, 456, 226, 12, P.prune, { lw: 5 });
      rr(22, 334, 456, 232, 12, P.eau1, { vers: P.eau2, y0: 334, y1: 566, lw: 5, encre: P.secondary });
      for (let k = 0; k < 5; k++) etoile(190 + k * 30, 322, 10, k < m.trouves.length ? P.lueur : P.metal2, { lw: 3 });
      m.vrais.forEach((p, i) => { const [x, y] = posReflet(i, false); pieuvre(x, y, 0.5, { ...p, col: P[p.col], fige: true }); });
      m.reflets.forEach((p, i) => {
        const [x, y] = posReflet(i, true);
        if (m.trouves.includes(i)) { halo(x, y, 60, P.lueur, 0.9); rr(x - 35, y - 46, 70, 94, 12, 'rgba(184,242,122,0.25)', { lw: 4, encre: P.lueur }); }
        c.save(); c.translate(x, y); c.scale(-1, 1); pieuvre(0, 0, 0.5, { ...p, col: P[p.col], fige: true }); c.restore();
      });
    },
    zones(g, add) { for (let i = 0; i < 12; i++) { const [x, y] = posReflet(i, true); add(`f${i}`, x - 37, y - 52, 74, 108, 'Reflet', () => g.denoncer(i)); } },
  },

  tubes: {
    h: () => 624,
    dessine(g) {
      const m = g.memo.tubes;
      tete('Les couleurs volées');
      sousTitre('Une seule couleur par tube');
      m.tubes.forEach((t, i) => {
        const [x, y0] = posTube(i, m.tubes.length);
        const y = y0 + (m.sel === i ? -10 : 0);
        if (m.sel === i) halo(x, y + 92, 120, P.lueur, 0.6);
        rr(x - 30, y, 60, 186, 24, P.encre, { lw: 5, encre: m.sel === i ? P.lueur : P.glace });
        t.forEach((c, k) => { const yy = y + 180 - (k + 1) * 41; rr(x - 24, yy, 48, 42, k ? 2 : 19, P[COUL6[c]], { lw: 0 }); txt(['♥', '~', '★', '+', '◆'][c], x, yy + 21, { t: 18, al: 'center', col: 'rgba(9,7,32,0.5)' }); });
        rr(x - 35, y - 5, 70, 14, 5, t.length === 4 && t.every((c) => c === t[0]) ? P.lueur : P.metal, { lw: 4 });
      });
      D(g, B3.zeroT);
    },
    zones(g, add) {
      const n = g.memo.tubes.tubes.length;
      for (let i = 0; i < n; i++) { const [x, y] = posTube(i, n); add(`u${i}`, x - 47, y - 12, 94, 212, 'Tube', () => g.tube(i)); }
      zone(add, B3.zeroT, () => g.remettreTubes());
    },
  },

  picross: {
    h: () => 590,
    dessine(g) {
      const m = g.memo.picross;
      const but = [...lettres(g.S.codes3.vitrail)].map((c) => c === '#');
      const plein = m.cases.map((c) => c === 1);
      tete('Le vitrail cassé');
      rr(X0P - 5, Y0P - 5, CP * 7 + 10, CP * 7 + 10, 6, P.encre, { lw: 5, encre: P.secondary });
      for (let k = 0; k < 7; k++) {
        const lg = suites(ligneDe(but, k));
        const cl = suites(colonneDe(but, k));
        const okL = suites(ligneDe(plein, k)).join() === lg.join();
        const okC = suites(colonneDe(plein, k)).join() === cl.join();
        lg.forEach((n, i) => txt(String(n), X0P - 22 - (lg.length - 1 - i) * 23, Y0P + (k + 0.5) * CP, { t: 23, al: 'center', col: okL ? P.lueur : P.creme }));
        cl.forEach((n, i) => txt(String(n), X0P + (k + 0.5) * CP, Y0P - 23 - (cl.length - 1 - i) * 24, { t: 23, al: 'center', col: okC ? P.lueur : P.creme }));
      }
      m.cases.forEach((c, i) => {
        const x = X0P + (i % 7) * CP;
        const y = Y0P + Math.floor(i / 7) * CP;
        rr(x + 2, y + 2, CP - 4, CP - 4, 5, c === 1 ? P[['danger', 'orange', 'secondary', 'vert', 'glace', 'bleu', 'mauve'][(i + Math.floor(i / 7)) % 7]] : P.nuit, { lw: 0 });
        if (c === 1) ligne([[x + 11, y + 24], [x + 24, y + 11]], 'rgba(255,255,255,0.55)', 5);
        if (c === 2) { ligne([[x + 18, y + 18], [x + 34, y + 34]], P.metal, 4); ligne([[x + 34, y + 18], [x + 18, y + 34]], P.metal, 4); }
      });
      txt(m.fini ? 'Magnifique !' : 'Un toucher : couleur. Deux : croix.', L / 2, 556, { t: 18, al: 'center', col: m.fini ? P.lueur : P.mauve });
    },
    zones(g, add) { if (!g.memo.picross.fini) for (let i = 0; i < 49; i++) add(`v${i}`, X0P + (i % 7) * CP, Y0P + Math.floor(i / 7) * CP, CP, CP, '', () => g.clavier && g.verre(i, true)); },
  },

  coeur: {
    h: () => 640,
    dessine(g) {
      tete("Le cœur de l'automate");
      const b = 1 + Math.max(0, Math.sin(g.temps * 3)) * 0.05;
      const c = ctx();
      c.save(); c.translate(250, 208); c.scale(b, b);
      halo(0, 0, 150, P.primary, 0.7);
      icoCoeur(P.danger);
      for (let i = 0; i < 8; i++) { const a = g.temps * 0.6 + i * 0.785; ligne([[Math.cos(a) * 14, Math.sin(a) * 14], [Math.cos(a) * 36, Math.sin(a) * 36]], P.secondary, 11); }
      rond(0, 0, 24, P.secondary, { lw: 5 }); rond(0, 0, 9, P.encre, { lw: 0 });
      c.restore();
      COULEURS.forEach((k, i) => {
        const x = 84 + i * 111;
        rond(x, 376, 46, P[k], { lw: 5 });
        rond(x, 376, 31, P.encre, { lw: 0 });
        txt(String(g.memo.coeur[i]), x, 378, { t: 40, al: 'center' });
        txt(k, x, 444, { t: 19, al: 'center' });
      });
      D(g, B3.battre);
      D(g, B3.journal);
      D(g, B3.iris);
    },
    zones(g, add) {
      COULEURS.forEach((k, i) => add(`cad${i}`, 32 + i * 111, 324, 104, 136, `Cadran ${k}`, () => g.tournerCadran(i)));
      zone(add, B3.battre, () => g.essayerCoeur());
      zone(add, B3.journal, () => (g.S.carnet.includes('rouage') ? lire(g, 'rouage') : (g.dire('Son journal ? Il doit être dans les coulisses du palais.'), g.son('non'))));
      zone(add, B3.iris, () => g.ouvrir('iris'));
    },
  },

  fin3: {
    h: () => 670,
    dessine(g) {
      const t = g.temps;
      titre('Chapitre 3', L / 2, 70, 44, P.secondary, t);
      txt('terminé !', L / 2, 124, { t: 28, al: 'center', col: P.lueur, bord: 6 });
      halo(250, 270, 170, P.primary, 0.7);
      rouage(162, 268, 0.92, t, { coucou: true });
      pieuvre(326, 290 - Math.abs(Math.sin(t * 4)) * 14, 1.15, { col: P.primary, t, chapeau: 'noeud', n: [0, 5, 3][Math.floor(t) % 3] });
      for (let i = 0; i < 6; i++) bebe(i, 75 + i * 70, 420, t, false);
      [`${Math.floor(g.S.gagne)} perles gagnées`, 'Toutes les couleurs rendues', `Station restaurée à ${g.restauration()} %`].forEach((l, i) => txt(l, L / 2, 462 + i * 34, { t: 22, al: 'center' }));
      D(g, B3.fin3);
    },
    zones(g, add) { zone(add, B3.fin3, () => g.fermer()); },
  },
});
function icoCoeur(col) {
  const c = ctx();
  c.beginPath();
  c.moveTo(0, 84); c.bezierCurveTo(-130, 10, -92, -96, 0, -44); c.bezierCurveTo(92, -96, 130, 10, 0, 84); c.closePath();
  c.fillStyle = col; c.fill(); c.lineWidth = 7; c.strokeStyle = P.encre; c.lineJoin = 'round'; c.stroke();
}
