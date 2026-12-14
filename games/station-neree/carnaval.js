// Chapitre 3 : les six écrans du carnaval (décor fixe, vie, zones), l'automate Rouage, les bébés pieuvres.
import {
  P, ctx, forme, trace, rr, rond, ovale, poly, ligne, courbe, brosse, halo, txt, pieuvre, icone, yeux, etoile, signe, ICONES,
} from './dessin.js';
import { pic } from './base.js';
import { ciel, pose, vignette, stalactites, sol5, horloge, AFFICHE, VIDE, TOUR, refus, note, lire, FOND, VIE, ZONES } from './lieux.js';
import { humain, suspect, pepin } from './personnages.js';

const O = { lw: 3 };
Object.assign(ICONES, {
  hippo() {
    const queue = [[4, 4], [5, 14], [-2, 18], [-10, 20], [-9, 13], [-5, 9], [-3, 14]];
    courbe(queue, P.encre, 8.5);
    poly([[9, -3], [19, -8], [18, 5], [9, 6]], P.secondary, { lw: 2.5 });
    const corps = [[3, -12], [13, -3], [4, 6]];
    courbe(corps, P.encre, 17); courbe(corps, P.primary, 12); courbe(queue, P.primary, 4);
    for (const y of [-4, 0, 4]) ligne([[3, y], [8, y - 1]], P.joue, 2);
    ligne([[-4, -11], [-15, -8]], P.encre, 8); ligne([[-4, -11], [-15, -8]], P.primary, 3.5);
    for (const k of [0, 1, 2]) poly([[-2 + k * 4, -18 + k], [1 + k * 5, -25 + k * 3], [4 + k * 3, -17 + k * 2]], P.secondary, { lw: 2 });
    rond(0, -12, 8, P.primary, O); rond(-2, -13, 2.2, P.encre, { lw: 0 });
  },
  tortue() { for (const k of [-1, 1]) ovale(k * 10, 11, 6, 4, P.vert, { lw: 2.5 }, k * 0.5); rond(-17, 2, 6, P.vert, O); rond(-19, 1, 1.5, P.encre, { lw: 0 }); forme(trace((p) => { p.moveTo(-14, 8); p.quadraticCurveTo(-12, -14, 2, -14); p.quadraticCurveTo(17, -13, 18, 8); p.closePath(); }), P.mousse, O); for (const x of [-5, 4, 12]) ligne([[x, -8], [x - 1, 5]], P.encre, 2); },
  ballon() { courbe([[0, 8], [4, 13], [-2, 19]], P.creme, 2.5); for (const k of [-9, 9]) courbe([[k, 4], [k * 1.4, 10], [k, 16]], P.mauve, 3); forme(trace((p) => { p.arc(0, -3, 15, Math.PI, 0); p.quadraticCurveTo(10, 10, 5, 4); p.quadraticCurveTo(0, 11, -5, 4); p.quadraticCurveTo(-10, 10, -15, -3); }), P.mauve, O); ovale(-6, -10, 4, 2.5, '#ffffff', { lw: 0 }, -0.6); },
  pomme() { ligne([[2, 6], [5, 20]], P.encre, 6); ligne([[2, 6], [5, 20]], P.bois, 2.5); rond(0, -3, 14, P.danger, O); courbe([[-9, -5], [-7, -12], [-1, -13]], '#ffffff', 3); for (const [x, y] of [[4, -9], [7, 0], [-3, 4]]) rond(x, y, 1.6, P.creme, { lw: 0 }); },
  peluche() { pieuvre(0, -3, 0.24, { fige: true, col: P.joue, chapeau: 'noeud' }); ligne([[9, -13], [13, -7]], P.creme, 2); },
  robot() { ligne([[15, 3], [20, 3]], P.encre, 4); rond(20, 3, 3.5, P.secondary, { lw: 2 }); rr(-11, 0, 23, 15, 4, P.orange, O); rr(-9, -17, 19, 15, 4, P.metal, O); for (const k of [-4, 5]) rond(k, -10, 3, P.lueur, { lw: 2 }); ligne([[0, -17], [0, -21]], P.encre, 3); for (const k of [-6, 7]) ligne([[k, 15], [k, 19]], P.encre, 5); },
  cheval() { courbe([[-18, 12], [0, 23], [18, 12]], P.encre, 7); courbe([[-18, 12], [0, 23], [18, 12]], P.danger, 3); for (const x of [-9, 9]) { ligne([[x, 4], [x * 1.1, 16]], P.encre, 7); ligne([[x, 4], [x * 1.1, 16]], P.bois, 3); } ovale(1, 2, 14, 7, P.bois, O); poly([[-13, 2], [-17, -12], [-8, -17], [-3, -3]], P.bois, O); courbe([[-7, -16], [0, -12], [1, -3]], P.secondary, 5); rond(-12, -9, 1.6, P.encre, { lw: 0 }); },
  gramophone() { rr(-16, 6, 26, 12, 2, P.bois, O); ovale(-3, 5, 12, 3.5, P.metal2, { lw: 2.5 }); courbe([[8, 5], [13, -2], [7, -7]], P.encre, 6); poly([[8, -4], [-6, -8], [-2, -21], [18, -17], [17, -5]], P.secondary, O); ovale(6, -18, 12, 4, P.orange, { lw: 2.5 }, 0.18); },
  ticket() { ctx().rotate(-0.2); rr(-19, -10, 38, 20, 3, P.danger, O); for (const y of [-6, 0, 6]) rond(-19, y, 2.4, P.encre, { lw: 0 }); icone('hippo', 2, 0, 0.42); ligne([[11, -8], [11, 8]], P.creme, 2); },
  manivelle() { const p = [[-14, 12], [2, 12], [2, -10], [17, -10]]; ligne(p, P.encre, 11); ligne(p, P.metal, 5.5); rr(9, -15, 12, 10, 4, P.danger, O); rr(-19, 7, 9, 10, 1, P.secondary, O); },
  flaconR() { flacon('rouge'); }, flaconB() { flacon('bleu'); }, flaconJ() { flacon('jaune'); },
  loupiote() { rond(0, 0, 9, P.secondary, O); },
});
function flacon(k) {
  rr(-5, -19, 10, 9, 2, P.bois, O);
  forme(trace((p) => { p.moveTo(-4, -11); p.lineTo(-4, -5); p.quadraticCurveTo(-16, 2, -13, 12); p.quadraticCurveTo(0, 22, 13, 12); p.quadraticCurveTo(16, 2, 4, -5); p.lineTo(4, -11); p.closePath(); }), P.glace, O);
  forme(trace((p) => { p.moveTo(-12, 5); p.quadraticCurveTo(0, 0, 12, 5); p.quadraticCurveTo(14, 12, 10, 14); p.quadraticCurveTo(0, 19, -10, 14); p.quadraticCurveTo(-14, 12, -12, 5); }), P[k], { lw: 0 });
  courbe([[-8, 2], [-9, 8], [-7, 12]], '#ffffff', 2.5);
}

// ---------- Rouage : automate en cuivre. ombre : silhouette du voleur ----------
export function rouage(x, y, s, t, { ombre = false, coucou = false, humeur = 'content', alpha = 1 } = {}) {
  const c = ctx();
  const K = (k) => (ombre ? P.encre : P[k]);
  const e = ombre ? { lw: 0 } : { lw: 4.5 };
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y + Math.sin(t * 2.4) * 2);
  c.scale(s, s);
  // Roue unique, corps, bras
  rond(0, 84, 17, K('metal2'), e); if (!ombre) for (let i = 0; i < 4; i++) { const a = t * 1.5 + i * 0.785; ligne([[Math.cos(a) * 12, 84 + Math.sin(a) * 12], [-Math.cos(a) * 12, 84 - Math.sin(a) * 12]], P.metal, 2.5); }
  rr(-6, 60, 12, 22, 2, K('metal'), e);
  const main = coucou ? -18 + Math.sin(t * 7) * 8 : 48;
  for (const [w, k] of [[12, 'encre'], [6, 'metal']]) { courbe([[-30, 20], [-52, 26], [-48, 48]], K(k), w); courbe([[30, 20], [54, 18], [50, main]], K(k), w); }
  rond(-48, 50, 8, K('creme'), e); rond(50, main, 8, K('creme'), e);
  forme(trace((p) => { p.moveTo(-32, 8); p.quadraticCurveTo(-40, 42, -20, 64); p.lineTo(20, 64); p.quadraticCurveTo(40, 42, 32, 8); p.closePath(); }), K('danger'), e);
  if (!ombre) { // cœur à engrenages
    rond(0, 35, 16, P.encre, { lw: 3.5, encre: P.secondary });
    for (let i = 0; i < 6; i++) { const a = t + i * 1.047; ligne([[Math.cos(a) * 5, 35 + Math.sin(a) * 5], [Math.cos(a) * 11, 35 + Math.sin(a) * 11]], humeur === 'triste' ? P.metal : P.primary, 5); }
    rond(0, 35, 6, humeur === 'triste' ? P.metal : P.primary, { lw: 0 });
    for (const k of [-1, 1]) poly([[0, 8], [k * 19, 0], [k * 19, 17]], P.secondary, { lw: 3 });
  }
  // Tête : casserole de cuivre, un œil rond, moustache, haut-de-forme
  rr(-31, -46, 62, 50, 17, K('orange'), e);
  rr(-40, -56, 80, 10, 4, K('metal2'), e);
  rr(-25, -100, 50, 46, 3, K('metal2'), e);
  if (!ombre) rr(-25, -67, 50, 11, 0, P.violet, { lw: 3 });
  const clin = t % 3.9 < 0.13;
  halo(6, -22, 34, P.lueur, ombre ? 1 : 0.5);
  rond(6, -22, 15, K('metal'), e);
  if (clin) ligne([[-3, -22], [15, -22]], P.lueur, 4); else { rond(6, -22, 10, P.lueur, { lw: 0 }); if (!ombre) rond(6 + Math.sin(t) * 2, -21, 4.5, P.encre, { lw: 0 }); }
  if (!ombre) {
    rond(-16, -24, 5, P.encre, { lw: 0 });
    for (const k of [-1, 1]) courbe([[0, -4], [k * 14, humeur === 'triste' ? 2 : -2], [k * 23, humeur === 'triste' ? 8 : -13]], P.encre, 6);
    for (const [a, b] of [[-25, -38], [25, -38], [-25, -4], [25, -4]]) rond(a, b, 2, P.encre, { lw: 0 });
  }
  c.restore();
}
export const COUL_BEBES = ['primary', 'lueur', 'secondary', 'glace', 'orange', 'mauve'];
export function bebe(i, x, y, t, gris) {
  const saut = Math.abs(Math.sin(t * 2.4 + i * 1.7)) * 9;
  pieuvre(x, y - saut, 0.27, { col: gris ? P.metal : P[COUL_BEBES[i]], t: t + i, chapeau: i % 3 === 0 ? 'noeud' : null, bras: 4, dort: (t + i * 3) % 17 > 13 });
}

// ---------- Décors fixes ----------
// Le carnaval a perdu ses couleurs : on les enlève du décor fini, et elles reviennent avec les flacons.
function delave(haut, bas, rendu) {
  if (rendu) return;
  const c = ctx();
  c.save();
  c.globalCompositeOperation = 'saturation';
  c.globalAlpha = 0.72;
  c.fillStyle = '#777777';
  c.fillRect(-10, haut, 560, bas - haut);
  c.restore();
}
function tente(x, y, w, h, a, b) {
  for (let i = 0; i < 6; i++) { // murs rayés
    const q = (k) => x - w / 2 + (w * k) / 6;
    poly([[q(i), y - h * 0.5], [q(i + 1), y - h * 0.5], [q(i + 1) + (i - 2) * 3, y], [q(i) + (i - 3) * 3, y]], i % 2 ? P[b] : P[a], { lw: 3 });
  }
  for (let i = 0; i < 6; i++) poly([[x, y - h], [x - w * 0.6 + (w * 1.2 * i) / 6, y - h * 0.46], [x - w * 0.6 + (w * 1.2 * (i + 1)) / 6, y - h * 0.46]], i % 2 ? P[a] : P[b], { lw: 3 });
  for (let i = 0; i < 8; i++) forme(trace((p) => { p.arc(x - w * 0.6 + (w * 1.2 * (i + 0.5)) / 8, y - h * 0.46, w * 0.075, 0, Math.PI); p.closePath(); }), i % 2 ? P[a] : P[b], { lw: 3 });
  ligne([[x, y - h], [x, y - h - 34]], P.encre, 5);
  poly([[x, y - h - 34], [x + 30, y - h - 25], [x, y - h - 16]], P.secondary, { lw: 3.5 });
}
function guirlande(pts, on = true) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 46];
    courbe([a, m, b], P.encre, 4);
    for (let k = 1; k < 6; k++) { const q = k / 6; const x = a[0] * (1 - q) ** 2 + 2 * m[0] * q * (1 - q) + b[0] * q * q; const y = a[1] * (1 - q) ** 2 + 2 * m[1] * q * (1 - q) + b[1] * q * q; const col = P[['secondary', 'danger', 'glace', 'lueur'][(k + i) % 4]]; if (on) halo(x, y + 6, 22, col, 0.7); rond(x, y + 6, 6.5, on ? col : P.metal2, { lw: 3 }); }
  }
}
function solC(y, haut, bas, col, graine) {
  const s = sol5([y, y - 12, y + 6, y - 10, y + 2], haut, bas);
  forme(s, col, { vers: P.bg, y0: y, y1: bas, lw: 5 });
  brosse(s, [0, y, 540, bas - y], [P.mauve, P.accent, P.encre], 56, graine, { alpha: 0.2, ep: 13 });
}
const colonneR = (x, y0, y1, a, b) => { const n = Math.round((y1 - y0) / 26); for (let i = 0; i < n; i++) rr(x - 9, y0 + (i * (y1 - y0)) / n, 18, (y1 - y0) / n + 1, 0, i % 2 ? P[a] : P[b], { lw: 2.5 }); rr(x - 9, y0, 18, y1 - y0, 2, VIDE, { lw: 4.5 }); };

Object.assign(FOND, {
  guichet(g, haut, bas) {
    const on = !!g.S.resolu.coeur;
    ciel(haut, bas, P.eau2, P.prune, P.bg, 131);
    halo(400, 110, 260, P.primary, 0.45);
    pic(40, 540, 190, 420, P.bg, 1);
    pic(516, 540, 190, 500, P.bg, -1);
    // Grande roue au loin
    for (let i = 0; i < 10; i++) ligne([[410, 170], [410 + Math.cos(i * 0.628) * 96, 170 + Math.sin(i * 0.628) * 96]], P.nuit, 5);
    rond(410, 170, 96, VIDE, { lw: 8, encre: P.nuit });
    tente(120, 470, 190, 270, 'danger', 'creme');
    tente(444, 480, 170, 220, 'violet', 'secondary');
    // Arche d'entrée
    colonneR(170, 250, 560, 'danger', 'creme');
    colonneR(392, 250, 560, 'danger', 'creme');
    forme(trace((p) => { p.moveTo(128, 280); p.quadraticCurveTo(281, 130, 434, 280); p.lineTo(424, 326); p.quadraticCurveTo(281, 196, 138, 326); p.closePath(); }), P.violet, { vers: P.prune, y0: 180, y1: 320, lw: 6 });
    ['C', 'A', 'R', 'N', 'A', 'V', 'A', 'L'].forEach((l, i) => { const k = (i - 3.5) / 3.5; pose(281 + k * 116, 222 + k * k * 46, k * 0.5, () => txt(l, 0, 0, { t: 35, al: 'center', col: P.secondary, bord: 7, police: AFFICHE })); });
    solC(548, haut, bas, P.muted, 41);
    // Guichet
    poly([[22, 420], [138, 420], [130, 396], [30, 396]], P.danger, { lw: 5 });
    rr(30, 420, 100, 150, 4, P.sarcelle, { vers: P.bg, y0: 420, y1: 620, lw: 5 });
    rr(44, 436, 72, 62, 7, P.encre, { lw: 4 });
    rr(36, 506, 88, 12, 3, P.bois, { lw: 4 });
    txt('TICKETS', 80, 408, { t: 15, al: 'center', police: AFFICHE });
    for (let i = 0; i < 4; i++) rond(54 + i * 17, 538, 6, P[['rouge', 'bleu', 'jaune', 'vert'][i]], { lw: 2.5 });
    // Règlement
    rr(444, 452, 10, 120, 2, P.bois, { lw: 4 });
    pose(450, 462, 0.07, () => { rr(-42, -44, 84, 76, 3, P.creme, { lw: 4.5 }); for (let i = 0; i < 4; i++) ligne([[-28, -24 + i * 14], [26 - (i % 2) * 12, -24 + i * 14]], P.mauve, 3.5); });
    guirlande([[-20, 130], [150, 110], [330, 60], [560, 120]], on);
    vignette(haut, bas, 0.6);
    delave(haut, bas, g.S.resolu.wagons);
  },

  manege(g, haut, bas) {
    const on = g.S.faits.manege;
    ciel(haut, bas, P.prune, P.nuit, P.bg, 141);
    tente(40, 440, 150, 220, 'accent', 'creme');
    tente(506, 440, 150, 250, 'orange', 'prune');
    solC(560, haut, bas, P.muted, 43);
    ovale(270, 590, 236, 46, P.bois, { lw: 6 });
    ovale(270, 574, 236, 46, P.violet, { lw: 6 });
    rr(238, 190, 64, 380, 4, P.secondary, { vers: P.orange, y0: 190, y1: 560, lw: 5 });
    for (let i = 0; i < 4; i++) rond(270, 244 + i * 84, 19, P.glace, { lw: 4 });
    if (on) halo(270, 330, 300, P.secondary, 0.6);
    for (let i = 0; i < 8; i++) poly([[270, 34], [26 + i * 61, 176], [26 + (i + 1) * 61, 176]], i % 2 ? P.creme : P.danger, { lw: 4 });
    for (let i = 0; i < 10; i++) { forme(trace((p) => { p.arc(50.4 + i * 48.8, 176, 24.4, 0, Math.PI); p.closePath(); }), i % 2 ? P.secondary : P.violet, { lw: 4 }); rond(50.4 + i * 48.8, 186, 5.5, on ? P.lueur : P.metal2, { lw: 2.5 }); }
    rond(270, 30, 13, P.secondary, { lw: 5 });
    // Boîtier de la manivelle et tableau des paires
    rr(400, 566, 74, 66, 7, P.metal, { lw: 5 });
    rr(427, 588, 20, 20, 1, P.encre, { lw: 0 });
    if (on) pose(437, 598, 0.2, () => { ctx().scale(1.3, 1.3); icone('manivelle', 8, -6); });
    rr(62, 560, 96, 74, 7, P.prune, { lw: 5 });
    for (let i = 0; i < 6; i++) rr(72 + (i % 3) * 27, 569 + Math.floor(i / 3) * 29, 22, 24, 3, i % 2 ? P.secondary : P.danger, { lw: 3 });
    vignette(haut, bas, 0.6);
    delave(haut, bas, g.S.resolu.wagons);
  },

  miroirs(g, haut, bas) {
    const R = g.S.resolu;
    ciel(haut, bas, P.nuit, P.prune, P.bg, 151);
    if (R.lasers) halo(270, 330, 360, P.glace, 0.5);
    for (let i = 0; i < 7; i++) for (const k of [0, 1]) poly([[i * 90 - 40, 40 + k * 700], [i * 90 + 5, (k ? 560 : 40) + 60 * (k ? 0 : 1)], [i * 90 + 50, 40 + k * 700]], k ? P.violet : P.prune, { lw: 0 });
    solC(566, haut, bas, P.violet, 53);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) if ((i + j) % 2) poly([[270 + (i - 4) * 74 * (1 + j * 0.3), 576 + j * 40], [270 + (i - 3) * 74 * (1 + j * 0.3), 576 + j * 40], [270 + (i - 3) * 74 * (1.3 + j * 0.3), 616 + j * 40], [270 + (i - 4) * 74 * (1.3 + j * 0.3), 616 + j * 40]], 'rgba(9,7,32,0.28)', { lw: 0 });
    // Trois miroirs : étroit, grand, rond
    const cadre = (p) => { forme(p, P.glace, { vers: P.eau1, y0: 140, y1: 560, lw: 22 }); forme(p, VIDE, { lw: 12, encre: P.secondary }); forme(p, VIDE, { lw: 3 }); };
    cadre(trace((p) => p.roundRect(44, 190, 84, 356, 42)));
    cadre(trace((p) => { p.moveTo(166, 552); p.lineTo(166, 250); p.quadraticCurveTo(270, 100, 374, 250); p.lineTo(374, 552); p.closePath(); }));
    cadre(trace((p) => p.arc(462, 270, 62, 0, TOUR)));
    for (const [x, y, l] of [[64, 260, 90], [198, 290, 130], [434, 250, 40]]) { ligne([[x, y + l], [x + l * 0.35, y]], 'rgba(255,255,255,0.55)', 9); ligne([[x + 18, y + l], [x + 14 + l * 0.35, y + 8]], 'rgba(255,255,255,0.35)', 4); }
    // La pendule vue dans le miroir rond
    const c = ctx();
    c.save(); c.translate(462, 270); c.scale(-1, 1); horloge(0, 0, 34, [g.S.codes3.heure, 0], false); c.restore();
    if (R.reflets) { forme(trace((p) => { p.moveTo(182, 548); p.lineTo(182, 260); p.quadraticCurveTo(270, 130, 358, 260); p.lineTo(358, 548); p.closePath(); }), P.encre, { lw: 4 }); halo(270, 460, 90, P.primary, 0.9); }
    // Lampe à rayons
    poly([[430, 572], [510, 572], [498, 480], [442, 480]], P.metal, { lw: 5 });
    rr(424, 430, 92, 54, 12, P.danger, { lw: 5 });
    rond(430, 457, 17, R.lasers ? P.lueur : P.metal2, { lw: 4.5 });
    vignette(haut, bas, 0.6);
    delave(haut, bas, R.tubes);
  },

  coulisse(g, haut, bas) {
    ciel(haut, bas, P.brun, P.nuit, P.bg, 161);
    for (let i = 0; i < 5; i++) { const x = 40 + i * 112; rr(x, haut, 92, 520 - haut, 0, i % 2 ? P.prune : P.brun, { vers: P.bg, y0: 0, y1: 560, lw: 4 }); }
    // Affiches et costumes
    pose(96, 190, -0.06, () => { rr(-50, -66, 100, 132, 3, P.creme, { lw: 5 }); icone('hippo', 0, -10, 2); ligne([[-30, 46], [30, 46]], P.danger, 7); });
    ligne([[330, 120], [530, 120]], P.encre, 9);
    for (const [x, k] of [[370, 'danger'], [426, 'violet'], [482, 'accent']]) { ligne([[x, 120], [x, 140]], P.encre, 4); poly([[x - 22, 146], [x + 22, 146], [x + 28, 254], [x - 28, 254]], P[k], { lw: 4.5 }); for (const y of [170, 200, 230]) rond(x, y, 4, P.secondary, { lw: 2 }); }
    solC(540, haut, bas, P.brun, 63);
    // Grande table et machine à couleurs
    rr(40, 400, 330, 24, 4, P.bois, { lw: 5 });
    for (const x of [58, 336]) rr(x, 424, 17, 130, 3, P.bois, { lw: 4.5 });
    for (let i = 0; i < 5; i++) { const x = 82 + i * 60; rr(x - 17, 300, 34, 102, 15, P.glace, { lw: 4.5 }); for (let j = 0; j < 4; j++) rr(x - 12, 378 - j * 21, 24, 20, j ? 0 : 8, P[['rouge', 'bleu', 'jaune', 'vert', 'mauve'][g.S.resolu.tubes ? i : (i * 3 + j * 2) % 5]], { lw: 0 }); }
    courbe([[82, 300], [84, 262], [200, 262], [320, 262], [322, 300]], P.encre, 12); courbe([[82, 300], [84, 262], [200, 262], [320, 262], [322, 300]], P.metal, 6);
    // Pupitre du journal
    poly([[420, 470], [510, 450], [516, 480], [426, 500]], P.bois, { lw: 5 }); rr(456, 486, 16, 80, 2, P.bois, { lw: 4.5 });
    if (!g.S.carnet.includes('rouage')) halo(466, 460, 60, P.secondary, 0.8);
    pose(466, 462, -0.2, () => { rr(-32, -20, 64, 36, 3, P.creme, { lw: 4 }); ligne([[0, -20], [0, 16]], P.encre, 3); for (const k of [-1, 1]) for (const y of [-11, -3, 5]) ligne([[k * 8, y], [k * 24, y]], P.mauve, 2.5); });
    vignette(haut, bas, 0.65);
    delave(haut, bas, g.S.resolu.tubes);
  },

  roue(g, haut, bas) {
    ciel(haut, bas, P.eau1, P.eau2, P.bg, 171);
    halo(270, 250, 360, P.mauve, 0.4);
    pic(30, 600, 200, 330, P.bg, 1);
    pic(516, 600, 200, 280, P.bg, -1);
    solC(578, haut, bas, P.muted, 73);
    for (const k of [-1, 1]) { ligne([[270, 290], [270 + k * 130, 590]], P.encre, 22); ligne([[270, 290], [270 + k * 130, 590]], P.danger, 12); }
    ligne([[190, 480], [350, 480]], P.encre, 14); ligne([[190, 480], [350, 480]], P.danger, 6);
    // Cabine du bas, trou de manivelle, vitrail
    rr(208, 500, 124, 96, 8, P.sarcelle, { vers: P.bg, y0: 500, y1: 640, lw: 5.5 });
    poly([[196, 504], [344, 504], [270, 462]], P.violet, { lw: 5 });
    if (g.S.resolu.picross) { rr(238, 520, 64, 76, 4, P.encre, { lw: 4 }); halo(270, 566, 50, P.secondary, 0.9); } else { rr(238, 520, 64, 76, 4, P.metal2, { lw: 4 }); for (let i = 0; i < 9; i++) rr(243 + (i % 3) * 19, 526 + Math.floor(i / 3) * 22, 16, 18, 1, P[['danger', 'bleu', 'secondary', 'metal2', 'vert', 'metal2', 'mauve', 'metal2', 'orange'][i]], { lw: 2.5 }); }
    rr(386, 560, 76, 66, 7, P.metal, { lw: 5 });
    rr(414, 582, 20, 20, 1, P.encre, { lw: 0 });
    if (g.S.faits.roue) pose(424, 592, 0.2, () => { ctx().scale(1.3, 1.3); icone('manivelle', 8, -6); });
    guirlande([[-20, 60], [130, 20], [400, 10], [560, 70]], !!g.S.resolu.coeur);
    vignette(haut, bas, 0.6);
    delave(haut, bas, g.S.resolu.picross);
  },

  sommet(g, haut, bas) {
    const on = g.S.resolu.coeur;
    ciel(haut, bas, on ? P.violet : P.nuit, P.eau2, P.bg, 181);
    halo(270, 260, 380, on ? P.secondary : P.lueur, 0.55);
    if (!on) stalactites(haut - 4, 6, P.bg, 5);
    // Coupole vitrée
    for (let i = 0; i < 7; i++) courbe([[270, 60], [270 + (i - 3) * 70, 110], [270 + (i - 3) * 92, 470]], P.encre, 6);
    for (const y of [180, 300]) courbe([[270 - y * 0.9, y + 30], [270, y - 20], [270 + y * 0.9, y + 30]], P.encre, 5);
    solC(500, haut, bas, P.prune, 83);
    ovale(270, 590, 190, 44, P.bois, { lw: 6 });
    ovale(270, 574, 190, 44, P.danger, { lw: 6 });
    ovale(270, 574, 150, 30, P.secondary, { lw: 4 });
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.08 + i * 0.105); const x = 270 + Math.cos(a) * 172; const y = 574 + Math.sin(a) * 39; if (on) halo(x, y, 20, P.lueur, 0.8); rond(x, y, 6, on ? P.lueur : P.metal2, { lw: 3 }); }
    // Bocaux de couleurs volées
    for (const [x, k] of [[60, 'primary'], [112, 'orange'], [430, 'mousse'], [484, 'violet']]) { if (!on) halo(x, 450, 60, P[k], 0.8); rr(x - 22, 410, 44, 78, 12, P.glace, { lw: 4.5 }); if (!on) rr(x - 16, 434, 32, 48, 8, P[k], { lw: 0 }); rr(x - 18, 400, 36, 13, 3, P.bois, { lw: 4 }); }
    vignette(haut, bas, on ? 0.35 : 0.65);
  },
});

// ---------- Vie ----------
function voleur(g, t, pts, s = 0.5) { // l'ombre file de temps en temps
  if (g.S.resolu.coeur) return;
  const k = (t + 5) % 16;
  if (k > 3.6) return;
  const [x, y] = pts[Math.floor((t + 5) / 16) % pts.length];
  rouage(x + (k - 1.8) * 22, y, s, t, { ombre: true, alpha: Math.sin((k / 3.6) * Math.PI) });
}
const X_MANEGE = (i) => [64 + (i % 5) * 103, i < 5 ? 300 : 448];
Object.assign(VIE, {
  guichet(g, t) {
    const F = g.S.faits;
    voleur(g, t, [[300, 470], [430, 380]], 0.55);
    yeux(80, 466, 0.9, t, P.lueur);
    // Crabe au tourniquet
    const x = F.tourniquet ? 352 : 281;
    if (!F.tourniquet) { for (const k of [-1, 1]) { ligne([[281, 508], [281 + k * 92, 508 + Math.sin(t) * 2]], P.encre, 13); ligne([[281, 508], [281 + k * 92, 508 + Math.sin(t) * 2]], P.secondary, 6); } }
    pose(x, 566, Math.sin(t * 2) * 0.04, () => { ctx().scale(2.7, 2.7); icone('crabe', 0, 0); rr(-9, -17, 18, 5, 2, P.bleu, { lw: 1.8 }); rr(-6, -23, 12, 7, 2, P.bleu, { lw: 1.8 }); });
    if (g.S.resolu.coeur) { for (let i = 0; i < 4; i++) suspect(i, 170 + i * 88, 700 + Math.sin(t * 3 + i) * 5, 0.5, { t: t + i }); }
  },
  manege(g, t) {
    const F = g.S.faits;
    const c3 = g.S.codes3;
    voleur(g, t, [[270, 470], [130, 500]], 0.5);
    c3.animaux.forEach((a, i) => { // 10 bêtes, immobiles en largeur : on peut les compter
      const [x, y] = X_MANEGE(i);
      const b = F.manege ? Math.sin(t * 2 + i * 1.3) * 14 : 0;
      ligne([[x, 196], [x, 566]], P.encre, 8); ligne([[x, 196], [x, 566]], P.secondary, 3.5);
      icone(a, x, y + b, 1.75);
    });
    if (!g.S.resolu.paires) halo(110, 596, 70, P.secondary, 0.4 + Math.sin(t * 3) * 0.2);
    if (g.S.resolu.coeur) for (let i = 0; i < 6; i++) bebe(i, 70 + i * 80, 700, t, false);
  },
  miroirs(g, t) {
    const R = g.S.resolu;
    voleur(g, t, [[270, 440], [90, 420]], 0.5);
    if (R.lasers) { ctx().globalAlpha = 0.7 + Math.sin(t * 8) * 0.15; ligne([[424, 457], [374, 420]], P.lueur, 7); ligne([[374, 420], [128, 340]], P.lueur, 5); ctx().globalAlpha = 1; } else halo(466, 460, 60, P.danger, 0.4 + Math.sin(t * 4) * 0.2);
    if (R.lasers && !R.reflets) for (let i = 0; i < 4; i++) pieuvre(212 + (i % 2) * 112, 330 + (i >> 1) * 120, 0.5, { col: P[['primary', 'orange', 'mousse', 'violet'][i]], t: t + i, regard: g.regard(270, 400), chapeau: [null, 'casque', 'feuille', 'lunettes'][i] });
  },
  coulisse(g, t) {
    voleur(g, t, [[430, 380], [250, 480]], 0.55);
    for (let i = 0; i < 5; i++) { const q = (t * 0.4 + i * 0.23) % 1; ctx().globalAlpha = 1 - q; rond(82 + i * 60 + Math.sin(t * 2 + i) * 4, 296 - q * 70, 4 + (i % 3), P[['rouge', 'bleu', 'jaune', 'vert', 'mauve'][i]], { lw: 2 }); } ctx().globalAlpha = 1;
    humain('sacha', 416, 610, 1, { t, regard: -0.5, coucou: t % 8 < 1.5 });
  },
  roue(g, t) {
    const c3 = g.S.codes3;
    const a0 = g.S.faits.roue ? t * 0.12 : 0.2;
    const c = ctx();
    voleur(g, t, [[110, 500], [440, 480]], 0.5);
    for (let i = 0; i < 8; i++) { const a = a0 + (i / 8) * TOUR; const p = [270 + Math.cos(a) * 190, 270 + Math.sin(a) * 190]; ligne([[270, 270], p], P.encre, 9); ligne([[270, 270], p], P.metal, 4); }
    for (const [w, k] of [[13, P.encre], [6, P.secondary]]) { c.beginPath(); c.arc(270, 270, 190, 0, TOUR); c.lineWidth = w; c.strokeStyle = k; c.stroke(); }
    rond(270, 270, 26, P.danger, { lw: 5 }); etoile(270, 270, 14, P.secondary, { lw: 3 });
    for (let i = 0; i < 8; i++) {
      const a = a0 + (i / 8) * TOUR;
      const noire = i === c3.eteinte;
      pose(270 + Math.cos(a) * 190, 270 + Math.sin(a) * 190, Math.sin(t * 1.4 + i) * 0.06, () => {
        if (!noire) halo(0, 26, 54, P.secondary, 0.6);
        poly([[-28, 12], [28, 12], [0, -10]], noire ? P.metal2 : P[['danger', 'bleu', 'orange', 'vert'][i % 4]], { lw: 4 });
        rr(-25, 12, 50, 44, 9, noire ? P.encre : P.secondary, { lw: 4 });
        signe(noire ? P.metal2 : P.violet, noire ? c3.nacelle : c3.nacelles[i], 0, 34, 17, { lw: 3 });
      });
    }
    if (g.S.resolu.coeur) { pepin(70, 700, 0.6, { t }); humain('lou', 150, 670, 0.8, { t, coucou: true }); }
  },
  sommet(g, t) {
    const on = g.S.resolu.coeur;
    rouage(270, 450, 1.35, t, { humeur: on ? 'content' : 'triste', coucou: on });
    if (on) { for (let i = 0; i < 4; i++) suspect(i, [70, 156, 388, 474][i], 690 + Math.sin(t * 4 + i) * 5, 0.55, { t: t + i }); for (let i = 0; i < 4; i++) { const q = (t * 0.25 + i / 4) % 1; ctx().globalAlpha = 1 - q; txt('♥', 200 + i * 48 + Math.sin(t + i) * 12, 330 - q * 150, { t: 34, al: 'center', col: P[COUL_BEBES[i]], bord: 5 }); } ctx().globalAlpha = 1; } else { ctx().globalAlpha = 0.8; txt('tic... tac...', 388, 320 + Math.sin(t * 2) * 5, { t: 22, al: 'center', bord: 5 }); ctx().globalAlpha = 1; }
  },
});

// ---------- Zones ----------
Object.assign(ZONES, {
  guichet(g, z) {
    const F = g.S.faits;
    const R = g.S.resolu;
    z('reglement', 402, 414, 98, 92, 'Règlement', () => lire(g, 'reglement'));
    z('tickets', 24, 390, 114, 184, 'Guichet automatique', () => (R.guichet ? note(g, 'Le guichet clignote : « Bonne visite ! Il n\'y a personne devant vous. Depuis longtemps. »') : g.ouvrir('guichet')));
    if (F.tourniquet) z('entrerC', 180, 330, 204, 190, 'Entrer', () => g.aller('manege'));
    z('crabe', F.tourniquet ? 290 : 212, 510, 138, 104, 'Crabe du tourniquet', () => {
      if (F.tourniquet) note(g, 'Le crabe : « Clic clac. Billet valable toute la vie. »');
      else if (g.tenu === 'ticket') { g.retirer('ticket'); F.tourniquet = true; g.son('tresor'); g.dire('Clic ! Le crabe découpe ton ticket avec joie. Il attendait ça depuis des années.'); g.sauver(); } else refus(g, g.a('ticket') ? 'Le crabe tend une pince. Il veut quelque chose, dans mon sac.' : 'Le crabe : « Pas de ticket, pas de carnaval. Clac. »');
    });
  },
  manege(g, z) {
    const F = g.S.faits;
    const R = g.S.resolu;
    z('paires', 54, 552, 112, 90, 'Jeu des paires', () => (R.paires ? note(g, 'Toutes les cartes sont retournées. Bien joué !') : g.ouvrir('paires')));
    z('mecanisme', 392, 558, 92, 82, 'Boîtier du manège', () => {
      if (F.manege) note(g, 'La manivelle tourne toute seule, maintenant.');
      else if (g.tenu === 'manivelle') { g.tenu = null; F.manege = true; g.son('travaux'); g.secoue(0.5); g.dire('Crrr... Le manège repart ! Un hippocampe est coincé dans les wagons du petit train.', 6); g.sauver(); } else refus(g, 'Un boîtier avec un trou carré. Il manque une manivelle.');
    });
    z('chevaux', 30, 210, 480, 300, 'Manège', () => {
      if (!F.manege) { g.dire('De drôles de montures, toutes immobiles. Elles ont l\'air tristes.'); g.son('clic'); } else if (R.wagons) note(g, 'Les hippocampes tournent avec les autres bêtes. On peut les compter.');
      else g.ouvrir('wagons');
    });
  },
  miroirs(g, z) {
    const R = g.S.resolu;
    z('pendule', 396, 204, 132, 132, 'Miroir rond', () => g.ouvrir('miroirH'));
    z('lampeL', 416, 424, 108, 150, 'Lampe à rayons', () => (R.lasers ? note(g, 'Le rayon traverse tout le palais. Très joli.') : g.ouvrir('lasers')));
    z('grandM', 160, 170, 220, 384, R.reflets ? 'Passage' : 'Grand miroir', () => {
      if (R.reflets) g.aller('coulisse');
      else if (R.lasers) g.ouvrir('reflets');
      else refus(g, 'Trop sombre. On ne voit même pas son propre reflet.');
    });
    z('etroit', 34, 180, 104, 372, 'Miroir étroit', () => { g.son('peur'); g.dire('Dans ce miroir, tu es très grand, très mince, et quelqu\'un en chapeau passe derrière toi.'); });
  },
  coulisse(g, z) {
    const R = g.S.resolu;
    z('machine', 50, 250, 310, 176, 'Machine à couleurs', () => (R.tubes ? note(g, 'Toutes les couleurs sont bien rangées. Chacune attend sa pieuvre.') : g.ouvrir('tubes')));
    z('journalR', 414, 430, 106, 80, 'Journal', () => lire(g, 'rouage'));
    z('sachaC', 372, 548, 92, 144, 'Sacha', () => note(g, R.tubes ? 'Sacha : « Un flacon pour Iris ! Moi, je vais dessiner ce voleur. »' : 'Sacha : « Les couleurs d\'Iris sont là-dedans ! Mais tout est mélangé. »'));
    z('costumes', 336, 110, 190, 150, 'Costumes', () => note(g, 'Trois vestes, taille robot. Le voleur soigne son style.'));
  },
  roue(g, z) {
    const F = g.S.faits;
    const R = g.S.resolu;
    z('boitier', 378, 552, 92, 82, 'Boîtier de la roue', () => {
      if (F.roue) note(g, 'La roue tourne doucement, et grince un petit air.');
      else if (g.tenu === 'manivelle') { g.tenu = null; F.roue = true; g.retirer('manivelle'); g.son('travaux'); g.secoue(0.6); g.dire('La Grande Roue se réveille ! Mais la porte de la cabine est fermée par un vitrail cassé.', 6); g.sauver(); } else refus(g, 'Encore un trou carré.');
    });
    z('vitrail', 200, 462, 144, 136, R.picross ? 'Monter' : 'Vitrail cassé', () => {
      if (R.picross) g.aller('sommet');
      else if (F.roue) g.ouvrir('picross');
      else refus(g, 'Un vitrail cassé, et une roue bloquée. Un problème à la fois.');
    });
    z('nacelles', 70, 60, 400, 390, 'Grande Roue', () => note(g, 'Huit nacelles. Une seule est éteinte, mais on voit encore son signe.'));
  },
  sommet(g, z) {
    z('rouage', 180, 300, 180, 280, g.S.resolu.coeur ? 'Rouage' : 'Le voleur !', () => {
      if (g.S.resolu.coeur) { if (!g.S.fin3) g.ouvrir('doc', { doc: 'final3' }); else { g.son('indice'); note(g, 'Rouage : « Un tour de manège ? Pour toi, c\'est gratuit. Pour toujours. »'); g.coeur(270, 380); } } else if (!g.S.faits.vuRouage) { g.S.faits.vuRouage = true; g.son('peur'); g.dire('Un vieil automate. Il ne bouge presque plus... Son cœur a quatre cadrans.', 6); } else g.ouvrir('coeur');
    });
    z('bocaux', 28, 396, 112, 100, 'Bocaux', () => note(g, g.S.resolu.coeur ? 'Vides. Chaque couleur est rentrée chez elle.' : 'Du rose, de l\'orange... Les couleurs de tes amis !'));
  },
});
