// La station vue en coupe : décor fixe (calque), vie (chaque image), zones à toucher.
import { PIECES } from './partie.js';
import {
  P, ctx, forme, trace, rr, rond, ovale, poly, ligne, courbe, bancal, brosse, halo, txt, pieuvre, TENUES, icone, yeux, etoile,
} from './dessin.js';

const L = 240;
const H = 192;
export const PLACE = {
  labo: [24, 122], serre: [276, 122],
  chambre: [24, 324], aquarium: [276, 324],
  sas: [24, 526], atelier: [276, 526],
};
export const IRIS = [404, 66];
const COULEUR_PIEUVRE = { boulon: 'orange', lichen: 'mousse', encre: 'violet' };
const COULEUR = ['rouge', 'bleu', 'jaune', 'vert'];

// ---------- Décor fixe ----------
export function eau(haut, bas) {
  const c = ctx();
  const g = c.createLinearGradient(0, haut, 0, bas);
  g.addColorStop(0, P.eau1);
  g.addColorStop(0.55, P.eau2);
  g.addColorStop(1, P.bg);
  c.fillStyle = g;
  c.fillRect(-10, haut, 560, bas - haut);
  brosse(trace((p) => p.rect(-10, haut, 560, bas - haut)), [0, haut, 540, (bas - haut) * 0.7], [P.accent, P.mauve, P.eau1, P.bg], 70, 3, { alpha: 0.1, ep: 44, long: 0.5, angle: -0.35 });
}
// Pic rocheux crochu.
export function pic(x, y, w, h, col, pente = 1, o = { lw: 0 }) {
  forme(trace((p) => {
    p.moveTo(x - w / 2, y);
    p.bezierCurveTo(x - w * 0.22, y - h * 0.35, x - w * 0.14, y - h * 0.85, x + pente * w * 0.36, y - h);
    p.bezierCurveTo(x + w * 0.02, y - h * 0.8, x + w * 0.2, y - h * 0.35, x + w / 2, y);
    p.closePath();
  }), col, o);
}
export function algue(x, y, h, col, k = 1, w = 13) {
  const pts = [[x, y], [x + 22 * k, y - h * 0.3], [x, y - h * 0.55], [x - 20 * k, y - h * 0.8], [x + 8 * k, y - h]];
  courbe(pts, P.encre, w + 6);
  courbe(pts, col, w);
}
function pose(x, y, a, fn) {
  const c = ctx();
  c.save();
  c.translate(x, y);
  c.rotate(a);
  fn();
  c.restore();
}

// Mobilier par niveau (repère de la pièce : 240 x 192, sol à 166).
export const meubles = {
  sas(n) {
    rr(12, 58, 82, 104, 8, P.metal, { vers: P.metal2, y0: 58, y1: 162 });
    COULEUR.forEach((k, i) => rond(32 + (i % 2) * 40, 84 + (i >> 1) * 34, 12, P[k], { lw: 3.5 }));
    ligne([[94, 130], [108, 112]], P.encre, 9);
    ligne([[94, 130], [108, 112]], P.metal, 4);
    rond(109, 110, 7, P.danger, { lw: 3 });
    courbe([[50, 58], [50, 20], [90, 12]], P.encre, 11);
    courbe([[50, 58], [50, 20], [90, 12]], P.metal, 5);
    // Porte ronde
    rond(160, 100, 44, P.metal2, { lw: 5 });
    rond(160, 100, 33, n ? P.eau1 : P.bg, { lw: 4 });
    for (let i = 0; i < 8; i++) rond(160 + Math.cos(i * 0.785) * 38.5, 100 + Math.sin(i * 0.785) * 38.5, 2.6, P.encre, { lw: 0 });
    courbe([[138, 88], [146, 76], [160, 74]], P.creme, 4);
    // Tube de vente
    rr(212, -4, 24, 150, 8, P.glace, { vers: P.eau1, y0: 0, y1: 150 });
    rr(206, 116, 34, 48, 8, P.orange);
    rond(223, 138, 9, P.encre, { lw: 0 });
  },
  atelier(n) {
    rr(122, 22, 66, 54, 2, P.creme, { lw: 3.5 });
    icone('pince', 155, 49, 1.05);
    if (n) {
      rr(16, 104, 150, 14, 4, P.bois);
      for (const k of [26, 146]) rr(k, 118, 12, 48, 3, P.bois, { lw: 3.5 });
      icone('clef', 44, 92, 0.8);
      icone('montre', 80, 88, 0.75);
      rr(104, 82, 26, 22, 4, P.danger);
      for (let i = 0; i < 8; i++) ligne([[40 + Math.cos(i * 0.785) * 18, 48 + Math.sin(i * 0.785) * 18], [40 + Math.cos(i * 0.785) * 25, 48 + Math.sin(i * 0.785) * 25]], P.encre, 8);
      rond(40, 48, 20, P.metal, { lw: 3.5 });
      rond(40, 48, 8, P.encre, { lw: 0 });
    } else {
      poly([[14, 150], [130, 112], [134, 124], [18, 164]], P.bois);
      rr(26, 130, 11, 38, 2, P.bois, { lw: 3.5 });
      rond(170, 154, 12, P.metal, { lw: 3.5 });
    }
    if (n > 1) {
      poly([[60, 0], [100, 0], [112, 18], [48, 18]], P.danger);
      rr(180, 96, 48, 72, 6, P.metal, { vers: P.metal2, y0: 96, y1: 168 });
      rond(204, 120, 13, P.lueur, { lw: 3.5 });
      ligne([[204, 120], [210, 112]], P.encre, 3);
      rr(188, 146, 32, 10, 3, P.encre, { lw: 0 });
    }
    if (n > 2) {
      rr(198, 24, 34, 62, 3, P.violet);
      icone('sextant', 215, 42, 0.6);
      icone('lampe', 215, 70, 0.5);
      for (let i = 0; i < 6; i++) rond(16 + i * 42, 8 + (i % 2) * 5, 4.5, i % 2 ? P.secondary : P.orange, { lw: 2 });
    }
  },
  serre(n) {
    for (let i = 0; i < 3; i++) {
      const x = 44 + i * 74;
      if (n) {
        const h = [0, 62, 88, 108][n] - (i % 2) * 14;
        algue(x - 8, 142, h * 0.75, P.mousse, -1, 8);
        algue(x + 8, 142, h, P.vert, 1, 9);
        if (n > 2) {
          etoile(x + 14, 142 - h, 12, P.primary, { lw: 3 });
          rond(x + 14, 142 - h, 4, P.secondary, { lw: 2 });
        }
      } else courbe([[x, 140], [x + 4, 108], [x + 20, 112]], P.encre, 5);
      poly([[x - 24, 138], [x + 24, 138], [x + 17, 168], [x - 17, 168]], n ? P.orange : P.metal2);
    }
    if (n > 1) for (const x of [70, 168]) {
      ligne([[x, 0], [x, 14]], P.encre, 4);
      poly([[x - 8, 14], [x + 8, 14], [x + 20, 28], [x - 20, 28]], P.mauve);
    }
    if (n > 2) {
      const liane = [[0, 14], [60, 44], [120, 10], [180, 40], [240, 12]];
      courbe(liane, P.encre, 9);
      courbe(liane, P.mousse, 4.5);
    }
  },
  labo(n) {
    if (n) {
      rr(14, 112, 130, 12, 3, P.metal);
      for (const k of [22, 126]) rr(k, 124, 10, 44, 2, P.metal2, { lw: 3.5 });
      poly([[34, 80], [44, 80], [44, 90], [56, 112], [22, 112], [34, 90]], P.lueur);
      rr(70, 86, 14, 26, 6, P.primary);
      rr(102, 78, 8, 16, 2, P.glace, { lw: 3 });
      rond(106, 100, 12, P.glace, { lw: 3.5 });
      COULEUR.forEach((k, i) => rr(27 + i * 21, 38, 13, 24, 4, P[k], { lw: 3 }));
      rr(20, 60, 92, 7, 2, P.bois, { lw: 3 });
    } else {
      poly([[20, 120], [140, 142], [138, 152], [18, 132]], P.metal2);
      poly([[60, 108], [74, 112], [70, 130], [50, 124]], P.muted, { lw: 3 });
    }
    if (n > 1) { // scaphandre
      rr(168, 144, 18, 24, 5, P.orange);
      rr(192, 144, 18, 24, 5, P.orange);
      rr(166, 92, 46, 56, 12, P.orange);
      rond(189, 70, 25, P.orange);
      rond(189, 70, 15, P.glace, { lw: 3.5 });
      courbe([[179, 62], [184, 56], [192, 58]], '#ffffff', 3);
    }
    if (n > 2) { // sonar
      rond(142, 40, 25, P.metal);
      rond(142, 40, 18, P.encre, { lw: 0 });
      for (const r of [7, 13]) rond(142, 40, r, 'rgba(0,0,0,0)', { lw: 2, encre: P.lueur });
    }
  },
  aquarium(n) {
    const c = ctx();
    rr(14, 22, 212, 146, 14, P.metal);
    const v = trace((p) => p.roundRect(24, 32, 192, 126, 8));
    forme(v, n ? P.eau1 : P.bg, { vers: n ? P.eau2 : P.metal2, y0: 32, y1: 158 });
    if (!n) {
      ligne([[120, 32], [104, 66], [134, 88], [110, 124], [126, 158]], P.creme, 3);
      ligne([[104, 66], [70, 78]], P.creme, 2.5);
      ligne([[134, 88], [176, 96]], P.creme, 2.5);
      return;
    }
    c.save();
    c.clip(v);
    ovale(120, 164, 120, 22, P.secondary);
    algue(42, 154, 60, P.mousse, 1, 7);
    algue(200, 156, 78, P.vert, -1, 7);
    if (n > 1) { // château
      rr(96, 118, 48, 34, 2, P.mauve);
      for (const k of [92, 134]) {
        rr(k, 104, 15, 48, 2, P.mauve);
        poly([[k - 2, 104], [k + 7.5, 88], [k + 17, 104]], P.danger);
      }
      rr(112, 132, 16, 20, 8, P.encre, { lw: 0 });
    }
    if (n > 2) for (const [x, k] of [[62, 1], [172, -1]]) { // coraux
      const a = [[x, 154], [x, 130], [x - 12 * k, 118]];
      const b = [[x, 154], [x, 130], [x + 14 * k, 110]];
      for (const p of [a, b]) courbe(p, P.encre, 11);
      for (const p of [a, b]) courbe(p, P.primary, 6);
    }
    c.restore();
    courbe([[36, 60], [38, 42], [58, 41]], '#ffffff', 5);
  },
  chambre(n) {
    if (n) {
      rr(106, 120, 124, 34, 8, P.bois);
      rr(112, 104, 112, 34, 12, [0, P.metal, P.primary, P.violet][n]);
      rr(116, 94, 38, 24, 10, P.creme);
      rr(222, 88, 11, 78, 4, P.bois);
      rr(102, 112, 10, 54, 4, P.bois);
      rr(40, 122, 40, 46, 4, P.bois);
      rond(60, 144, 3.5, P.secondary, { lw: 2 });
    } else {
      poly([[104, 138], [226, 118], [230, 132], [108, 154]], P.bois);
      rr(120, 146, 10, 22, 2, P.bois, { lw: 3 });
      for (let i = 0; i < 4; i++) courbe([[0, 14 + i * 13], [18 + i * 3, 18 + i * 3], [14 + i * 13, 0]], P.metal, 2);
      ligne([[0, 0], [46, 46]], P.metal, 2);
    }
    if (n > 1) {
      rr(54, 98, 12, 24, 3, P.metal);
      poly([[46, 80], [74, 80], [82, 102], [38, 102]], P.secondary);
      ovale(140, 174, 76, 9, P.danger);
      rr(24, 26, 56, 40, 3, P.secondary);
      rr(30, 32, 44, 28, 1, P.eau1, { lw: 3 });
      icone('poisson', 52, 46, 0.6);
      rond(170, 50, 22, P.metal);
      rond(170, 50, 15, P.eau1, { lw: 3.5 });
    }
    if (n > 2) {
      courbe([[0, 10], [60, 36], [120, 8], [180, 34], [240, 8]], P.encre, 3);
      for (let i = 0; i < 7; i++) etoile(18 + i * 34, i % 2 ? 14 : 23, 8, P.secondary, { lw: 2.5 });
      pieuvre(194, 92, 0.26, { fige: true, col: P.lueur });
      rr(92, 70, 40, 8, 2, P.bois, { lw: 3 });
      ['danger', 'secondary', 'violet', 'mousse'].forEach((k, i) => rr(95 + i * 8, 52, 8, 18, 1, P[k], { lw: 2.5 }));
    }
  },
};

export const MUR = { sas: 'metal2', atelier: 'brun', serre: 'sarcelle', labo: 'nuit', aquarium: 'prune', chambre: 'prune' };

export function fondBase(g, haut, bas) {
  const courant = !!g.S.resolu.vannes;
  eau(haut, bas);
  halo(90, haut + 20, 300, P.accent, 0.5);
  pic(250, 800, 300, 760, P.eau2, 1);
  pic(40, 800, 210, 640, P.bg, 1);
  pic(500, 800, 240, 560, P.bg, -1);
  const sol = trace((p) => {
    p.moveTo(-20, 700);
    p.quadraticCurveTo(140, 676, 300, 704);
    p.quadraticCurveTo(440, 724, 560, 690);
    p.lineTo(560, bas + 20);
    p.lineTo(-20, bas + 20);
    p.closePath();
  });
  forme(sol, P.muted, { vers: P.bg, y0: 690, y1: 860, lw: 5 });
  brosse(sol, [0, 690, 540, 150], [P.mauve, P.accent, P.bg], 40, 9, { alpha: 0.2, ep: 12 });
  // Mât, coupole, coque
  ligne([[148, 60], [140, -14]], P.encre, 13);
  ligne([[148, 60], [140, -14]], P.metal, 6);
  rond(140, -18, 10, courant ? P.lueur : P.danger);
  const toit = trace((p) => {
    p.moveTo(18, 124);
    p.bezierCurveTo(40, 34, 190, 30, 270, 34);
    p.bezierCurveTo(390, 30, 500, 44, 524, 124);
    p.closePath();
  });
  forme(toit, P.metal, { vers: P.metal2, y0: 30, y1: 124, lw: 6 });
  brosse(toit, [20, 30, 500, 95], [P.mauve, P.accent, P.encre, P.orange], 34, 5, { alpha: 0.2, ep: 10, angle: 1.3, long: 0.16 });
  txt('NÉRÉE', 184, 84, { t: 36, al: 'center', col: P.creme, bord: 7, police: '"Arial Black", "sans-serif-black", sans-serif' });
  forme(bancal(10, 112, 520, 616, 5, 3), P.metal2, { lw: 7 });
  for (let i = 0; i < 18; i++) for (const x of [17, 523]) rond(x, 130 + i * 35, 2.6, P.encre, { lw: 0 });
  // Pièces
  for (const [nom, [x, y]] of Object.entries(PLACE)) {
    peindrePiece(nom, x, y, nom === 'sas' ? (courant ? 1 : 0) : g.niveau(nom), courant);
  }
  algue(8, 800, 110, P.bg, 1, 20);
  algue(530, 810, 130, P.bg, -1, 22);
}
export function peindrePiece(nom, x, y, n, courant) {
  const c = ctx();
  {
    const cadre = trace((p) => p.roundRect(x, y, L, H, 12));
    c.save();
    c.clip(cadre);
    const gr = c.createLinearGradient(0, y, 0, y + H);
    gr.addColorStop(0, P[MUR[nom]]);
    gr.addColorStop(1, P.bg);
    c.fillStyle = gr;
    c.fillRect(x, y, L, H);
    c.translate(x, y);
    brosse(trace((p) => p.rect(0, 0, L, H)), [0, 0, L, H], [P.accent, P.mauve, P.encre, P.encre], 26, x + y, { alpha: 0.16, angle: 1.45, ep: 20, long: 0.7 });
    for (let i = 1; i < 5; i++) ligne([[i * 48 + (i % 2) * 4, 0], [i * 48 - 4, 168]], 'rgba(8,6,28,0.35)', 3);
    rr(-6, 166, L + 12, 40, 0, n ? P.bois : P.metal2, { lw: 4 });
    if (n) halo(120, 30, 190, P.secondary, 0.34);
    meubles[nom](n);
    if (!n && nom !== 'sas') { // ruine : flaque, ombre, planches clouées
      ovale(60, 186, 90, 16, P.eau1, { lw: 0 });
      c.fillStyle = 'rgba(10,8,36,0.42)';
      c.fillRect(0, 0, L, H);
      pose(120, 92, -0.16, () => {
        rr(-140, -12, 280, 24, 3, P.bois);
        for (const k of [-104, 104]) rond(k, 0, 3, P.encre, { lw: 0 });
      });
      pose(120, 92, 0.2, () => rr(-140, -12, 280, 24, 3, P.bois));
    }
    if (!courant) {
      c.fillStyle = nom === 'sas' ? 'rgba(10,8,36,0.25)' : 'rgba(10,8,36,0.5)';
      c.fillRect(0, 0, L, H);
    }
    c.restore();
    forme(cadre, 'rgba(0,0,0,0)', { lw: 6 });
  }
}

// ---------- Vie ----------
const AU_TRAVAIL = { boulon: [458, 662, 0.5], lichen: [396, 244, 0.46], encre: [222, 258, 0.44] };
const MAISON = [[346, 426, 0.5], [446, 418, 0.5], [396, 396, 0.46]];

export function vieBase(g) {
  const c = ctx();
  const t = g.temps;
  const courant = !!g.S.resolu.vannes;
  yeux(470, 748, 0.8, t, P.lueur);
  if (!courant) {
    halo(64, 620, 110 + Math.sin(t * 5) * 12, P.danger, 0.5 + Math.sin(t * 5) * 0.2);
    yeux(150, 190, 1, t, P.secondary);
    yeux(360, 400, 1.1, t + 1, P.lueur);
    yeux(400, 190, 0.8, t + 2, P.secondary);
  } else {
    halo(140, -18, 46 + Math.sin(t * 3) * 8, P.lueur, 0.8);
    halo(64, 620, 60, P.lueur, 0.25 + Math.sin(t * 9) * 0.05);
  }
  for (const nom in PLACE) { // gouttes dans les ruines
    if (nom === 'sas' || g.niveau(nom)) continue;
    const [x, y] = PLACE[nom];
    const q = (t * 0.7 + x * 0.01 + y * 0.003) % 1;
    ovale(x + 60, y + 6 + q * q * 178, 3, 5, P.glace, { lw: 0 });
  }
  if (g.niveau('aquarium')) {
    for (let i = 0; i < 5; i++) {
      const q = (t * 0.25 + i * 0.2) % 1;
      c.globalAlpha = 1 - q;
      rond(326 + i * 35 + Math.sin(t * 2 + i) * 4, 474 - q * 112, 3 + (i % 3), P.glace, { lw: 1.5 });
    }
    c.globalAlpha = 1;
  }
  g.S.pieuvres.forEach((p, i) => {
    const o = { col: P[COULEUR_PIEUVRE[p]], chapeau: TENUES[p], t: t + i * 2, regard: [Math.sin(t * 0.6 + i), 0.2] };
    const piece = { boulon: 'atelier', lichen: 'serre', encre: 'labo' }[p];
    if (!g.travaille(p)) pieuvre(60 + i * 64, 744 + Math.sin(t + i) * 3, 0.5, { ...o, humeur: 'triste' });
    else if ((t * 0.05 + i * 0.33) % 1 < 0.55 && g.niveau(piece)) pieuvre(...AU_TRAVAIL[p], o);
    else pieuvre(MAISON[i][0] + Math.sin(t * 0.5 + i * 2) * 10, MAISON[i][1] + Math.sin(t * 0.9 + i) * 5, MAISON[i][2], o);
  });
  // Iris sur le toit : sa peau dit la phrase en boucle.
  const ph = g.phraseIris();
  const s = ph[Math.floor(t / 1.3) % (ph.length + 1)];
  pieuvre(IRIS[0], IRIS[1] + Math.sin(t * 1.4) * 2, 0.92 * g.irisE.scale, { col: s ? P[COULEUR[s[0]]] : P.primary, n: s ? s[1] : 0, t, chapeau: 'noeud', regard: g.regard(IRIS[0], IRIS[1]) });
  if (!g.S.carnet.includes('maren1')) {
    halo(150, 700, 48, P.secondary, 0.6 + Math.sin(t * 4) * 0.25);
    icone('carnet', 150, 698, 0.9);
  }
  for (let i = 0; i < 3; i++) { // poissons
    const q = ((t * (14 + i * 5) + i * 260) % 700) - 80;
    c.save();
    c.translate(i % 2 ? 540 - q : q, -22 + i * 24 + Math.sin(t * 2 + i) * 5);
    c.scale(i % 2 ? 0.45 : -0.45, 0.45);
    icone('poisson', 0, 0);
    c.restore();
  }
}

// ---------- Zones ----------
export function zonesBase(g, z) {
  const noir = !g.S.resolu.vannes;
  z('iris', IRIS[0] - 66, IRIS[1] - 72, 132, 128, 'Iris', () => g.ouvrir('iris'));
  for (const nom of ['labo', 'serre', 'chambre', 'aquarium', 'atelier']) {
    const [x, y] = PLACE[nom];
    const cout = g.cout(nom);
    z(nom, x + 4, y + 4, L - 8, H - 8, PIECES[nom].nom, () => {
      if (noir) {
        g.dire("Trop noir, et quelque chose bouge... Il faut d'abord du courant.");
        g.son('non');
      } else g.ouvrir('piece', { nom });
    }, { prix: noir ? null : cout ?? null, ok: !noir && cout !== undefined && g.S.perles >= cout && !g.manque(nom) });
  }
  if (!g.S.carnet.includes('maren1')) {
    z('carnet1', 112, 668, 76, 64, 'Un carnet', () => {
      g.lire('maren1');
      g.ouvrir('doc', { doc: 'maren1' });
    });
  }
  z('vannes', 34, 576, 94, 116, 'Générateur', () => {
    if (noir) g.ouvrir('vannes');
    else {
      g.dire('Le générateur ronronne. Merci Iris !');
      g.son('clic');
    }
  });
  z('porte', 136, 576, 92, 96, 'Porte du sas', () => {
    if (noir) {
      g.dire('La porte est bloquée. Pas de courant.');
      g.son('non');
    } else g.ouvrir('carte');
  });
  z('tube', 229, 526, 40, 170, 'Tube de vente', () => {
    if (noir) {
      g.dire('Un tube qui monte on ne sait où. Sans courant, il ne sert à rien.');
      g.son('non');
    } else g.ouvrir('vente');
  });
}
