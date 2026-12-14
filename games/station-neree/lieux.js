// Les six écrans d'exploration : décor fixe, vie, zones à toucher.
import { rng } from '@kit/index.js';
import { CACHETTES, BUTIN, LIEUX } from './partie.js';
import {
  P, ctx, forme, trace, rr, rond, ovale, poly, ligne, courbe, bancal, brosse, halo, txt, pieuvre, icone, objet, yeux, etoile,
} from './dessin.js';
import { pic, algue } from './base.js';

export const TOUR = Math.PI * 2;
export const VIDE = 'rgba(0,0,0,0)';
export const AFFICHE = '"Arial Black", "sans-serif-black", sans-serif';
export const NOTES = ['rouge', 'orange', 'jaune', 'vert', 'bleu'];
const X_CRISTAL = [66, 166, 270, 374, 474];
const MED = Array.from({ length: 7 }, (_, i) => {
  const a = (i / 7) * TOUR - Math.PI / 2;
  return [270 + Math.cos(a) * 178, 300 + Math.sin(a) * 178];
});

// ---------- Outils de décor ----------
export function ciel(haut, bas, a, b, d, graine) {
  const c = ctx();
  const g = c.createLinearGradient(0, haut, 0, bas);
  g.addColorStop(0, a);
  g.addColorStop(0.5, b);
  g.addColorStop(1, d);
  c.fillStyle = g;
  c.fillRect(-10, haut, 560, bas - haut);
  brosse(trace((p) => p.rect(-10, haut, 560, bas - haut)), [0, haut, 540, bas - haut], [a, P.mauve, P.accent, P.bg], 80, graine, { alpha: 0.12, ep: 46, angle: -0.5, long: 0.45 });
}
export function pose(x, y, a, fn) {
  const c = ctx();
  c.save();
  c.translate(x, y);
  c.rotate(a);
  fn();
  c.restore();
}
export function dans(chemin, fn) {
  const c = ctx();
  c.save();
  c.clip(chemin);
  fn();
  c.restore();
}
export function vignette(haut, bas, f = 0.75) {
  const c = ctx();
  const g = c.createRadialGradient(270, 370, 190, 270, 370, 620);
  g.addColorStop(0, 'rgba(8,6,30,0)');
  g.addColorStop(1, `rgba(8,6,30,${f})`);
  c.fillStyle = g;
  c.fillRect(-10, haut, 560, bas - haut);
}
export function planches(x0, x1, y0, y1, n, col, graine) {
  const p = trace((q) => q.rect(-10, y0, 560, y1 - y0));
  forme(p, col, { vers: P.bg, y0, y1, lw: 5 });
  brosse(p, [0, y0, 540, y1 - y0], [P.encre, P.mauve, P.orange, P.encre], 60, graine, { alpha: 0.16, ep: 9, long: 0.3 });
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    ligne([[x, y0], [270 + (x - 270) * 2.3, y1]], P.encre, 3.5);
  }
}
export function stalactites(y, n, col, k) {
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (540 / n) + ((i * k * 37) % 24) - 12;
    const w = 560 / n + 22;
    const h = 70 + ((i * k * 53) % 120);
    forme(trace((p) => {
      p.moveTo(x - w / 2, y);
      p.quadraticCurveTo(x - w * 0.12, y + h * 0.35, x + (i % 2 ? 5 : -5), y + h);
      p.quadraticCurveTo(x + w * 0.14, y + h * 0.35, x + w / 2, y);
      p.closePath();
    }), col, { lw: 4 });
  }
}
export const sol5 = (points, haut, bas) => trace((p) => {
  const [a, b, d, e, f] = points;
  p.moveTo(-20, a);
  p.quadraticCurveTo(150, b, 275, d);
  p.quadraticCurveTo(415, e, 560, f);
  p.lineTo(560, bas + 10);
  p.lineTo(-20, bas + 10);
  p.closePath();
});

// ---------- Décors fixes ----------
export const FOND = {
  pont(g, haut, bas) {
    ciel(haut, bas, P.sarcelle, P.eau2, P.bg, 21);
    halo(430, 40, 260, P.lueur, 0.65);
    rond(430, 40, 54, P.creme, { lw: 0 });
    halo(430, 40, 90, P.creme, 0.7);
    pic(30, 520, 220, 560, P.bg, 1);
    pic(520, 520, 190, 420, P.bg, -1);
    pose(250, 250, -0.09, () => { // mât brisé et voile en lambeaux
      rr(-12, -330, 24, 350, 4, P.bois, { vers: P.brun, y0: -330, y1: 10 });
      rr(-130, -218, 270, 14, 5, P.bois);
      const v = trace((p) => {
        p.moveTo(-120, -206);
        p.quadraticCurveTo(0, -190, 128, -206);
        p.quadraticCurveTo(104, -120, 122, -50);
        for (const [x, y] of [[84, -82], [66, -24], [30, -74], [-4, -34], [-30, -86], [-74, -28], [-84, -76], [-124, -50]]) p.lineTo(x, y);
        p.quadraticCurveTo(-96, -120, -120, -206);
      });
      forme(v, P.mauve, { vers: P.violet, y0: -206, y1: -20, lw: 5 });
      brosse(v, [-120, -206, 250, 180], [P.creme, P.bg, P.accent], 26, 4, { alpha: 0.16, angle: 1.5, ep: 12 });
      pieuvre(0, -136, 0.5, { fige: true, col: P.bg });
      poly([[0, -330], [64, -312], [40, -300], [66, -284], [0, -286]], P.danger);
    });
    // Cabine tordue
    const mur = trace((p) => {
      p.moveTo(134, 512);
      p.lineTo(150, 246);
      p.quadraticCurveTo(270, 226, 396, 250);
      p.lineTo(410, 512);
      p.closePath();
    });
    forme(mur, P.brun, { vers: P.bg, y0: 220, y1: 560, lw: 6 });
    brosse(mur, [134, 240, 280, 280], [P.orange, P.encre, P.mauve, P.encre], 60, 7, { alpha: 0.18, angle: 1.55, ep: 10, long: 0.4 });
    for (const x of [178, 208, 336, 366]) ligne([[x, 244], [x + (x < 270 ? -5 : 5), 512]], P.encre, 3);
    poly([[112, 254], [146, 202], [270, 184], [404, 206], [434, 260], [270, 238]], P.violet, { lw: 6 });
    for (let i = 0; i < 6; i++) {
      const b = Math.sin((i / 5) * Math.PI) * 12;
      ligne([[160 + i * 44, 200 - b], [136 + i * 54, 252 - b]], P.encre, 3);
    }
    for (const x of [176, 366]) {
      rond(x, 336, 25, P.orange, { lw: 5 });
      rond(x, 336, 17, P.encre, { lw: 0 });
    }
    // Porte
    forme(trace((p) => {
      p.moveTo(220, 510);
      p.lineTo(222, 344);
      p.quadraticCurveTo(270, 288, 320, 344);
      p.lineTo(322, 510);
      p.closePath();
    }), P.bois, { vers: P.brun, y0: 310, y1: 510, lw: 6 });
    if (g.S.resolu.porte) {
      forme(trace((p) => {
        p.moveTo(236, 508);
        p.lineTo(236, 352);
        p.quadraticCurveTo(270, 312, 306, 352);
        p.lineTo(308, 508);
        p.closePath();
      }), P.encre, { lw: 0 });
    } else {
      for (const x of [246, 271, 296]) ligne([[x, 326], [x, 508]], P.encre, 3);
      rr(226, 402, 90, 28, 5, P.metal, { lw: 4 });
      for (let i = 0; i < 5; i++) rond(239 + i * 16, 416, 5.5, P.secondary, { lw: 2.5 });
    }
    planches(60, 480, 506, bas, 9, P.bois, 8);
    // Statue : petit monstre de proue
    rr(30, 452, 88, 60, 6, P.metal, { vers: P.metal2, y0: 450, y1: 512 });
    rr(42, 464, 64, 34, 3, P.secondary, { lw: 3.5 });
    for (const y of [474, 481, 488]) ligne([[50, y], [98, y]], P.encre, 2.5);
    for (let i = 0; i < 4; i++) poly([[56 - i, 330 + i * 28], [34 - (i % 2) * 4, 336 + i * 28], [58, 350 + i * 26]], P.danger, { lw: 3 });
    forme(trace((p) => {
      p.moveTo(40, 454);
      p.bezierCurveTo(20, 400, 70, 390, 56, 340);
      p.bezierCurveTo(40, 300, 110, 290, 118, 334);
      p.lineTo(132, 342);
      p.quadraticCurveTo(124, 360, 100, 360);
      p.bezierCurveTo(90, 400, 126, 420, 110, 454);
      p.closePath();
    }), P.mousse, { vers: P.sarcelle, y0: 300, y1: 454, lw: 5 });
    rond(92, 326, 9, P.creme, { lw: 3 });
    rond(94, 327, 3.5, P.encre, { lw: 0 });
    for (const x of [104, 114]) poly([[x, 348], [x + 7, 347], [x + 3, 358]], P.creme, { lw: 2 });
    // Portique de la cloche
    rr(424, 300, 13, 212, 3, P.bois);
    rr(512, 300, 13, 212, 3, P.bois);
    rr(414, 290, 122, 17, 4, P.bois);
    // Tonneau
    forme(trace((p) => {
      p.moveTo(414, 572);
      p.quadraticCurveTo(400, 625, 414, 676);
      p.quadraticCurveTo(455, 692, 496, 676);
      p.quadraticCurveTo(510, 625, 496, 572);
      p.closePath();
    }), P.bois, { vers: P.brun, y0: 570, y1: 680, lw: 5 });
    ovale(455, 572, 41, 13, P.encre, { lw: 5 });
    for (const y of [604, 646]) {
      courbe([[406, y], [455, y + 14], [503, y]], P.encre, 8);
      courbe([[408, y], [455, y + 14], [501, y]], P.metal, 3.5);
    }
    vignette(haut, bas, 0.7);
  },

  cabine(g, haut, bas) {
    ciel(haut, bas, P.prune, P.brun, P.bg, 5);
    for (let i = 0; i < 9; i++) ligne([[i * 68 - 6, haut], [i * 66 + 6, 560]], P.encre, 3.5);
    brosse(trace((p) => p.rect(-10, haut, 560, 560 - haut)), [0, haut, 540, 560 - haut], [P.orange, P.encre, P.mauve], 50, 12, { alpha: 0.14, angle: 1.5, ep: 16 });
    poly([[-10, 60], [550, 24], [550, 52], [-10, 90]], P.bois, { lw: 5 });
    // Grande fenêtre : lune
    const f = trace((p) => p.ellipse(440, 208, 84, 98, 0.05, 0, TOUR));
    forme(f, P.sarcelle, { vers: P.eau2, y0: 110, y1: 300, lw: 0 });
    dans(f, () => {
      halo(464, 176, 110, P.lueur, 0.7);
      rond(464, 176, 34, P.creme, { lw: 0 });
      pic(390, 310, 80, 130, P.bg, 1);
    });
    forme(f, VIDE, { lw: 17 });
    forme(f, VIDE, { lw: 9, encre: P.bois });
    // Portrait des trois amies
    pose(250, 190, 0.05, () => {
      rr(-92, -62, 184, 124, 4, P.secondary, { lw: 5 });
      rr(-80, -50, 160, 100, 2, P.prune, { lw: 4 });
      for (let i = 0; i < 3; i++) pieuvre(-50 + i * 50, 4, 0.4, { fige: true, col: P[['primary', 'secondary', 'glace'][i]], bras: 5 });
    });
    planches(40, 500, 560, bas, 8, P.bois, 3);
    pose(82, 400, -0.04, () => { // horloge
      forme(trace((p) => {
        p.moveTo(-44, 190);
        p.lineTo(-38, -150);
        p.quadraticCurveTo(0, -226, 38, -150);
        p.lineTo(44, 190);
        p.closePath();
      }), P.bois, { vers: P.brun, y0: -200, y1: 190, lw: 6 });
      rr(-24, -70, 48, 210, 6, P.encre, { lw: 4 });
      ligne([[0, -68], [7, 66]], P.secondary, 4);
      rond(8, 78, 16, P.secondary, { lw: 4 });
      horloge(0, -122, 33, g.S.codes.heure, false);
    });
    // Bureau
    poly([[146, 478], [402, 478], [420, 500], [130, 500]], P.bois, { lw: 5 });
    rr(142, 500, 266, 98, 3, P.brun, { lw: 5 });
    rr(286, 512, 106, 88, 2, P.encre, { lw: 0 });
    for (const y of [512, 554]) {
      rr(158, y, 104, 34, 4, P.bois, { lw: 4 });
      rond(210, y + 17, 5.5, P.secondary, { lw: 3 });
    }
    pose(236, 474, -0.06, () => {
      poly([[-44, 6], [0, -2], [44, 6], [44, -14], [0, -22], [-44, -14]], P.creme, { lw: 4 });
      ligne([[0, -22], [0, -2]], P.encre, 3);
      for (const k of [-34, 10]) for (const q of [-8, -3]) ligne([[k, q], [k + 24, q - 1]], P.mauve, 2.5);
    });
    rr(350, 434, 12, 44, 3, P.creme);
    poly([[356, 434], [350, 424], [356, 410], [363, 424]], P.orange, { lw: 3 });
    // Coffre
    rr(424, 486, 108, 112, 8, P.metal, { vers: P.metal2, y0: 486, y1: 598, lw: 6 });
    if (g.S.resolu.coffre) {
      rr(436, 498, 84, 88, 4, P.encre, { lw: 0 });
      poly([[424, 486], [404, 496], [404, 606], [424, 598]], P.metal, { lw: 5 });
    } else {
      rr(436, 498, 84, 88, 4, P.metal, { lw: 3.5 });
      for (let i = 0; i < 3; i++) {
        const dx = Math.cos(i * 1.05) * 28;
        const dy = Math.sin(i * 1.05) * 28;
        ligne([[478 - dx, 542 - dy], [478 + dx, 542 + dy]], P.encre, 6);
      }
      rond(478, 542, 20, P.secondary, { lw: 4 });
      rond(478, 542, 8, P.orange, { lw: 3 });
    }
    for (let i = 0; i < 5; i++) courbe([[-10, 110 + i * 20], [30 + i * 6, 108 + i * 8], [46 + i * 22, 70]], 'rgba(246,238,214,0.28)', 2);
    vignette(haut, bas, 0.8);
  },

  entree(g, haut, bas) {
    ciel(haut, bas, P.eau2, P.prune, P.bg, 31);
    halo(270, 260, 320, P.accent, 0.5);
    pic(120, 560, 260, 420, P.nuit, 1);
    pic(440, 560, 260, 460, P.nuit, -1);
    stalactites(haut - 4, 7, P.prune, 3);
    stalactites(haut - 4, 5, P.bg, 5);
    poly([[-10, haut], [70, haut], [26, 260], [44, 420], [-10, 560]], P.bg, { lw: 5 });
    poly([[550, haut], [478, haut], [520, 200], [498, 400], [550, 560]], P.bg, { lw: 5 });
    const sol = sol5([520, 486, 508, 490, 530], haut, bas);
    forme(sol, P.nuit, { vers: P.bg, y0: 500, y1: bas, lw: 5 });
    brosse(sol, [0, 500, 540, 300], [P.mauve, P.accent, P.encre], 60, 6, { alpha: 0.2, ep: 14 });
    ovale(270, 330, 126, 178, P.encre, { lw: 6 });
    if (g.S.resolu.echo) {
      halo(270, 340, 130, P.lueur, 0.6);
      pose(418, 400, 0.35, () => masque(0.6));
    } else pose(270, 322, 0, () => masque(1));
    pose(82, 620, -0.05, () => { // pierre gravée
      forme(trace((p) => {
        p.moveTo(-58, 66);
        p.lineTo(-50, -40);
        p.quadraticCurveTo(0, -90, 52, -38);
        p.lineTo(60, 66);
        p.closePath();
      }), P.metal, { vers: P.metal2, y0: -70, y1: 66, lw: 5 });
      for (let i = 0; i < 5; i++) ligne([[-32, -28 + i * 18], [30 - (i % 2) * 14, -28 + i * 18]], P.encre, 4);
    });
    algue(520, bas, 180, P.sarcelle, -1, 15);
    algue(6, bas, 90, P.sarcelle, 1, 14);
    vignette(haut, bas, 0.6);
  },

  salle(g, haut, bas) {
    const c = ctx();
    ciel(haut, bas, P.nuit, P.eau2, P.bg, 41);
    halo(270, 300, 360, P.violet, 0.7);
    stalactites(haut - 4, 6, P.bg, 7);
    c.setLineDash([4, 14]);
    for (const r of [226, 130]) rond(270, 300, r, VIDE, { lw: 3, encre: P.mauve });
    c.setLineDash([]);
    const sol = sol5([574, 530, 560, 530, 570], haut, bas);
    forme(sol, P.prune, { vers: P.bg, y0: 540, y1: bas, lw: 5 });
    brosse(sol, [0, 540, 540, 260], [P.mauve, P.accent, P.encre], 50, 16, { alpha: 0.2, ep: 14 });
    // Fresque
    const f = bancal(20, 566, 160, 138, 8, 9);
    forme(f, P.metal2, { lw: 5 });
    brosse(f, [20, 566, 160, 138], [P.bois, P.encre, P.orange], 30, 2, { alpha: 0.25, ep: 9 });
    pieuvre(84, 634, 0.62, { fige: true, col: P.bleu, n: g.S.codes.fresque });
    for (const [x, y] of [[148, 606], [156, 642], [144, 676]]) icone('poisson', x, y, 0.4);
    // Nid d'algues
    if (!g.S.resolu.meduses) {
      algue(206, 380, 100, P.sarcelle, 1, 9);
      algue(334, 380, 110, P.sarcelle, -1, 9);
    }
    ovale(270, 384, 80, 22, P.mousse);
    pic(446, 704, 170, 80, P.metal2, 1, { lw: 5 });
    vignette(haut, bas, 0.65);
  },

  couloir(g, haut, bas) {
    ciel(haut, bas, P.metal2, P.nuit, P.bg, 51);
    poly([[-10, haut], [550, haut], [470, 110], [60, 110]], P.nuit, { lw: 5 });
    poly([[-10, bas], [550, bas], [480, 566], [50, 566]], P.metal2, { lw: 5 });
    for (let i = 0; i < 4; i++) {
      const y = 590 + i * i * 14 + i * 16;
      ligne([[0, y], [540, y]], P.encre, 3.5);
    }
    for (let i = 0; i < 6; i++) ligne([[60 + i * 84, 566], [-90 + i * 144, bas]], P.encre, 3);
    for (const [y, k, w] of [[126, 'orange', 12], [154, 'metal', 16]]) {
      ligne([[-10, y], [550, y - 8]], P.encre, w + 9);
      ligne([[-10, y], [550, y - 8]], P[k], w);
      for (const x of [90, 250, 430]) rr(x, y - w / 2 - 10, 16, w + 14, 3, P.metal2, { lw: 4 });
    }
    txt('MODULE 7', 270, 60, { t: 40, al: 'center', col: P.danger, bord: 8, police: AFFICHE });
    // Vitre ou volet
    rr(22, 196, 272, 336, 26, P.metal, { vers: P.metal2, y0: 196, y1: 532, lw: 6 });
    const v = trace((p) => p.roundRect(40, 214, 236, 300, 16));
    forme(v, P.sarcelle, { vers: P.eau2, y0: 214, y1: 514, lw: 5 });
    if (g.S.badge) {
      dans(v, () => {
        halo(158, 340, 190, P.accent, 0.6);
        algue(64, 520, 150, P.mousse, 1, 12);
        algue(250, 520, 110, P.mousse, -1, 12);
        ovale(158, 520, 140, 24, P.prune);
      });
    } else for (let i = 0; i < 9; i++) rr(40, 214 + i * 33.3, 236, 34, 3, i % 2 ? P.metal : P.muted, { lw: 4 });
    // Lecteur de carte
    rr(304, 338, 44, 84, 8, P.metal, { lw: 5 });
    rr(312, 350, 28, 8, 2, P.encre, { lw: 0 });
    rond(326, 394, 9, g.S.badge ? P.lueur : P.danger, { lw: 3.5 });
    // Porte du fond
    rr(360, 196, 164, 376, 12, P.metal2, { lw: 6 });
    if (g.S.resolu.maths) {
      rr(376, 212, 132, 360, 6, P.encre, { lw: 0 });
      halo(442, 400, 150, P.lueur, 0.5);
    } else {
      const porte = trace((p) => p.roundRect(376, 212, 132, 360, 6));
      forme(porte, P.danger, { vers: P.prune, y0: 212, y1: 572, lw: 5 });
      dans(porte, () => {
        for (let i = -1; i < 7; i++) poly([[378 + i * 30, 496], [393 + i * 30, 496], [375 + i * 30, 530], [360 + i * 30, 530]], P.secondary, { lw: 2.5 });
      });
      ligne([[442, 212], [442, 572]], P.encre, 6);
      rond(442, 300, 30, P.metal, { lw: 5 });
      rond(442, 300, 20, P.encre, { lw: 0 });
    }
    vignette(haut, bas, 0.7);
  },

  controle(g, haut, bas) {
    ciel(haut, bas, P.metal2, P.nuit, P.bg, 61);
    for (let i = 0; i < 6; i++) ligne([[20 + i * 100, haut], [20 + i * 100, 560]], P.encre, 4);
    const v = trace((p) => p.arc(270, 196, 170, 0, TOUR));
    forme(v, P.eau2, { vers: P.bg, y0: 30, y1: 366, lw: 0 });
    dans(v, () => {
      if (g.S.resolu.radio) {
        halo(270, 330, 260, P.secondary, 0.9);
        ville();
      } else {
        pic(140, 380, 200, 180, P.encre, 1);
        pic(400, 380, 220, 230, P.encre, -1);
        halo(270, 380, 90, P.secondary, 0.4);
      }
    });
    forme(v, VIDE, { lw: 30 });
    forme(v, VIDE, { lw: 20, encre: P.metal });
    for (let i = 0; i < 12; i++) rond(270 + Math.cos(i * 0.5236) * 170, 196 + Math.sin(i * 0.5236) * 170, 5, P.encre, { lw: 0 });
    // Cinq crochets vides
    rr(14, 396, 150, 12, 3, P.bois, { lw: 4 });
    for (let i = 0; i < 5; i++) courbe([[28 + i * 30, 406], [28 + i * 30, 428], [38 + i * 30, 420]], P.encre, 6);
    // Console et radio
    poly([[60, 470], [480, 470], [530, 560], [10, 560]], P.metal, { lw: 6 });
    rr(10, 560, 520, 90, 4, P.metal2, { lw: 6 });
    ligne([[360, 392], [390, 336]], P.encre, 6);
    rond(391, 333, 6, P.danger, { lw: 3 });
    rr(176, 392, 200, 112, 12, P.bois, { lw: 5 });
    rr(190, 404, 172, 36, 5, P.encre, { lw: 0 });
    ['rouge', 'bleu', 'jaune', 'vert'].forEach((k, i) => rond(210 + i * 44, 470, 15, P[k], { lw: 4 }));
    for (let i = 0; i < 8; i++) rond(400 + (i % 4) * 24 + (i >> 2) * 6, 506 + (i >> 2) * 26, 7, P[['danger', 'secondary', 'lueur', 'glace'][(i * 3) % 4]], { lw: 3 });
    planches(40, 500, 650, bas, 7, P.metal2, 13);
    vignette(haut, bas, 0.65);
  },
};

function masque(s) {
  const c = ctx();
  c.save();
  c.scale(s, s);
  const p = trace((q) => {
    q.moveTo(-98, -60);
    q.bezierCurveTo(-96, -168, 96, -168, 98, -60);
    q.bezierCurveTo(104, 60, 70, 172, 0, 176);
    q.bezierCurveTo(-70, 172, -104, 60, -98, -60);
  });
  forme(p, P.metal, { vers: P.sarcelle, y0: -150, y1: 170, lw: 6 });
  brosse(p, [-100, -150, 200, 320], [P.creme, P.encre, P.mousse, P.accent], 60, 8, { alpha: 0.16, ep: 12, angle: 1.2, long: 0.2 });
  for (const k of [-1, 1]) {
    ovale(k * 42, -36, 28, 34, P.encre, { lw: 5 });
    poly([[k * 8, -62], [k * 84, -104], [k * 88, -82], [k * 12, -42]], P.metal2, { lw: 5 });
    courbe([[k * 60, 20], [k * 82, 46], [k * 62, 84]], P.encre, 5);
  }
  poly([[0, -30], [17, 28], [-17, 28]], P.metal2, { lw: 5 });
  forme(trace((q) => {
    q.moveTo(-56, 62);
    q.quadraticCurveTo(0, 88, 56, 62);
    q.quadraticCurveTo(46, 138, 0, 138);
    q.quadraticCurveTo(-46, 138, -56, 62);
  }), P.encre, { lw: 4 });
  for (const x of [-36, -12, 12, 36]) {
    const y = 70 + (Math.abs(x) < 20 ? 4 : 0);
    poly([[x - 10, y], [x + 10, y], [x, y + 22]], P.creme, { lw: 3 });
  }
  c.restore();
}

function ville() { // la cité des pieuvres
  for (const [x, w, h, k] of [[130, 50, 130, 'mauve'], [196, 44, 190, 'violet'], [254, 56, 150, 'sarcelle'], [316, 46, 220, 'mauve'], [372, 54, 140, 'violet'], [424, 44, 100, 'sarcelle']]) {
    const y = 366;
    forme(trace((p) => {
      p.moveTo(x - w / 2, y);
      p.lineTo(x - w / 2, y - h + w / 2);
      p.arc(x, y - h + w / 2, w / 2, Math.PI, 0);
      p.lineTo(x + w / 2, y);
      p.closePath();
    }), P[k], { lw: 4 });
    for (let j = 0; j < h / 34 - 1; j++) for (const q of [-1, 1]) rond(x + q * w * 0.2, y - h + w * 0.55 + j * 30, 5.5, P.secondary, { lw: 2 });
  }
}

export function horloge(x, y, r, [h, m], detail = true) {
  rond(x, y, r, P.creme, { lw: detail ? 8 : 4 });
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * TOUR - Math.PI / 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    if (detail) txt(String(i), x + ca * r * 0.78, y + sa * r * 0.78, { t: r * 0.17, al: 'center', col: P.encre });
    else ligne([[x + ca * r * 0.78, y + sa * r * 0.78], [x + ca * r * 0.9, y + sa * r * 0.9]], P.encre, 2);
  }
  const am = (m / 60) * TOUR - Math.PI / 2;
  const ah = ((h + m / 60) / 12) * TOUR - Math.PI / 2;
  ligne([[x, y], [x + Math.cos(ah) * r * 0.42, y + Math.sin(ah) * r * 0.42]], P.danger, r * 0.11);
  ligne([[x, y], [x + Math.cos(am) * r * 0.66, y + Math.sin(am) * r * 0.66]], P.encre, r * 0.06);
  rond(x, y, r * 0.07, P.encre, { lw: 0 });
}
export const fondLieu = (g, haut, bas) => FOND[g.vue](g, haut, bas);

// ---------- Vie ----------
function meduse(x, y, s, allumee, t, e = 1) {
  const c = ctx();
  const col = allumee ? P.secondary : P.mauve;
  if (allumee) halo(x, y, 74 * s, P.secondary, 0.75 + Math.sin(t * 3) * 0.1);
  c.save();
  c.translate(x, y + Math.sin(t * 1.8) * 5);
  c.scale(s * e, s * (2 - e));
  for (const [coul, w] of [[P.encre, 8], [col, 4]]) {
    for (let i = -2; i <= 2; i++) {
      const o = Math.sin(t * 2.4 + i) * 5;
      courbe([[i * 10, 6], [i * 10 + o, 22], [i * 10 - o, 38 - Math.abs(i) * 4]], coul, w);
    }
  }
  forme(trace((p) => {
    p.moveTo(-32, 9);
    p.bezierCurveTo(-34, -40, 34, -40, 32, 9);
    p.quadraticCurveTo(16, 17, 0, 10);
    p.quadraticCurveTo(-16, 17, -32, 9);
  }), col, { lw: 4 });
  for (const k of [-1, 1]) {
    if (allumee) {
      rond(k * 10, -6, 4.5, P.encre, { lw: 0 });
      rond(k * 10 - 1.3, -7.5, 1.5, '#ffffff', { lw: 0 });
    } else courbe([[k * 10 - 5, -6], [k * 10, -2], [k * 10 + 5, -6]], P.encre, 3);
  }
  if (allumee) courbe([[-4, 1], [0, 5], [4, 1]], P.encre, 3);
  c.restore();
}

const CHEMIN_FENETRE = trace((p) => p.ellipse(440, 208, 78, 92, 0.05, 0, TOUR));
const CHEMIN_HUBLOT = trace((p) => p.arc(270, 196, 158, 0, TOUR));
const CHEMIN_FILET = trace((p) => {
  p.moveTo(40, 690);
  p.quadraticCurveTo(44, 530, 122, 524);
  p.quadraticCurveTo(204, 530, 210, 690);
  p.closePath();
});
const HAUTEUR_CRISTAL = [92, 120, 104, 126, 96];

export const VIE = {
  pont(g, t) {
    yeux(176, 336, 0.9, t);
    yeux(366, 336, 0.9, t + 1.4, P.lueur);
    if (g.S.resolu.porte) yeux(270, 400, 1, t + 0.7, P.secondary);
    pose(475, 308, Math.sin(t * 9) * 0.5 * g.cloche.e, () => {
      ligne([[0, 0], [0, 16]], P.encre, 6);
      rond(0, 74, 9, P.metal2);
      forme(trace((p) => {
        p.moveTo(-34, 70);
        p.quadraticCurveTo(-24, 56, -22, 34);
        p.quadraticCurveTo(0, 0, 22, 34);
        p.quadraticCurveTo(24, 56, 34, 70);
        p.closePath();
      }), P.secondary, { vers: P.orange, y0: 10, y1: 72, lw: 5 });
      courbe([[-13, 52], [-12, 34], [-4, 26]], P.creme, 4);
    });
    if (!g.S.pris.manche) pose(440, 548, 0.35, () => rr(-6, -36, 12, 56, 4, P.orange, { lw: 4 }));
    if (!g.S.pieuvres.includes('boulon')) {
      pieuvre(122, 606, 0.95, { col: P.orange, chapeau: 'casque', humeur: 'triste', t, regard: g.regard(122, 606) });
      dans(CHEMIN_FILET, () => {
        for (const [col, w] of [[P.encre, 6], [P.bois, 2.5]]) {
          for (let i = -3; i < 7; i++) {
            ligne([[30 + i * 34, 510], [120 + i * 34, 700]], col, w);
            ligne([[120 + i * 34, 510], [30 + i * 34, 700]], col, w);
          }
        }
      });
      forme(CHEMIN_FILET, VIDE, { lw: 8 });
      for (const x of [40, 122, 210]) rond(x, 690, 9, P.metal);
    }
  },
  cabine(g, t) {
    const c = ctx();
    const q = (t * 26) % 420; // une ombre passe à la fenêtre
    dans(CHEMIN_FENETRE, () => {
      c.globalAlpha = 0.85;
      pieuvre(640 - q, 226, 0.9, { col: P.bg, t, regard: [-1, 0] });
      c.globalAlpha = 1;
    });
    halo(356, 420, 70 + Math.sin(t * 11) * 6, P.orange, 0.7);
    yeux(340, 556, 0.8, t, P.lueur);
  },
  entree(g, t) {
    if (!g.S.resolu.echo) {
      const [rx, ry] = g.regard(270, 286);
      const f = g.echo.lueur;
      for (const k of [-1, 1]) {
        halo(270 + k * 42, 286, 40 + f * 40, P.lueur, 0.35 + f * 0.65);
        rond(270 + k * 42 + rx * 9, 286 + ry * 9, 9, P.lueur, { lw: 0 });
      }
    } else yeux(270, 340, 1.1, t, P.secondary);
    X_CRISTAL.forEach((x, i) => {
      const e = g.echo.eclat[i];
      const h = HAUTEUR_CRISTAL[i];
      const col = P[NOTES[i]];
      halo(x, 530, 56 + e * 70, col, 0.4 + e * 0.6);
      pose(x, 580, (i - 2) * 0.07 + Math.sin(t * 30) * 0.04 * e, () => {
        poly([[18, -h * 0.45], [34, -h * 0.62], [38, -10], [16, 2]], col, { lw: 4 });
        poly([[-24, 0], [-30, -h * 0.6], [-4, -h], [22, -h * 0.66], [22, 0]], col, { lw: 5 });
        poly([[-22, -h * 0.56], [-4, -h * 0.9], [-6, -6], [-18, -6]], `rgba(255,255,255,${0.28 + e * 0.5})`, { lw: 0 });
      });
    });
  },
  salle(g, t) {
    const c = ctx();
    const on = g.S.meduses;
    MED.forEach(([x, y], i) => meduse(x, y, 1.05, g.S.resolu.meduses || !!on?.[i], t + i * 0.9, 1 + g.medE[i] * 0.25));
    if (!g.S.pieuvres.includes('lichen')) {
      pieuvre(270, 318, 1.05, { col: P.mousse, chapeau: 'feuille', dort: true, t: t * 0.5 });
      for (let i = 0; i < 3; i++) {
        const q = (t * 0.3 + i / 3) % 1;
        c.globalAlpha = 1 - q;
        txt('z', 330 + q * 30 + i * 4, 270 - q * 60, { t: 18 + i * 6, col: P.creme });
      }
      c.globalAlpha = 1;
    }
    if (!g.S.pris.cristal) {
      halo(454, 600, 90, P.glace, 0.6 + Math.sin(t * 2) * 0.15);
      icone('cristal', 454, 604, 2.1);
    }
    if (!g.S.carnet.includes('sacha')) {
      halo(268, 656, 70, P.secondary, 0.7 + Math.sin(t * 4) * 0.25);
      pose(268, 664 + Math.sin(t * 1.5) * 3, 0.5, () => {
        rr(-5, -44, 10, 16, 2, P.bois, { lw: 3.5 });
        rr(-11, -30, 22, 52, 9, P.lueur, { lw: 4 });
        rr(-5, -16, 10, 28, 2, P.creme, { lw: 2 });
      });
    }
  },
  couloir(g, t) {
    const c = ctx();
    const f = Math.sin(t * 13) * Math.sin(t * 3.1) > 0.75 ? 0.15 : 0.55; // néon fatigué
    halo(270, 110, 260, P.secondary, f * 0.6);
    if (g.S.badge) {
      if (!g.S.pieuvres.includes('encre')) pieuvre(158 + Math.sin(t * 0.6) * 12, 372 + Math.sin(t) * 6, 1.35, { col: P.violet, chapeau: 'lunettes', t, regard: g.regard(158, 372) });
      for (let i = 0; i < 4; i++) {
        const q = (t * 0.2 + i * 0.27) % 1;
        c.globalAlpha = 1 - q;
        rond(70 + i * 54, 500 - q * 270, 4 + (i % 3) * 2, P.glace, { lw: 2 });
      }
      c.globalAlpha = 1;
    }
    if (g.S.resolu.maths) yeux(442, 360, 1, t, P.lueur);
  },
  controle(g, t) {
    const c = ctx();
    const ok = g.S.resolu.radio;
    dans(CHEMIN_HUBLOT, () => {
      if (ok) { // toute l'équipe fait coucou
        [['danger', 190], ['mousse', 232], ['secondary', 274], ['glace', 314], ['orange', 354]].forEach(([k, x], i) => {
          const y = 268 + Math.sin(t * 2 + i) * 5;
          ligne([[x + 10, y + 8], [x + 19, y - 8 + Math.sin(t * 7 + i) * 7]], P.encre, 7);
          rr(x - 11, y, 22, 30, 8, P[k], { lw: 3.5 });
          rond(x, y - 8, 13, P[k], { lw: 3.5 });
          rond(x, y - 8, 7.5, P.creme, { lw: 2.5 });
          for (const q of [-1, 1]) rond(x + q * 2.8, y - 8, 1.4, P.encre, { lw: 0 });
        });
        pieuvre(150, 178 + Math.sin(t) * 8, 0.6, { col: P.primary, t, n: 5 });
        pieuvre(390, 150 + Math.sin(t + 2) * 8, 0.5, { col: P.glace, t: t + 2, n: 2 });
      } else pieuvre(((t * 22) % 620) - 80, 150, 1.5, { col: P.nuit, t, regard: [1, 0.4] });
    });
    c.beginPath();
    for (let i = 0; i <= 40; i++) c[i ? 'lineTo' : 'moveTo'](194 + i * 4.1, 422 + Math.sin(i * 0.6 + t * 8) * (ok ? 11 : 3));
    c.lineWidth = 3;
    c.strokeStyle = P.lueur;
    c.stroke();
    if (!ok) halo(276, 440, 130, P.lueur, 0.3 + Math.sin(t * 3) * 0.1);
    pose(106, 530, 0.08, () => {
      rr(-34, -22, 68, 44, 3, P.creme, { lw: 4 });
      for (const y of [-10, 0, 10]) ligne([[-22, y], [22, y]], P.mauve, 3);
    });
  },
};

export function vieLieu(g) {
  const t = g.temps;
  VIE[g.vue](g, t);
  for (const s of g.S.trouvailles[g.vue] || []) {
    const [x, y] = CACHETTES[g.vue][s.i];
    const k = (t * 0.6 + s.i * 0.37) % 1;
    halo(x, y, 34, P.secondary, 0.35 + Math.sin(t * 3 + s.i) * 0.15);
    objet(s.id, x, y, 1);
    if (k < 0.3) etoile(x + 13, y - 13, 10 * Math.sin((k / 0.3) * Math.PI), '#ffffff', { lw: 0 }, 4, 0.25);
  }
}

// Grotte : tout est noir, sauf autour de la lampe.
export function nuitGrotte(g, haut, bas) {
  const c = ctx();
  const { x, y } = g.lampe;
  const gr = c.createRadialGradient(x, y, 40, x, y, 330);
  gr.addColorStop(0, 'rgba(6,4,26,0)');
  gr.addColorStop(0.45, 'rgba(6,4,26,0.25)');
  gr.addColorStop(1, 'rgba(6,4,26,0.86)');
  c.fillStyle = gr;
  c.fillRect(-10, haut, 560, bas - haut);
  halo(x, y, 200, P.secondary, 0.16);
}

// ---------- Zones ----------
function ramasser(g, s) {
  const la = g.S.trouvailles[g.vue];
  la.splice(la.indexOf(s), 1);
  g.S.butin[s.id] = (g.S.butin[s.id] || 0) + 1;
  const casse = s.id.endsWith('*');
  const b = BUTIN[s.id.replace('*', '')];
  const [x, y] = CACHETTES[g.vue][s.i];
  g.vole(s.id, x, y);
  g.dire(casse ? `${b.nom} en panne. À réparer, ça vaut bien plus !` : `${b.nom}. Ça se vend ${g.prix(s.id)} perles.`, 3);
  g.son('prend');
  g.sale = true;
  g.sauver();
}
export function prendre(g, o, x, y, texte) {
  g.prendre(o);
  g.vole(o, x, y);
  g.dire(texte);
  g.son('tresor');
  g.sauver();
}
export const refus = (g, texte) => { g.dire(texte); g.son('non'); };
export const note = (g, texte) => { g.dire(texte); g.son('clic'); };
export const lire = (g, doc) => { g.lire(doc); g.ouvrir('doc', { doc }); };

export const ZONES = {
  pont(g, z) {
    z('statue', 22, 296, 112, 220, 'Statue gravée', () => lire(g, 'poeme'));
    z('cloche', 430, 300, 92, 106, 'Cloche', () => g.sonner());
    if (g.S.resolu.porte) z('entrer', 214, 310, 114, 200, 'Entrer', () => g.aller('cabine'));
    else z('serrure', 214, 310, 114, 200, 'Porte à signes', () => g.ouvrir('porte'));
    z('tonneau', 404, 510, 104, 170, 'Tonneau', () => {
      if (!g.S.pris.manche) prendre(g, 'manche', 440, 550, 'Un manche solide. Il manque tout le reste.');
      else if (!g.S.pris.bouchon) prendre(g, 'bouchon', 455, 580, 'Au fond : un vieux bouchon. Utile ?');
      else note(g, 'Le tonneau est vide. Il sent le poisson.');
    });
    if (!g.S.pieuvres.includes('boulon')) z('filet', 40, 526, 170, 166, 'Pieuvre prise au filet', () => g.couperFilet());
    z('fenetre', 146, 306, 60, 60, 'Hublot', () => {
      g.dire(rng.pick(['Deux yeux. Puis plus rien. Glups.', "C'était sûrement un poisson. Sûrement.", "Quelque chose a soufflé sur la vitre, de l'intérieur."]));
      g.son('peur');
    });
  },
  cabine(g, z) {
    z('horloge', 34, 200, 96, 390, 'Horloge arrêtée', () => g.ouvrir('horloge'));
    z('portrait', 154, 124, 190, 132, 'Portrait', () => g.ouvrir('portrait'));
    z('journal', 186, 432, 100, 62, 'Journal de bord', () => lire(g, 'oriol'));
    z('tiroir', 154, 506, 112, 88, 'Tiroirs', () => {
      if (!g.S.pris.ressort) prendre(g, 'ressort', 210, 530, 'Un ressort ! Il a failli me sauter au nez.');
      else if (!g.S.pris.cuillere) prendre(g, 'cuillere', 210, 570, "Une cuillère d'argent. Très chic.");
      else note(g, 'Les tiroirs sont vides.');
    });
    z('coffre', 418, 482, 116, 120, 'Coffre', () => {
      if (g.S.resolu.coffre) note(g, 'Le coffre est vide, maintenant.');
      else g.ouvrir('coffre');
    });
    z('lune', 366, 120, 150, 180, 'Grande fenêtre', () => {
      g.dire("Une ombre à huit bras fait des allers-retours. Elle a l'air de danser.");
      g.son('peur');
    });
  },
  entree(g, z) {
    if (g.S.resolu.echo) z('passage', 160, 170, 200, 270, 'Passage', () => g.aller('salle'));
    else z('masque', 176, 176, 188, 270, 'Masque de pierre', () => g.ecouter());
    X_CRISTAL.forEach((x, i) => z(`cristal${i}`, x - 46, 450, 92, 136, 'Cristal', () => g.cristal(i)));
    z('pierre', 22, 590, 124, 106, 'Pierre gravée', () => lire(g, 'pierre'));
  },
  salle(g, z) {
    if (!g.S.resolu.meduses) {
      MED.forEach(([x, y], i) => z(`meduse${i}`, x - 42, y - 42, 84, 90, 'Méduse', () => g.meduse(i)));
      z('dormeuse', 212, 262, 116, 116, 'Pieuvre endormie', () => note(g, 'Elle ronfle. Il faudrait plus de lumière pour la réveiller.'));
    }
    z('fresque', 20, 566, 158, 138, 'Fresque', () => g.ouvrir('fresque'));
    if (!g.S.pris.cristal) {
      z('glace', 404, 546, 100, 110, 'Cristal de glace', () => {
        if (g.tenu === 'pince') {
          prendre(g, 'cristal', 454, 604, 'Clac ! Un cristal de glace. Le labo va adorer.');
          g.tenu = null;
        } else refus(g, g.a('pince') ? 'Bien accroché. Et si je prenais un outil dans mon sac ?' : 'Bien accroché. Il faudrait un outil pour le couper.');
      });
    }
    if (!g.S.carnet.includes('sacha')) z('bouteille', 230, 614, 78, 86, 'Bouteille', () => lire(g, 'sacha'));
  },
  couloir(g, z) {
    z('vitre', 30, 204, 258, 320, !g.S.badge ? 'Volet fermé' : g.S.resolu.maths ? 'Bassin vide' : 'Professeur Encre', () => {
      if (!g.S.badge) {
        g.dire("Un volet de métal. Derrière, quelqu'un tapote : toc, toc, toc.");
        g.son('peur');
      } else if (g.S.resolu.maths) note(g, 'Le bassin est vide. Le Professeur a trouvé une sortie.');
      else g.ouvrir('maths');
    });
    if (!g.S.badge) {
      z('lecteur', 294, 324, 64, 112, 'Lecteur de carte', () => {
        if (g.tenu === 'badge') {
          g.retirer('badge');
          g.S.badge = true;
          g.dire('Bip ! Le volet se lève... Bonjour, vous !');
          g.son('tresor');
          g.secoue(0.4);
          g.sauver();
        } else refus(g, g.a('badge') ? "Un lecteur de carte. J'ai peut-être ce qu'il faut dans mon sac." : 'Un lecteur de carte. Il me manque un badge.');
      });
    }
    z('sortie7', 366, 206, 152, 366, 'Porte du fond', () => {
      if (g.S.resolu.maths) g.aller('controle');
      else refus(g, 'Fermée. Le bouton est dans le bassin, derrière le volet.');
    });
  },
  controle(g, z) {
    z('radio', 176, 390, 204, 116, 'Radio', () => (g.S.resolu.radio ? g.ouvrir('doc', { doc: 'final' }) : g.ouvrir('radio')));
    z('consigne', 64, 498, 86, 66, 'Consigne', () => lire(g, 'consigne'));
    z('crochets', 10, 386, 158, 52, 'Crochets vides', () => note(g, 'Cinq crochets à scaphandre. Tous vides. Ils sont partis équipés !'));
    z('hublot7', 130, 50, 280, 300, 'Grand hublot', () => note(g, g.S.resolu.radio ? 'Ils font coucou ! Tous les cinq !' : 'Une lueur, tout en bas. Comme une fenêtre allumée.'));
  },
};

export function zonesLieu(g, z) {
  for (const s of g.S.trouvailles[g.vue] || []) {
    const [x, y] = CACHETTES[g.vue][s.i];
    z(`t${s.i}`, x - 33, y - 33, 66, 66, 'Ça brille !', () => ramasser(g, s));
  }
  ZONES[g.vue](g, z);
}
export const lieuDe = (vue) => Object.keys(LIEUX).find((l) => LIEUX[l].vues.includes(vue));
