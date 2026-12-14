// Chapitre 2 : les six écrans d'Octopolis (décor fixe, vie, zones).
import {
  P, ctx, forme, trace, rr, rond, ovale, poly, ligne, courbe, brosse, halo, txt, pieuvre, icone, yeux, etoile, signe,
} from './dessin.js';
import { pic, algue } from './base.js';
import { ciel, pose, dans, vignette, stalactites, sol5, AFFICHE, VIDE, TOUR, refus, note, lire, FOND, VIE, ZONES } from './lieux.js';
import { humain, suspect, pepin, fantome } from './personnages.js';

// Maison coquille d'Octopolis : tour ronde et penchée, fenêtres allumées ou non.
function maison(x, y, w, h, col, { toit = P.danger, lum = 0.5, graine = 1, pente = 0 } = {}) {
  pose(x, y, pente, () => {
    const p = trace((q) => {
      q.moveTo(-w / 2, 0);
      q.quadraticCurveTo(-w * 0.62, -h * 0.5, -w * 0.42, -h);
      q.lineTo(w * 0.42, -h);
      q.quadraticCurveTo(w * 0.62, -h * 0.5, w / 2, 0);
      q.closePath();
    });
    forme(p, col, { vers: P.bg, y0: -h, y1: 40, lw: 5 });
    brosse(p, [-w / 2, -h, w, h], [P.encre, P.mauve, P.accent], 18, graine, { alpha: 0.18, angle: 1.5, ep: 9 });
    forme(trace((q) => {
      q.moveTo(-w * 0.58, -h + 6);
      q.bezierCurveTo(-w * 0.4, -h - w * 0.5, w * 0.1, -h - w * 0.4, w * 0.16, -h - w * 0.85);
      q.bezierCurveTo(w * 0.24, -h - w * 0.4, w * 0.5, -h - w * 0.3, w * 0.58, -h + 6);
      q.quadraticCurveTo(0, -h + 16, -w * 0.58, -h + 6);
    }), toit, { lw: 5 });
    const n = Math.floor(h / 62);
    for (let j = 0; j < n; j++) for (const k of [-1, 1]) {
      const on = ((graine * 7 + j * 5 + (k > 0 ? 3 : 0)) % 10) / 10 < lum;
      const yy = -h + 42 + j * 58;
      if (on) halo(k * w * 0.2, yy, 30, P.secondary, 0.6);
      ovale(k * w * 0.2, yy, w * 0.1, w * 0.13, on ? P.secondary : P.encre, { lw: 3.5 });
    }
  });
}
const pavés = (haut, bas, y, col, graine) => {
  const s = sol5([y, y - 12, y + 4, y - 10, y], haut, bas);
  forme(s, col, { vers: P.bg, y0: y, y1: bas, lw: 5 });
  brosse(s, [0, y, 540, bas - y], [P.mauve, P.accent, P.encre], 50, graine, { alpha: 0.2, ep: 12 });
  dans(s, () => { for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const k = 1 + j * 0.28; ovale(270 + (i - 4 + (j % 2) * 0.5) * 66 * k, y + 22 + j * j * 5 + j * 18, 27 * k, 8 * k, VIDE, { lw: 2.5, encre: 'rgba(9,7,32,0.45)' }); } });
};
function reverbere(x, y, h, allume) {
  courbe([[x, y], [x - 4, y - h * 0.6], [x + 3, y - h]], P.encre, 13);
  courbe([[x, y], [x - 4, y - h * 0.6], [x + 3, y - h]], P.metal, 6);
  if (allume) halo(x + 3, y - h - 18, 90, P.secondary, 0.9);
  rr(x - 12, y - h - 34, 30, 36, 7, allume ? P.secondary : P.metal2, { lw: 4.5 });
  poly([[x - 18, y - h - 32], [x + 3, y - h - 52], [x + 24, y - h - 32]], P.violet, { lw: 4.5 });
}

Object.assign(FOND, {
  place(g, haut, bas) {
    const fete = !!g.S.resolu.lueurs;
    const lum = fete ? 1 : 0.28;
    ciel(haut, bas, P.eau1, P.eau2, P.bg, 71);
    halo(270, 180, 330, fete ? P.secondary : P.lueur, 0.4);
    pic(80, 520, 260, 520, P.nuit, 1);
    pic(480, 520, 240, 470, P.nuit, -1);
    maison(170, 430, 76, 250, P.nuit, { toit: P.prune, lum, graine: 4 });
    maison(372, 430, 70, 300, P.nuit, { toit: P.prune, lum, graine: 8 });
    maison(268, 420, 84, 190, P.prune, { toit: P.violet, lum, graine: 2 });
    maison(56, 500, 126, 290, P.sarcelle, { toit: P.danger, lum, graine: 5, pente: -0.03 });
    maison(468, 520, 150, 250, P.brun, { toit: P.orange, lum: 1, graine: 3, pente: 0.03 });
    pavés(haut, bas, 500, P.muted, 3);
    // Arche du marché
    forme(trace((p) => { p.moveTo(214, 512); p.lineTo(214, 400); p.quadraticCurveTo(268, 334, 322, 400); p.lineTo(322, 512); p.lineTo(300, 512); p.lineTo(300, 412); p.quadraticCurveTo(268, 372, 236, 412); p.lineTo(236, 512); p.closePath(); }), P.bois, { lw: 5 });
    forme(trace((p) => { p.moveTo(236, 510); p.lineTo(236, 412); p.quadraticCurveTo(268, 372, 300, 412); p.lineTo(300, 510); p.closePath(); }), P.encre, { lw: 0 });
    if (g.S.resolu.adresse) halo(268, 470, 70, P.orange, 0.8);
    else for (const x of [246, 260, 275, 290]) ligne([[x, 398], [x, 510]], P.metal, 5);
    rr(222, 352, 92, 26, 5, P.danger, { lw: 4 });
    txt('MARCHÉ', 268, 366, { t: 17, al: 'center', police: AFFICHE });
    // Porte de Maren et sonnette
    forme(trace((p) => { p.moveTo(440, 524); p.lineTo(440, 440); p.quadraticCurveTo(472, 400, 504, 440); p.lineTo(506, 524); p.closePath(); }), P.danger, { vers: P.prune, y0: 410, y1: 530, lw: 5 });
    rond(494, 482, 4.5, P.secondary, { lw: 2.5 });
    rr(402, 452, 28, 42, 6, P.metal, { lw: 4 });
    for (let i = 0; i < 6; i++) rond(410 + (i % 2) * 11, 462 + Math.floor(i / 2) * 11, 3.2, P.encre, { lw: 0 });
    // Annuaire
    for (const x of [108, 172]) rr(x, 470, 9, 100, 2, P.bois, { lw: 4 });
    rr(94, 440, 100, 82, 6, P.bois, { vers: P.brun, y0: 440, y1: 522, lw: 5 });
    for (let i = 0; i < 4; i++) { ligne([[106, 456 + i * 16], [140, 456 + i * 16]], P.creme, 3.5); rond(156, 456 + i * 16, 5.5, P.vert, { lw: 2 }); rond(174, 456 + i * 16, 5.5, P.vert, { lw: 2 }); }
    // Fontaine
    ovale(300, 650, 108, 30, P.metal2, { lw: 5 });
    ovale(300, 640, 108, 28, P.metal, { lw: 5 });
    ovale(300, 640, 92, 20, P.accent, { lw: 3.5 });
    rr(286, 588, 28, 52, 6, P.metal, { lw: 4.5 });
    pieuvre(300, 560, 0.72, { fige: true, col: P.metal, n: 0 });
    // Banc
    rr(20, 640, 104, 13, 4, P.bois, { lw: 4 });
    for (const x of [32, 104]) rr(x, 652, 9, 30, 2, P.metal2, { lw: 3.5 });
    reverbere(208, 590, 130, fete);
    reverbere(384, 560, 120, fete);
    if (fete) for (let i = 0; i < 2; i++) { const y = 150 + i * 60; courbe([[-10, y], [150, y + 70], [280, y + 10], [420, y + 70], [550, y]], P.encre, 4); for (let k = 0; k < 11; k++) poly([[k * 50 + 4, y + 22 + Math.sin(k * 1.2) * 14], [k * 50 + 30, y + 22 + Math.sin(k * 1.2) * 14], [k * 50 + 17, y + 46 + Math.sin(k * 1.2) * 14]], P[['danger', 'secondary', 'accent', 'orange'][k % 4]], { lw: 3 }); }
    vignette(haut, bas, fete ? 0.3 : 0.65);
  },

  marche(g, haut, bas) {
    ciel(haut, bas, P.prune, P.nuit, P.bg, 81);
    maison(90, 420, 110, 290, P.nuit, { toit: P.prune, lum: 0.2, graine: 6 });
    maison(450, 420, 110, 330, P.nuit, { toit: P.prune, lum: 0.2, graine: 9 });
    maison(270, 400, 100, 220, P.prune, { toit: P.violet, lum: 0.3, graine: 1 });
    pavés(haut, bas, 470, P.brun, 13);
    const auvent = (x, w, y, k) => { for (let i = 0; i < 6; i++) { const a = x + (i * w) / 6; forme(trace((p) => { p.moveTo(a + 8, y - 44); p.lineTo(a + w / 6 + 4, y - 44); p.lineTo(a + w / 6, y); p.quadraticCurveTo(a + w / 12, y + 20, a, y); p.closePath(); }), i % 2 ? P.creme : P[k], { lw: 4 }); } };
    // Étal d'huile (à gauche)
    for (const x of [22, 214]) rr(x, 250, 11, 260, 3, P.bois, { lw: 4 });
    rr(14, 440, 224, 76, 5, P.bois, { vers: P.brun, y0: 440, y1: 516, lw: 5 });
    auvent(8, 236, 274, 'orange');
    for (let i = 0; i < 4; i++) { rr(34 + i * 22, 408 - (i % 2) * 6, 17, 34 + (i % 2) * 6, 5, P[['secondary', 'lueur', 'orange', 'secondary'][i]], { lw: 3.5 }); rr(38 + i * 22, 400 - (i % 2) * 6, 9, 9, 2, P.metal, { lw: 3 }); }
    // Étal de Tante Sépia (à droite)
    for (const x of [314, 508]) rr(x, 226, 11, 290, 3, P.bois, { lw: 4 });
    rr(304, 452, 226, 76, 5, P.bois, { vers: P.brun, y0: 452, y1: 528, lw: 5 });
    auvent(298, 240, 250, 'accent');
    for (let i = 0; i < 5; i++) rond(322 + i * 17, 444, 7.5, P.creme, { lw: 3 });
    // Baril troué
    forme(trace((p) => { p.moveTo(42, 558); p.quadraticCurveTo(26, 616, 42, 672); p.quadraticCurveTo(90, 692, 138, 672); p.quadraticCurveTo(154, 616, 138, 558); p.closePath(); }), P.bois, { vers: P.brun, y0: 556, y1: 680, lw: 5 });
    ovale(90, 558, 48, 14, P.brun, { lw: 5 });
    for (const y of [592, 642]) { courbe([[33, y], [90, y + 16], [147, y]], P.encre, 9); courbe([[35, y], [90, y + 16], [145, y]], P.metal, 4); }
    if (g.S.faits.bouchon) rond(112, 628, 9, P.orange, { lw: 4 }); else { rond(112, 628, 8, P.encre, { lw: 0 }); ovale(150, 694, 60, 12, P.secondary, { lw: 4 }); }
    courbe([[-10, 120], [140, 190], [270, 130], [400, 190], [550, 110]], P.encre, 4);
    for (const [x, y] of [[70, 152], [190, 158], [340, 158], [470, 148]]) { rr(x - 10, y, 20, 26, 6, P.metal2, { lw: 4 }); }
    vignette(haut, bas, 0.6);
  },

  facade(g, haut, bas) {
    ciel(haut, bas, P.eau2, P.prune, P.bg, 91);
    halo(120, 70, 220, P.lueur, 0.5);
    rond(120, 70, 46, P.creme, { lw: 0 });
    pic(40, 540, 200, 400, P.bg, 1);
    pic(510, 540, 190, 480, P.bg, -1);
    // Grande façade de travers
    const f = trace((p) => { p.moveTo(54, 560); p.lineTo(70, 214); p.quadraticCurveTo(270, 190, 476, 220); p.lineTo(490, 560); p.closePath(); });
    forme(f, P.prune, { vers: P.bg, y0: 200, y1: 640, lw: 6 });
    brosse(f, [54, 200, 436, 360], [P.mauve, P.encre, P.danger, P.encre], 60, 17, { alpha: 0.18, angle: 1.5, ep: 13 });
    for (const x of [72, 196, 346, 462]) { rr(x - 12, 236, 24, 324, 4, P.violet, { vers: P.prune, y0: 236, y1: 560, lw: 5 }); rr(x - 18, 224, 36, 16, 4, P.mauve, { lw: 4 }); }
    poly([[34, 226], [270, 66], [510, 232], [270, 204]], P.violet, { lw: 6 });
    pose(236, 162, -0.12, () => { ctx().scale(1.9, 1.9); icone('masqueT', 0, 0); });
    pose(306, 164, 0.14, () => { ctx().scale(1.9, 1.9); ctx().scale(1, 1); rond(0, 0, 0.1, P.creme); forme(trace((p) => { p.moveTo(-15, -14); p.quadraticCurveTo(0, -8, 15, -14); p.quadraticCurveTo(17, 12, 0, 18); p.quadraticCurveTo(-17, 12, -15, -14); }), P.mauve, { lw: 3 }); for (const k of [-1, 1]) courbe([[k * 10, -5], [k * 6, -1], [k * 2, -5]], P.encre, 3); courbe([[-7, 11], [0, 3], [7, 11]], P.encre, 3); });
    rr(150, 218, 240, 46, 8, P.danger, { lw: 5 });
    txt('THÉÂTRE', 270, 242, { t: 30, al: 'center', col: P.secondary, bord: 6, police: AFFICHE });
    if (g.S.faits.lanterne) for (let i = 0; i < 12; i++) { const x = 158 + i * 20.4; halo(x, 262, 14, P.secondary, 0.8); rond(x, 264, 4, P.secondary, { lw: 2 }); }
    // Porte double
    forme(trace((p) => { p.moveTo(212, 560); p.lineTo(212, 372); p.quadraticCurveTo(271, 300, 330, 372); p.lineTo(330, 560); p.closePath(); }), P.bois, { vers: P.brun, y0: 320, y1: 560, lw: 6 });
    if (g.S.resolu.affiche && g.S.faits.billet) { forme(trace((p) => { p.moveTo(226, 560); p.lineTo(226, 378); p.quadraticCurveTo(271, 324, 316, 378); p.lineTo(316, 560); p.closePath(); }), P.encre, { lw: 0 }); halo(271, 500, 60, P.danger, 0.8); } else { ligne([[271, 332], [271, 560]], P.encre, 5); for (const k of [-1, 1]) rond(271 + k * 13, 462, 6.5, P.secondary, { lw: 3 }); for (const k of [-1, 1]) rr(271 + k * 32 - 14, 390, 28, 50, 5, P.brun, { lw: 3.5 }); }
    // Cadre de l'affiche
    rr(92, 322, 90, 126, 4, P.secondary, { lw: 5 });
    rr(100, 330, 74, 110, 2, P.creme, { lw: 3 });
    if (g.S.resolu.affiche) { pose(137, 378, 0, () => pieuvre(0, 0, 0.52, { fige: true, col: P.violet, chapeau: 'hautdeforme' })); ligne([[112, 424], [162, 424]], P.danger, 5); } else for (const [x, y, r] of [[106, 338, 0.1], [134, 344, -0.2], [112, 380, -0.12], [142, 386, 0.2], [118, 412, 0.15]]) pose(x + 12, y + 10, r, () => rr(-13, -14, 27, 28, 1, P[['primary', 'mauve', 'orange', 'glace', 'primary'][(x + y) % 5]], { lw: 3 }));
    pavés(haut, bas, 556, P.nuit, 23);
    for (let i = 0; i < 3; i++) rr(190 - i * 14, 556 + i * 15, 162 + i * 28, 17, 3, P.metal2, { lw: 4.5 });
    // Potence de la lanterne
    courbe([[462, 330], [430, 318], [412, 340]], P.encre, 12);
    courbe([[462, 330], [430, 318], [412, 340]], P.metal, 5);
    vignette(haut, bas, 0.65);
  },

  scene(g, haut, bas) {
    ciel(haut, bas, P.brun, P.prune, P.bg, 101);
    halo(270, 260, 330, P.orange, 0.5);
    // Mur du fond : décor de carton, lune et vagues
    rr(70, 110, 400, 390, 4, P.eau2, { vers: P.sarcelle, y0: 110, y1: 500, lw: 5 });
    rond(390, 180, 34, P.secondary, { lw: 5 });
    for (let j = 0; j < 3; j++) forme(trace((p) => { p.moveTo(70, 500); p.lineTo(70, 400 + j * 30); for (let i = 0; i < 8; i++) p.quadraticCurveTo(95 + i * 50, 372 + j * 30, 120 + i * 50, 400 + j * 30); p.lineTo(470, 500); p.closePath(); }), [P.accent, P.sarcelle, P.eau1][j], { lw: 4 });
    // Plateau
    poly([[20, 500], [520, 500], [560, 590], [-20, 590]], P.bois, { lw: 6 });
    for (let i = 0; i < 8; i++) ligne([[70 + i * 57, 500], [40 + i * 66, 590]], P.encre, 3);
    rr(-20, 588, 580, 44, 2, P.brun, { lw: 5 });
    for (let i = 0; i < 7; i++) { const x = 40 + i * 77; halo(x, 586, 44, P.secondary, 0.55); forme(trace((p) => { p.arc(x, 594, 15, Math.PI, 0); p.closePath(); }), P.secondary, { lw: 4 }); }
    // Orgue
    for (let i = 0; i < 7; i++) { const h = 120 + [60, 90, 120, 140, 120, 90, 60][i]; rr(182 + i * 26, 420 - h, 21, h, 9, P.metal, { vers: P.secondary, y0: 160, y1: 420, lw: 4 }); poly([[188 + i * 26, 398], [197 + i * 26, 398], [194 + i * 26, 408], [190 + i * 26, 408]], P.encre, { lw: 0 }); }
    rr(164, 412, 212, 94, 7, P.bois, { vers: P.brun, y0: 412, y1: 506, lw: 5 });
    rr(178, 428, 184, 24, 3, P.creme, { lw: 4 });
    for (let i = 1; i < 12; i++) ligne([[178 + i * 15.3, 428], [178 + i * 15.3, 452]], P.encre, i % 3 ? 2 : 6);
    // Rideaux
    for (const k of [-1, 1]) {
      const X = (x) => (k < 0 ? x : 540 - x);
      const r = trace((p) => { p.moveTo(X(-14), haut); p.lineTo(X(132), haut); p.quadraticCurveTo(X(128), 200, X(72), 340); p.quadraticCurveTo(X(110), 440, X(88), 560); p.lineTo(X(-14), 560); p.closePath(); });
      forme(r, P.danger, { vers: P.prune, y0: haut, y1: 560, lw: 6 });
      dans(r, () => { for (let i = 0; i < 5; i++) courbe([[X(6 + i * 27), haut], [X(i * 25), 200], [X(i * 14), 340], [X(i * 22), 440], [X(i * 20), 560]], 'rgba(9,7,32,0.4)', 6); });
      courbe([[X(0), 350], [X(40), 356], [X(76), 336]], P.encre, 15);
      courbe([[X(0), 350], [X(40), 356], [X(76), 336]], P.secondary, 8);
    }
    forme(trace((p) => { p.moveTo(-14, haut); p.lineTo(554, haut); p.lineTo(554, 60); for (let i = 5; i >= 0; i--) p.quadraticCurveTo(i * 95 + 18, 128, i * 95 - 30, 60); p.closePath(); }), P.danger, { vers: P.prune, y0: haut, y1: 130, lw: 6 });
    // Trappe
    if (g.S.resolu.partition) { ovale(428, 548, 54, 17, P.encre, { lw: 5 }); poly([[376, 540], [392, 486], [486, 494], [482, 544]], P.bois, { lw: 4.5 }); } else ovale(428, 548, 54, 17, P.brun, { lw: 4.5 });
    // Fauteuils
    forme(trace((p) => p.rect(-10, 632, 560, bas - 620)), P.bg, { lw: 0 });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) rr(-30 + i * 104 + j * 52, 662 + j * 60, 86, 90, 24, P.prune, { vers: P.bg, y0: 650, y1: 790, lw: 5 });
    vignette(haut, bas, 0.6);
  },

  puits(g, haut, bas) {
    ciel(haut, bas, P.nuit, P.eau2, P.bg, 111);
    stalactites(haut - 4, 6, P.bg, 4);
    pic(50, 560, 240, 480, P.nuit, 1);
    pic(490, 560, 250, 430, P.nuit, -1);
    const s = sol5([540, 500, 520, 500, 544], haut, bas);
    forme(s, P.muted, { vers: P.bg, y0: 510, y1: bas, lw: 5 });
    brosse(s, [0, 510, 540, 260], [P.mauve, P.accent, P.encre], 60, 26, { alpha: 0.2, ep: 13 });
    // Grande porte ronde
    const tour = trace((p) => p.arc(270, 300, 208, 0, TOUR));
    forme(tour, P.metal, { vers: P.sarcelle, y0: 90, y1: 510, lw: 7 });
    brosse(tour, [62, 92, 416, 416], [P.creme, P.encre, P.mousse, P.accent], 70, 19, { alpha: 0.15, ep: 13, angle: 0.8, long: 0.2 });
    for (let i = 0; i < 16; i++) rond(270 + Math.cos(i * 0.3927) * 193, 300 + Math.sin(i * 0.3927) * 193, 6, P.encre, { lw: 0 });
    rond(270, 300, 176, P.encre, { lw: 0 });
    if (g.S.resolu.anneaux) { halo(270, 320, 180, P.mauve, 0.8); pic(200, 470, 90, 120, P.bg, 1); pic(350, 470, 100, 90, P.bg, -1); }
    algue(26, bas, 190, P.sarcelle, 1, 15);
    algue(516, bas, 240, P.sarcelle, -1, 17);
    vignette(haut, bas, 0.65);
  },

  nid(g, haut, bas) {
    const fin = !!g.S.resolu.lueurs;
    ciel(haut, bas, P.prune, P.nuit, P.bg, 121);
    if (fin) { // Grand-Mère Kraken, derrière
      halo(270, 200, 380, P.secondary, 0.7);
      pieuvre(270, 220, 4.4, { fige: true, col: P.violet, regard: [0, 0.8] });
      ctx().fillStyle = 'rgba(13,11,43,0.28)';
      ctx().fillRect(-10, haut, 560, bas - haut);
    }
    stalactites(haut - 4, 7, P.bg, 6);
    const s = sol5([500, 470, 486, 470, 504], haut, bas);
    forme(s, P.prune, { vers: P.bg, y0: 480, y1: bas, lw: 5 });
    brosse(s, [0, 480, 540, 290], [P.mauve, P.orange, P.encre], 60, 36, { alpha: 0.2, ep: 13 });
    // Lit de coussins et tas de lanternes
    ovale(270, 506, 150, 34, P.bois, { lw: 5 });
    for (const [x, y, k] of [[190, 494, 'danger'], [270, 502, 'secondary'], [350, 494, 'accent']]) ovale(x, y, 52, 19, P[k], { lw: 4.5 });
    for (const [x, y, e] of [[50, 520, 1.5], [104, 536, 1.9], [70, 572, 2], [140, 580, 1.6], [490, 520, 1.6], [436, 536, 1.9], [474, 574, 2], [404, 584, 1.5], [26, 560, 1.4], [516, 560, 1.4]]) { if (fin) halo(x, y, 62, P.lueur, 0.7); icone('lampe', x, y, e); }
    // Dessins d'enfant au mur
    for (const [x, y, r] of [[84, 380, -0.12], [462, 372, 0.1]]) pose(x, y, r, () => { rr(-36, -28, 72, 56, 2, P.creme, { lw: 4 }); pieuvre(-12, -3, 0.24, { fige: true, col: P.mauve }); etoile(20, -10, 9, P.secondary, { lw: 2 }); });
    vignette(haut, bas, fin ? 0.4 : 0.7);
  },
});

// ---------- Vie ----------
const bulles = (x, y, h, t, n = 4) => {
  const c = ctx();
  for (let i = 0; i < n; i++) { const q = (t * 0.3 + i / n) % 1; c.globalAlpha = 1 - q; rond(x + Math.sin(t * 2 + i * 2) * 9, y - q * h, 3 + (i % 3) * 1.6, P.glace, { lw: 1.8 }); }
  c.globalAlpha = 1;
};
// Le fantôme passe de temps en temps, puis file.
function passage(g, t, pts, s = 0.5) {
  if (g.S.resolu.lueurs) return;
  const k = t % 15;
  if (k > 4) return;
  const [x, y] = pts[Math.floor(t / 15) % pts.length];
  fantome(x + (k - 2) * 12, y, s, t, { alpha: Math.sin((k / 4) * Math.PI) * 0.9, regard: k < 2 ? -1 : 1 });
}
Object.assign(VIE, {
  place(g, t) {
    const R = g.S.resolu;
    passage(g, t, [[372, 130], [172, 180], [270, 220]], 0.5);
    bulles(300, 540, 120, t, 6);
    for (const k of [-1, 1]) courbe([[300, 588], [300 + k * 40, 560 + Math.sin(t * 6) * 3], [300 + k * 62, 636]], P.glace, 4);
    if (!g.S.carnet.includes('croquis')) { halo(72, 628, 44, P.secondary, 0.6 + Math.sin(t * 4) * 0.2); pose(72, 628, -0.15, () => { rr(-22, -15, 44, 30, 2, P.creme, { lw: 4 }); rond(-8, 0, 6, P.vert, { lw: 2 }); rond(8, 0, 6, P.vert, { lw: 2 }); }); }
    if (R.lueurs) {
      for (let i = 0; i < 4; i++) suspect(i, [70, 176, 400, 494][i], 708 + Math.sin(t * 4 + i) * 5, 0.62, { t: t + i });
      pepin(300, 716 + Math.abs(Math.sin(t * 5)) * -12, 0.5, { t });
      ['abel', 'lou', 'sacha', 'oriol'].forEach((q, i) => humain(q, [32, 226, 442, 512][i], [596, 520, 610, 600][i], 0.6, { t: t + i, coucou: i % 2 === 0 }));
      humain('maren', 474, 500, 0.72, { t, coucou: true });
    } else {
      if (R.adresse) humain('maren', 474, 496, 0.72, { t, coucou: t % 6 < 2 });
      if (R.partition) { for (let i = 0; i < 4; i++) suspect(i, 78 + i * 128, 708, 0.66, { t: t + i * 1.7, humeur: R.temoins ? 'content' : 'triste', regard: [Math.sin(t + i), 0] }); }
      if (R.temoins) humain('sacha', 60, 570, 0.62, { t, coucou: t % 7 < 2 });
    }
  },
  marche(g, t) {
    passage(g, t, [[270, 200], [450, 160], [90, 190]], 0.45);
    humain('abel', 250, 560, 1.15, { t, regard: -0.6 });
    if (!g.S.faits.bouchon) { const q = (t * 1.5) % 1; courbe([[112, 630], [128, 640], [134, 690]], P.secondary, 6); ovale(134, 650 + q * 36, 4, 6, P.secondary, { lw: 2 }); } else halo(90, 560, 70, P.secondary, 0.7);
    suspect(0, 446, 402, 0.9, { t, regard: g.regard(446, 402) });
    // Balance
    const a = Math.sin(t * 1.2) * 0.1;
    ligne([[360, 450], [360, 392]], P.encre, 7);
    pose(360, 392, a, () => { ligne([[-32, 0], [32, 0]], P.encre, 7); ligne([[-30, 0], [30, 0]], P.secondary, 3); for (const k of [-1, 1]) { ligne([[k * 30, 0], [k * 30, 18]], P.encre, 2.5); ovale(k * 30, 21, 13, 5, P.secondary, { lw: 3 }); } });
    yeux(270, 350, 0.7, t, P.lueur);
  },
  facade(g, t) {
    passage(g, t, [[270, 130], [420, 190], [130, 270]], 0.55);
    const on = g.S.faits.lanterne;
    pose(412, 344, Math.sin(t * 1.6) * 0.07, () => { ligne([[0, 0], [0, 14]], P.encre, 5); if (on) halo(0, 36, 150 + Math.sin(t * 9) * 5, P.secondary, 0.9); rr(-18, 16, 36, 44, 7, on ? P.secondary : P.metal2, { lw: 5 }); poly([[-23, 18], [0, 0], [23, 18]], P.violet, { lw: 4.5 }); if (on) poly([[0, 24], [8, 42], [0, 50], [-8, 42]], P.orange, { lw: 2.5 }); });
    suspect(2, 404, 530, 1, { t, regard: g.regard(404, 530), humeur: g.S.faits.billet ? 'content' : 'triste' });
    if (g.S.resolu.affiche && g.S.faits.billet) yeux(271, 440, 1, t, P.secondary);
  },
  scene(g, t) {
    const R = g.S.resolu;
    if (!R.partition) passage(g, t, [[270, 170], [390, 220]], 0.6);
    const b = g.S.faits.baguette;
    suspect(1, 118, 528, 0.95, { t, regard: g.regard(118, 528), humeur: b ? 'content' : 'triste' });
    if (b) pose(170, 548, Math.sin(t * 4) * 0.4 + 0.6, () => { ctx().scale(0.9, 0.9); icone('cuillere', 0, -12); });
    if (R.partition) {
      if (!R.temoins) humain('lou', 428, 498, 0.82, { t, coucou: true });
      for (let i = 0; i < 4; i++) { const q = (t * 0.22 + i * 0.25) % 1; ctx().globalAlpha = 1 - q; txt('♪', 200 + i * 46 + Math.sin(t + i) * 12, 250 - q * 130, { t: 30, al: 'center', col: P[['secondary', 'lueur', 'primary', 'glace'][i]], bord: 5 }); } ctx().globalAlpha = 1;
    } else { ctx().globalAlpha = 0.5 + Math.sin(t * 3) * 0.3; txt('?', 428, 520, { t: 30, al: 'center', col: P.secondary, bord: 5 }); ctx().globalAlpha = 1; }
  },
  puits(g, t) {
    const R = g.S.resolu;
    if (!R.anneaux) {
      anneaux(g, 270, 300, 1);
      if (!g.S.faits.chaine) { for (const [a, b] of [[[96, 150], [444, 450]], [[444, 150], [96, 450]]]) for (let i = 0; i <= 14; i++) { const k = i / 14; ovale(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, i % 2 ? 15 : 11, i % 2 ? 9 : 13, VIDE, { lw: 10 }, a[0] < b[0] ? 0.7 : -0.7); ovale(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, i % 2 ? 15 : 11, i % 2 ? 9 : 13, VIDE, { lw: 4.5, encre: P.metal }, a[0] < b[0] ? 0.7 : -0.7); } rr(236, 268, 68, 62, 10, P.orange, { lw: 6 }); rond(270, 292, 8, P.encre, { lw: 0 }); rr(266, 294, 8, 20, 2, P.encre, { lw: 0 }); }
    } else { yeux(270, 300, 1.6, t, P.lueur); bulles(270, 420, 220, t, 6); }
    if (!R.lueurs) humain('oriol', 106, 596, 1.1, { t, regard: 0.5 });
    ligne([[150, 640], [164, 560]], P.encre, 5);
  },
  nid(g, t) {
    if (g.S.resolu.lueurs) {
      pepin(270, 440 + Math.abs(Math.sin(t * 3)) * -10, 1.15, { t, regard: g.regard(270, 440) });
      for (let i = 0; i < 8; i++) { const q = (t * 0.12 + i / 8) % 1; halo(60 + i * 62 + Math.sin(t + i) * 20, 480 - q * 420, 16, P.secondary, 1 - q); }
    } else {
      fantome(270, 420, 1.25, t, { regard: g.regard(270, 420)[0] });
      ctx().globalAlpha = 0.7; txt('snif...', 366, 336 + Math.sin(t * 2) * 5, { t: 22, al: 'center', bord: 5 }); ctx().globalAlpha = 1;
    }
  },
});
// Les trois anneaux : le bon signe doit arriver en haut. g.anneauA : angles animés.
export const COUL_ANNEAUX = ['rouge', 'bleu', 'jaune'];
export function anneaux(g, x, y, s) {
  const c = ctx();
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  [152, 101, 50].forEach((r, k) => {
    rond(0, 0, r + 24, P[COUL_ANNEAUX[k]], { lw: 5 });
    rond(0, 0, r - 24, P.encre, { lw: 4 });
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + ((i - g.anneauA[k]) / 6) * TOUR;
      signe(P.encre, i, Math.cos(a) * r, Math.sin(a) * r, 20, { lw: 3 });
    }
  });
  poly([[-15, -198], [15, -198], [0, -174]], P.lueur, { lw: 4.5 });
  rond(0, 0, 18, P.metal2, { lw: 4 });
  c.restore();
}

// ---------- Zones ----------
Object.assign(ZONES, {
  place(g, z) {
    const R = g.S.resolu;
    if (!g.S.carnet.includes('croquis')) z('croquis', 34, 596, 78, 64, 'Un croquis', () => lire(g, 'croquis'));
    z('annuaire', 90, 432, 106, 96, 'Panneau des habitants', () => g.ouvrir('annuaire'));
    if (R.partition && !R.temoins) z('suspects', 24, 660, 492, 86, 'Les quatre suspects', () => { if (g.lire('temoins'), g.S.faits.temoins) g.ouvrir('temoins'); else { g.S.faits.temoins = true; g.ouvrir('temoins'); g.ouvrir('doc', { doc: 'temoins' }); } });
    if (R.adresse) z('entrerM', 210, 350, 116, 162, 'Marché', () => g.aller('marche'));
    else z('grille', 210, 350, 116, 162, 'Grille du marché', () => refus(g, 'La grille est fermée. Maren doit avoir la clé.'));
    z('sonnette', 396, 400, 120, 128, R.adresse ? 'Maren' : 'Sonnette', () => {
      if (!R.adresse) g.ouvrir('adresse');
      else if (R.lueurs) g.ouvrir('doc', { doc: 'final2' });
      else { g.dire(R.temoins ? 'Les traces mènent au vieux puits. Oriol y est déjà !' : R.partition ? 'Tous les suspects sont là. À toi de jouer !' : 'Abel est au marché. Il a besoin de toi, même s\'il dira le contraire.'); g.son('clic'); }
    });
    z('fontaine', 226, 530, 148, 130, 'Fontaine', () => note(g, 'Une statue de Grand-Mère Kraken. On dit qu\'elle veille toujours sur la ville.'));
  },
  marche(g, z) {
    const R = g.S.resolu;
    z('baril', 34, 540, 122, 150, g.S.faits.bouchon ? 'Baril d\'huile' : 'Baril troué', () => {
      if (g.S.faits.bouchon) { if (R.huile) note(g, 'Le baril est plein d\'huile lumineuse. Abel fait semblant de ne pas sourire.'); else g.ouvrir('bidons'); } else if (g.tenu === 'bouchon') { g.retirer('bouchon'); g.S.faits.bouchon = true; g.son('tresor'); g.dire('Plop ! Ça ne fuit plus. Abel : « Mouais. Pas mal. »'); g.sauver(); } else refus(g, g.a('bouchon') ? 'Ça fuit ! Quelque chose dans mon sac irait pile dans ce trou.' : 'Ça fuit ! Il faudrait boucher ce trou rond.');
    });
    z('abel', 204, 490, 92, 162, 'Abel', () => {
      if (R.huile) note(g, 'Abel : « Je remonte à la station. Quelqu\'un doit surveiller ce générateur. »');
      else if (g.S.faits.bouchon) g.ouvrir('bidons');
      else note(g, 'Abel : « Mon baril fuit, et le fantôme a volé mes outils. Bonne journée à toi aussi. »');
    });
    z('sepia', 320, 330, 200, 130, 'Tante Sépia', () => (R.balance ? note(g, 'Tante Sépia : « Bon spectacle, mon trésor ! Et méfie-toi du fantôme. »') : g.ouvrir('balance')));
  },
  facade(g, z) {
    const F = g.S.faits;
    z('lanterne', 372, 310, 80, 104, 'Lanterne', () => {
      if (F.lanterne) note(g, 'Elle éclaire toute la rue. Même Barnabé sourit.');
      else if (g.tenu === 'huile') { g.retirer('huile'); F.lanterne = true; g.son('gagne'); g.secoue(0.3); g.dire('Fouuuf ! La rue s\'illumine. Quelque chose de blanc a filé sur le toit !'); g.sauver(); } else refus(g, 'Éteinte, et vide. Il faudrait de l\'huile lumineuse.');
    });
    z('affiche', 86, 316, 102, 138, 'Affiche déchirée', () => {
      if (!F.lanterne) refus(g, 'Il fait trop noir pour voir cette affiche.');
      else if (g.S.resolu.affiche) note(g, '« Le Maestro Ventouse, ce soir seulement ». C\'était il y a trois ans.');
      else g.ouvrir('affiche');
    });
    z('portier', 346, 444, 116, 150, 'Barnabé, le portier', () => {
      if (F.billet) note(g, 'Barnabé : « Bonne soirée. Si vous voyez le fantôme, criez. Moi, je serai loin. »');
      else if (g.tenu === 'billet') { g.retirer('billet'); F.billet = true; g.son('tresor'); g.dire('Barnabé : « Un vrai billet ! Entrez. Enfin... si vous trouvez la clé. Elle était derrière l\'affiche. »', 7); g.sauver(); } else refus(g, 'Barnabé : « Pas de billet, pas de théâtre. Fantôme ou pas fantôme. »');
    });
    z('porteT', 206, 320, 130, 240, 'Porte du théâtre', () => {
      if (g.S.resolu.affiche && F.billet) g.aller('scene');
      else refus(g, g.S.resolu.affiche ? 'J\'ai la clé, mais Barnabé bloque le passage.' : 'Fermée à clé. Où peut bien être cette clé ?');
    });
  },
  scene(g, z) {
    const F = g.S.faits;
    const R = g.S.resolu;
    z('maestro', 60, 440, 116, 130, 'Maestro Ventouse', () => {
      if (R.partition) note(g, 'Maestro : « Bravissimo ! Avec une cuillère ! Quelle époque. »');
      else if (F.baguette) note(g, 'Maestro : « L\'orgue, je vous prie ! Et finissez ma dernière ligne. »');
      else if (g.tenu === 'cuillere') { g.retirer('cuillere'); F.baguette = true; g.son('gagne'); g.dire('Maestro : « Une baguette d\'argent ! Magnifico ! Jouez la mélodie à l\'orgue, il manque la fin. »', 7); g.sauver(); } else refus(g, 'Maestro : « Le fantôme a pris ma baguette ! Sans baguette fine et brillante, pas de musique ! »');
    });
    z('orgue', 164, 250, 212, 256, 'Grand orgue', () => {
      if (!F.baguette) refus(g, 'Le Maestro : « On ne touche pas à l\'orgue sans chef ! »');
      else if (R.partition) note(g, 'L\'orgue joue tout seul, maintenant. C\'est normal, il paraît.');
      else g.ouvrir('partition');
    });
    z('trappe', 372, 490, 112, 76, R.partition ? 'Trappe ouverte' : 'Bruits sous la scène', () => { if (R.partition) lire(g, 'dessin'); else { g.dire('Quelqu\'un chante là-dessous. Plutôt bien, d\'ailleurs.'); g.son('peur'); } });
  },
  puits(g, z) {
    const R = g.S.resolu;
    z('oriolP', 52, 530, 110, 160, 'Capitaine Oriol', () => lire(g, 'oriol2'));
    if (R.anneaux) z('descendre', 130, 160, 280, 280, 'Descendre dans le puits', () => g.aller('nid'));
    else if (!g.S.faits.chaine) {
      z('chaine', 90, 120, 360, 360, 'Grosse chaîne', () => {
        if (g.tenu === 'pince') { g.tenu = null; g.S.faits.chaine = true; g.son('travaux'); g.secoue(0.7); g.dire('Clac ! La chaîne tombe. En bas, quelqu\'un a sursauté.'); g.sauver(); } else refus(g, 'Une grosse chaîne rouillée. Il faudrait la couper.');
      });
    } else z('anneaux', 90, 120, 360, 360, 'Les trois anneaux', () => g.ouvrir('anneaux'));
  },
  nid(g, z) {
    if (g.S.resolu.lueurs) {
      z('pepin', 200, 360, 140, 150, 'Pépin', () => { g.son('pieuvre'); g.dire('Pépin : « Pardon pour les lanternes... Tu veux voir mes dessins ? »'); g.coeur(270, 380); });
      z('grandmere', 130, 60, 280, 260, 'Grand-Mère Kraken', () => { g.son('peur'); g.dire('Grand-Mère Kraken : « MERCI, PETITE LUMIÈRE. » Toute la grotte tremble, gentiment.'); g.secoue(0.6); });
    } else {
      z('fantome', 190, 320, 160, 180, 'Le fantôme !', () => { if (!g.S.faits.fantome) { g.S.faits.fantome = true; g.son('peur'); g.dire('Il tremble plus que toi. Il a peur du noir ! Rallume toutes ses lanternes.', 6); } else g.ouvrir('lueurs'); });
      z('tas', 20, 496, 136, 110, 'Lanternes volées', () => g.ouvrir('lueurs'));
      z('tas2', 384, 496, 140, 110, 'Lanternes volées', () => g.ouvrir('lueurs'));
    }
    z('dessins', 420, 336, 90, 74, 'Dessins au mur', () => note(g, 'Une petite pieuvre toute seule, et beaucoup de noir autour.'));
  },
});
