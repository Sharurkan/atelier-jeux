// Le monde sous l'eau : animaux, huit pièces, aides, grand large autour. Dessin seulement.
import { createRng } from '@kit/index.js';
import { P, accessoires } from './personnages.js';
import { boite, halo, frimousse, etagere, image } from './decor.js';

const { rond, lisse, peindre, remplir, ombrer, ligne, etoile } = accessoires;
const SABLE = '#f0d9a4', SABLE_F = '#d3b27c', CORAIL = '#ff8f7a', CORAIL_F = '#d8604f', ALGUE = '#3fa58a', ALGUE_F = '#22705f', ROCHE = '#6f7fa8', ROCHE_F = '#4d5a86', VIOLET = '#b38be0', VIOLET_F = '#8660b8', PERLE = '#fff3f8', BLANC = '#fbfdff', GRIS = '#93a5bd', GRIS_F = '#6c7f9b';
const en = (c, x, y, s, f, r = 0) => { c.save(); c.translate(x, y); if (r) c.rotate(r); c.scale(Math.abs(s) * Math.sign(s), Math.abs(s)); f(c); c.restore(); };
const lueurs = (c, x, y, r, k) => { c.save(); c.translate(x, y); halo(c, r, k); c.restore(); };
const visage = (c, x, y, e = 4, s = 1) => {
  for (const k of [-1, 1]) { remplir(c, rond(x + k * e, y, 1.9 * s, 2.5 * s), P.encre); remplir(c, rond(x + k * e - 0.6 * s, y - 0.9 * s, 0.7 * s), '#ffffff'); c.globalAlpha = 0.65; remplir(c, rond(x + k * (e + 3.6 * s), y + 3.6 * s, 2.4 * s, 1.5 * s), P.rose); c.globalAlpha = 1; }
  ligne(c, [[x - 2.4 * s, y + 3.6 * s], [x, y + 5.2 * s], [x + 2.4 * s, y + 3.6 * s]], P.encre, 1.7 * s);
};

// ---------- Animaux, centrés, ~34 de large ----------
const coquillage = (c, k = '#ffc2cf', f = '#e88ca2') => {
  ombrer(c, lisse([[0, 13, 1], [-8, 12], [-17, 0], [-13, -11], [0, -16], [13, -11], [17, 0], [8, 12]]), k, () => { for (const a of [-11, -5.5, 0, 5.5, 11]) ligne(c, [[a * 0.25, 13], [a * 1.15, -16]], f, 2.2); });
  boite(c, -6, 9, 12, 6, 2, k, P.encre, 2.4); visage(c, 0, -2);
};
const clown = (c) => {
  for (const s of [-1, 1]) peindre(c, lisse([[-12, 0, 1], [-23, s * 11], [-20, 0]]), '#ff9a3c', P.encre, 2.6);
  peindre(c, lisse([[-6, -9, 1], [0, -18], [8, -9, 1]]), '#ff9a3c', P.encre, 2.6);
  ombrer(c, rond(1, 0, 16, 12), '#ff9a3c', () => { c.fillStyle = '#ffffff'; for (const [x, w] of [[-10, 5], [1, 6]]) c.fillRect(x, -16, w, 32); remplir(c, rond(2, 14, 18, 6), '#e07420'); });
  remplir(c, rond(11, -2, 2, 2.8), P.encre); remplir(c, rond(10.4, -3, 0.8), '#ffffff'); ligne(c, [[10, 4.5], [13, 5], [15, 3]], P.encre, 1.7); peindre(c, rond(0, 4, 4, 3, 0.5), '#ffb766', P.encre, 2);
};
const hippocampe = (c, k = '#ffd36a', f = '#e2a03c') => {
  const corps = [[-2, -8], [4, 0], [4, 8], [-2, 14], [-8, 12], [-6, 8]];
  for (const y of [-6, 1]) peindre(c, lisse([[5, y - 3, 1], [13, y], [5, y + 4, 1]]), f, P.encre, 2.2);
  ligne(c, corps, P.encre, 12); ligne(c, corps, k, 7.4); for (const [x, y] of [[2, -2], [3, 4], [1, 10]]) ligne(c, [[x - 3, y], [x + 1, y - 1]], f, 1.8);
  peindre(c, lisse([[-4, -18], [-1, -23, 1], [2, -17]]), f, P.encre, 2.2); peindre(c, rond(-11, -9, 6, 3, 0.25), k, P.encre, 2.6); peindre(c, rond(-1, -12, 8, 7.4), k, P.encre, 2.8); remplir(c, rond(-8, -10, 5, 2.4, 0.25), k);
  remplir(c, rond(-3, -13, 2, 2.6), P.encre); remplir(c, rond(-3.6, -14, 0.8), '#ffffff'); c.globalAlpha = 0.6; remplir(c, rond(1, -8.5, 2.4, 1.6), P.rose); c.globalAlpha = 1;
};
/** Phoque couché, tête à droite. bebe : tout blanc, tout rond. */
const phoque = (c, bebe = true) => {
  const k = bebe ? BLANC : GRIS, f = bebe ? '#cfdeee' : GRIS_F;
  for (const s of [-1, 1]) peindre(c, lisse([[-13, 8, 1], [-24, 7 + s * 6], [-21, 9 + s]]), f, P.encre, 2.4);
  ombrer(c, lisse([[-17, 10], [-12, 0], [0, -5], [12, -3], [15, 8], [8, 14], [-8, 14]]), k, () => { remplir(c, rond(-4, 17, 20, 7), f); if (!bebe) for (const [x, y] of [[-8, 4], [-2, 1], [-4, 8]]) remplir(c, rond(x, y, 1.6), f); });
  peindre(c, lisse([[5, 8, 1], [1, 15], [8, 16], [11, 10, 1]]), f, P.encre, 2.2);
  peindre(c, rond(8, -6, 11.5, 10.5), k, P.encre, 2.8);
  for (const q of [-1, 1]) { remplir(c, rond(8 + q * 4.8, -8, 2.5, 3.2), P.encre); remplir(c, rond(7.2 + q * 4.8, -9.4, 1), '#ffffff'); c.globalAlpha = 0.6; remplir(c, rond(8 + q * 8, -3.6, 2.2, 1.5), P.rose); c.globalAlpha = 1; ligne(c, [[8 + q * 4, -2], [8 + q * 11, -0.5 - q * 0.4]], f, 1.2); }
  remplir(c, rond(8, -4.6, 2.1, 1.5), P.encre); ligne(c, [[5, -1.8], [8, -3], [11, -1.8]], P.encre, 1.5);
};
const meduse = (c, k = '#f3b6f0', f = '#c987dc') => {
  for (const [x, l] of [[-9, 13], [-3, 17], [3, 17], [9, 13]]) { const q = [[x, 1], [x + 3, 1 + l * 0.4], [x - 3, 1 + l * 0.7], [x + 1, 1 + l]]; ligne(c, q, P.encre, 5); ligne(c, q, f, 2.4); }
  ombrer(c, lisse([[-16, 3, 1], [-15, -9], [0, -18], [15, -9], [16, 3, 1], [8, 0], [0, 4], [-8, 0]]), k, () => { remplir(c, rond(-6, -11, 4, 3, -0.5), '#ffffff'); remplir(c, rond(0, 6, 18, 5), f); }); visage(c, 0, -6);
};
const pieuvre = (c, k = '#ff9db0', f = '#dd6d88') => {
  for (const [x, dx] of [[-11, -8], [-5, -3], [5, 3], [11, 8]]) { const q = [[x, 4], [x + dx * 0.6, 11], [x + dx * 1.2, 14], [x + dx * 1.5, 10]]; ligne(c, q, P.encre, 8.4); ligne(c, q, k, 4.4); }
  ombrer(c, lisse([[-13, 7], [-15, -6], [0, -18], [15, -6], [13, 7], [0, 10]]), k, () => { remplir(c, rond(11, 6, 9, 14), f); remplir(c, rond(-6, -11, 3.4, 2.4, -0.5), '#ffffff'); }); visage(c, 0, -2, 5, 1.1);
};
const perle = (c) => {
  peindre(c, lisse([[-16, 4, 1], [-14, -11], [0, -17], [14, -11], [16, 4, 1], [0, 0]]), '#c9a2e6'); for (const x of [-8, 0, 8]) ligne(c, [[x * 0.6, 0], [x * 1.2, -14]], VIOLET_F, 2);
  peindre(c, lisse([[-16, 5, 1], [0, 2], [16, 5, 1], [10, 15], [-10, 15]]), '#e2c2f4'); peindre(c, rond(0, 3, 8), PERLE, P.encre, 2.6); remplir(c, rond(-2.6, 0, 2.4, 1.8, -0.5), '#ffffff'); for (const q of [-1, 1]) remplir(c, rond(q * 2.8, 4, 1.1, 1.5), P.encre);
};
const lanterne = (c) => {
  ligne(c, [[4, -9], [10, -21], [18, -18]], P.encre, 4.4); ligne(c, [[4, -9], [10, -21], [18, -18]], '#5f6fc0', 1.8); lueurs(c, 19, -15, 18, 'rgba(255,240,150,1)'); peindre(c, rond(19, -15, 4.4), '#fff2a0', P.encre, 2.2);
  peindre(c, lisse([[-11, 1, 1], [-22, -8], [-19, 2], [-22, 11]]), '#5f6fc0', P.encre, 2.6);
  ombrer(c, rond(0, 1, 15, 13), '#7484d8', () => remplir(c, rond(2, 13, 16, 8), '#5362ac')); visage(c, 4, -1, 4.5, 1.1); peindre(c, rond(-6, 5, 3.5, 5, 0.6), '#5f6fc0', P.encre, 2);
};
export const OBJETS_MER = {
  coquillage: (c) => { halo(c, 30, 'rgba(255,225,230,0.9)'); coquillage(c); },
  clown: (c) => { halo(c, 30, 'rgba(255,225,180,0.85)'); clown(c); },
  hippocampe: (c) => { halo(c, 30, 'rgba(255,240,180,0.9)'); c.translate(2, 2); hippocampe(c); },
  phoque: (c) => { halo(c, 32, 'rgba(255,255,255,0.8)'); c.scale(1.15, 1.15); c.translate(1, 0); phoque(c); },
  meduse: (c) => { halo(c, 32, 'rgba(250,200,255,0.95)'); meduse(c); },
  pieuvre: (c) => { halo(c, 30, 'rgba(255,205,215,0.9)'); pieuvre(c); },
  perle: (c) => { halo(c, 32, 'rgba(255,240,250,1)'); perle(c); },
  lanterne: (c) => { halo(c, 30, 'rgba(160,180,255,0.7)'); lanterne(c); },
};

// ---------- Plantes et décor ----------
const algue = (c, x, y, h, k = ALGUE, s = 1) => { const p = [[x, y], [x + 7 * s, y - h * 0.3], [x - 6 * s, y - h * 0.65], [x + 4 * s, y - h]]; ligne(c, p, P.encre, 11); ligne(c, p, k, 6); };
const corail = (c, x, y, s, k = CORAIL, f = CORAIL_F) => en(c, x, y, s, () => { const b = [[[0, 0], [0, -40]], [[0, -14], [-16, -26], [-17, -42]], [[0, -20], [15, -30], [17, -50]], [[-9, -22], [-7, -44]]]; for (const q of b) ligne(c, q, P.encre, 14); for (const q of b) ligne(c, q, k, 8.6); for (const [a, d] of [[0, -32], [-16, -36], [16, -42], [0, -8]]) remplir(c, rond(a, d, 2), f); });
const anemone = (c, x, y, s, k = '#f7a8d0') => en(c, x, y, s, () => { for (const a of [-24, -15, -7, 0, 7, 15, 24]) { const q = [[a * 0.6, 0], [a * 0.9, -15], [a * 1.3, -27 + Math.abs(a) * 0.3]]; ligne(c, q, P.encre, 9); ligne(c, q, k, 4.8); remplir(c, rond(q[2][0], q[2][1], 3), '#fff0fa'); } peindre(c, rond(0, 0, 21, 9), k); });
const etoileMer = (c, x, y, r, k = '#ffb05c') => { etoile(c, x, y, r, k, 0.2, 2.8); for (const s of [-1, 1]) remplir(c, rond(x + s * r * 0.22, y, r * 0.08, r * 0.12), P.encre); };
const bulles = (c, l) => { for (const [x, y, r] of l) { c.globalAlpha = 0.6; peindre(c, rond(x, y, r), 'rgba(220,250,255,0.35)', '#ffffff', 1.8); remplir(c, rond(x - r * 0.3, y - r * 0.3, r * 0.24), '#ffffff'); c.globalAlpha = 1; } };
const roche = (c, x, y, l, h, k = ROCHE, f = ROCHE_F) => ombrer(c, lisse([[x - l, y, 1], [x - l * 0.8, y - h * 0.6], [x - l * 0.2, y - h], [x + l * 0.5, y - h * 0.85], [x + l, y, 1]]), k, () => remplir(c, rond(x + l * 0.5, y, l * 0.6, h * 0.7), f));
const coffre = (c, x, y) => en(c, x, y, 1, () => {
  ombrer(c, lisse([[-38, -32, 1], [-34, -56], [0, -62], [34, -56], [38, -32, 1]]), P.bois, () => remplir(c, rond(0, -30, 42, 8), P.boisFonce)); lueurs(c, 0, -32, 40, 'rgba(255,230,140,0.9)');
  for (const [a, b, r] of [[-22, -31, 8], [-8, -35, 9], [7, -33, 8], [21, -31, 8]]) peindre(c, rond(a, b, r), a % 2 ? PERLE : P.miel, P.encre, 2.4); boite(c, -38, -29, 76, 29, 4, P.bois); for (const a of [-24, 24]) { c.fillStyle = P.miel; c.fillRect(a - 3, -28, 6, 27); } peindre(c, rond(0, -18, 6), P.miel, P.encre, 2.4);
});

export const PIECES_DESSIN = [
  (c) => { // lagon
    for (const [x, l] of [[150, 60], [310, 44], [470, 50], [620, 64]]) { c.globalAlpha = 0.2; remplir(c, lisse([[x, 0, 1], [x + l * 0.5, 0, 1], [x + l * 0.2, 174, 1], [x - l, 174, 1]]), '#ffffff'); c.globalAlpha = 1; }
    corail(c, 124, 172, 1.2); corail(c, 644, 172, 1.35, '#ffd27a', '#dfa040'); algue(c, 166, 172, 60); algue(c, 602, 172, 74, ALGUE, -1); etoileMer(c, 226, 160, 13); etoileMer(c, 540, 162, 11, '#f7a8d0');
    boite(c, 98, 58, 110, 8, 3, '#d8a878'); en(c, 126, 46, 0.8, (q) => coquillage(q, '#fff0d8', '#e0bc90')); en(c, 168, 44, 0.9, (q) => coquillage(q, '#cfe8ff', '#8fb8dc'));
  },
  (c) => { // jardin de corail
    for (const [x, s, k, f] of [[112, 1.7, CORAIL, CORAIL_F], [186, 1.1, VIOLET, VIOLET_F], [560, 1.2, '#ffd27a', '#dfa040'], [640, 1.9, '#f58fb8', '#c85c8c']]) corail(c, x, 174, s, k, f);
    anemone(c, 246, 170, 1); anemone(c, 500, 170, 1.1, '#9fe0d0'); for (const [x, y] of [[130, 34], [604, 40], [560, 24]]) en(c, x, y, 0.7, clown); bulles(c, [[190, 60, 6], [204, 42, 4], [588, 84, 5]]);
  },
  (c) => { // manège des hippocampes
    ligne(c, [[380, 0], [380, 14]], P.encre, 6); ombrer(c, lisse([[150, 24, 1], [380, 0], [610, 24, 1], [610, 36, 1], [150, 36, 1]]), '#ffd27a', () => { for (let x = 150; x < 620; x += 66) { c.fillStyle = '#f58fb8'; c.fillRect(x, 0, 33, 40); } });
    for (const [x, y, k, f] of [[196, 112, '#9fe0d0', '#58ac9a'], [270, 92, '#f7a8d0', '#cc6c9c'], [500, 94, '#ffd36a', '#e2a03c'], [576, 114, '#b9b4f4', '#8078cc']]) { ligne(c, [[x, 36], [x, 170]], P.encre, 6); ligne(c, [[x, 36], [x, 170]], P.miel, 3); en(c, x, y, 1.35, (q) => hippocampe(q, k, f)); }
    boite(c, 150, 164, 460, 11, 5, '#ffb7cc'); algue(c, 106, 172, 70); algue(c, 660, 172, 80, ALGUE, -1);
  },
  (c) => { // crèche des bébés phoques
    for (const [x, l, h] of [[86, 40, 60], [674, 44, 70]]) roche(c, x, 176, l, h, '#dff0fa', '#a9cbe2'); for (const x of [120, 186, 560, 628]) { ligne(c, [[x, 0], [x, 22]], P.encre, 2.5); etoileMer(c, x, 32, 10, x % 4 ? '#cfe8ff' : '#ffd27a'); }
    ombrer(c, rond(594, 164, 66, 14), '#f7b6c8', () => remplir(c, rond(594, 172, 66, 10), '#d88aa2')); en(c, 590, 140, 2.1, (q) => phoque(q, false)); ombrer(c, rond(176, 166, 52, 12), '#a9dce0', () => {}); en(c, 172, 150, 1.25, (q) => phoque(q)); boite(c, 244, 152, 46, 22, 5, '#ffd27a'); for (const [x, k] of [[254, CORAIL], [268, '#9fe0d0'], [281, '#b9b4f4']]) peindre(c, rond(x, 148, 8), k, P.encre, 2.4);
  },
  (c) => { // bal des méduses
    for (const [x, y, r] of [[160, 60, 70], [600, 70, 80], [380, 130, 110]]) lueurs(c, x, y, r, 'rgba(240,170,255,0.4)'); for (const [x, y, s, k, f] of [[132, 44, 1.2, '#a8e4f4', '#68b4d4'], [204, 72, 0.8, '#f3b6f0', '#c987dc'], [556, 40, 0.9, '#ffd0a8', '#e89c6c'], [632, 72, 1.4, '#c4b4ff', '#9080dc']]) en(c, x, y, s, (q) => meduse(q, k, f));
    peindre(c, rond(380, 172, 190, 9), '#7a5cb4'); c.lineWidth = 3; c.strokeStyle = '#f3b6f0'; c.stroke(rond(380, 172, 168, 6)); for (const x of [104, 656]) { algue(c, x, 172, 54, '#9c6cd0'); algue(c, x + 18, 172, 38, '#c48ce8', -1); }
  },
  (c) => { // salon des pieuvres
    etagere(c, 94, 60, 124); for (const [x, k] of [[112, '#9fe0d0'], [142, CORAIL], [172, '#ffd27a'], [200, '#b9b4f4']]) { peindre(c, rond(x + 10, 50, 5), null, P.encre, 3); boite(c, x - 8, 42, 17, 17, 5, k, P.encre, 2.4); }
    ombrer(c, lisse([[536, 174, 1], [532, 128], [556, 112], [640, 112], [664, 128], [660, 174, 1]]), '#b9628a', () => remplir(c, rond(598, 172, 70, 22), '#8c4268')); en(c, 598, 122, 2.1, (q) => pieuvre(q, '#c79cf0', '#9468cc'));
    boite(c, 120, 138, 110, 9, 4, P.bois); boite(c, 168, 146, 12, 28, 2, P.bois); peindre(c, rond(196, 124, 8), null, P.encre, 4); ombrer(c, rond(174, 124, 18, 14), '#9fe0d0', () => remplir(c, rond(180, 132, 16, 8), '#5cae9c')); peindre(c, rond(174, 109, 4), P.miel, P.encre, 2.2); for (const x of [134, 216]) boite(c, x - 6, 128, 13, 10, 4, PERLE, P.encre, 2.4);
  },
  (c) => { // épave
    for (const x of [108, 170, 590, 652]) { const s = x < 380 ? 1 : -1, q = [[x, 174], [x - 12 * s, 90], [x + 14 * s, 6]]; ligne(c, q, P.encre, 15); ligne(c, q, P.boisFonce, 9.6); }
    ligne(c, [[76, 118], [210, 130]], P.encre, 12); ligne(c, [[76, 118], [210, 130]], P.bois, 7); ligne(c, [[560, 124], [688, 112]], P.encre, 12); ligne(c, [[560, 124], [688, 112]], P.bois, 7);
    coffre(c, 600, 174); peindre(c, rond(160, 96, 27), null, P.encre, 11); peindre(c, rond(160, 96, 27), null, P.miel, 5); for (let i = 0; i < 4; i++) { const a = i * 0.785; ligne(c, [[160 - Math.cos(a) * 34, 96 - Math.sin(a) * 34], [160 + Math.cos(a) * 34, 96 + Math.sin(a) * 34]], P.miel, 3.4); } algue(c, 230, 174, 62); algue(c, 536, 174, 46, ALGUE, -1);
  },
  (c) => { // abysses
    for (const [x, y, r, k] of [[140, 130, 70, 'rgba(110,240,220,0.5)'], [620, 120, 80, 'rgba(160,150,255,0.5)'], [380, 160, 120, 'rgba(90,170,255,0.35)']]) lueurs(c, x, y, r, k);
    corail(c, 124, 174, 1.6, '#6ff0d8', '#2fae9c'); corail(c, 196, 174, 0.9, '#8ab8ff', '#4c78cc'); corail(c, 636, 174, 1.8, '#b79cff', '#7a5cd0'); anemone(c, 550, 172, 1, '#78e0f0'); en(c, 590, 46, -1.2, lanterne); en(c, 160, 44, 0.9, lanterne);
    const r = createRng(9); for (let i = 0; i < 46; i++) { c.globalAlpha = r.range(0.4, 0.95); remplir(c, rond(r.range(80, 680), r.range(8, 165), r.range(0.9, 2.4)), r.chance(0.5) ? '#8ff8e4' : '#d0c8ff'); } c.globalAlpha = 1;
  },
];
// [haut, bas] du mur de chaque pièce
export const MURS_MER = [['#5cc4cc', '#8fe0d8'], ['#3f9fc0', '#74c8d4'], ['#4a86c8', '#86b8e4'], ['#5a94bc', '#a4d0e4'], ['#3c3a88', '#6c58b0'], ['#5c3f78', '#8c6098'], ['#24506c', '#3f7884'], ['#0c1638', '#1c2c62']];
/** Une pièce sous l'eau, 760 x 190, même repère que les pièces de l'arbre. n : 0 à 7. */
export function peindrePiece(c, n, graine) {
  const g = c.createLinearGradient(0, 0, 0, 174), [a, b] = MURS_MER[n]; g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(70, 0, 620, 176);
  // Hublot : dehors, le grand large
  peindre(c, rond(380, 62, 50), '#e2b45c'); c.save(); c.clip(rond(380, 62, 40)); const h = c.createLinearGradient(0, 20, 0, 104); h.addColorStop(0, n > 5 ? '#16305c' : '#2c7ca4'); h.addColorStop(1, n > 5 ? '#080e28' : '#123c68'); c.fillStyle = h; c.fillRect(330, 10, 100, 104);
  bulles(c, [[360, 80, 4], [366, 64, 3], [358, 50, 2.4]]); en(c, 392, 60, 0.8, [clown, meduse, pieuvre, (q) => phoque(q, false)][graine % 4]); c.restore(); peindre(c, rond(380, 62, 40), null, P.encre, 3); for (let i = 0; i < 8; i++) remplir(c, rond(380 + Math.cos(i * 0.785) * 45, 62 + Math.sin(i * 0.785) * 45, 2.4), P.boisFonce);
  PIECES_DESSIN[n](c);
  c.globalAlpha = 0.22; c.fillStyle = P.encre; c.fillRect(70, 0, 620, 9); c.globalAlpha = 1;
  ombrer(c, lisse([[60, 174, 1], [220, 171], [380, 175], [540, 171], [700, 174, 1], [700, 192, 1], [60, 192, 1]]), SABLE, () => { const r = createRng(graine + 3); c.fillStyle = SABLE_F; c.fillRect(60, 185, 640, 8); for (let i = 0; i < 40; i++) remplir(c, rond(r.range(70, 690), r.range(177, 188), 1.3), SABLE_F); });
  for (const k of [-1, 1]) { // parois de roche et de corail
    const m = (p) => p.map(([x, y, q]) => [380 + k * x, y, q]);
    ombrer(c, lisse(m([[302, -8, 1], [334, -8, 1], [346, 30], [334, 70], [347, 112], [336, 154], [342, 200, 1], [302, 200, 1], [308, 130], [300, 70]])), ROCHE, () => { remplir(c, lisse(m([[330, -8], [360, -8], [360, 200], [330, 200], [322, 100]])), ROCHE_F); });
    for (const [x, y, r, t] of [[316, 34, 7, '#f7a8d0'], [326, 88, 5, '#ffd27a'], [314, 140, 6, '#9fe0d0']]) peindre(c, rond(380 + k * x, y, r), t, P.encre, 2.4);
  }
}

// ---------- Aides ----------
export const AIDES_MER = [
  (c) => { for (const s of [-1, 1]) { ligne(c, [[s * 8, 16], [s * 18, 24]], P.encre, 6); ligne(c, [[s * 8, 16], [s * 18, 24]], CORAIL, 3); peindre(c, rond(s * 22, 6, 7, 6), CORAIL, P.encre, 2.6); } ombrer(c, lisse([[-18, 8], [-14, -14], [2, -26, 1], [18, -8], [18, 10]]), '#ffe0b0', () => { ligne(c, [[-14, 2], [16, -8]], '#d8a468', 3); ligne(c, [[-8, -12], [10, -18]], '#d8a468', 3); }); peindre(c, rond(0, 12, 14, 10), CORAIL); frimousse(c, 0, 10, 0.9); }, // bernard-l'ermite
  (c) => { etoile(c, 0, 2, 29, '#ffb05c', 0.12, 3.4); for (const a of [0, 1, 2, 3, 4]) remplir(c, rond(Math.sin(a * 1.2566) * 17, 2 - Math.cos(a * 1.2566) * 17, 2), '#e07f30'); frimousse(c, 0, 1); }, // étoile de mer
  (c) => { for (const [x, h, s] of [[-11, 44, 1], [11, 48, -1], [0, 56, 1]]) algue(c, x, 28, h, x ? ALGUE_F : ALGUE, s); peindre(c, rond(0, 10, 14, 13), ALGUE); frimousse(c, 0, 8); }, // algue
  (c) => { c.scale(1.5, 1.5); phoque(c, false); boite(c, 2, -21, 13, 5, 2, CORAIL, P.encre, 2); }, // maman phoque
  (c) => { halo(c, 36, 'rgba(250,200,255,0.8)'); c.globalAlpha = 0.75; peindre(c, rond(0, 0, 24), '#d8f4ff'); c.globalAlpha = 1; remplir(c, rond(-9, -11, 6, 4, -0.6), '#ffffff'); frimousse(c, 0, 1, 1.1); }, // bulle
  (c) => { c.scale(1.45, 1.45); pieuvre(c, '#c79cf0', '#9468cc'); boite(c, -9, -23, 18, 4, 2, P.encre, P.encre, 1); boite(c, -6, -32, 12, 10, 2, '#3a3550', P.encre, 2); }, // tonton poulpe
  (c) => { for (const s of [-1, 1]) { for (const d of [0, 7]) { ligne(c, [[s * 14, 10 + d * 0.6], [s * 25, 12 + d]], P.encre, 5); ligne(c, [[s * 14, 10 + d * 0.6], [s * 25, 12 + d]], CORAIL_F, 2.4); } ligne(c, [[s * 14, 0], [s * 23, -10]], P.encre, 7); ligne(c, [[s * 14, 0], [s * 23, -10]], CORAIL, 3.6); peindre(c, lisse([[s * 23, -8], [s * 14, -18], [s * 22, -27, 1], [s * 23, -18, 1], [s * 30, -24, 1], [s * 31, -13]]), CORAIL, P.encre, 2.6); } ombrer(c, rond(0, 6, 20, 14), CORAIL, () => remplir(c, rond(0, 18, 20, 8), CORAIL_F)); frimousse(c, 0, 2, 1.1); }, // crabe
  (c) => { peindre(c, lisse([[-20, 4, 1], [-34, -8], [-30, -14], [-24, -8], [-22, -18], [-15, -12]]), '#6ca0dc', P.encre, 2.8); ombrer(c, lisse([[-24, 2], [-10, -14], [14, -15], [28, 0], [22, 16], [-4, 18]]), '#86b8ee', () => remplir(c, rond(10, 18, 26, 10), '#e8f4ff')); ligne(c, [[6, -16], [6, -24], [0, -28]], '#d8f4ff', 3); ligne(c, [[6, -24], [12, -28]], '#d8f4ff', 3); frimousse(c, 13, 0, 0.95); }, // baleineau
];

// ---------- Le grand large ----------
export const imageBeteMer = (n) => image(150, 110, (c) => {
  c.translate(75, 55);
  if (n === 0) en(c, 0, 0, 2.5, (q) => phoque(q, false), -0.15); else if (n === 1) en(c, 0, -4, 2.3, (q) => meduse(q, '#a8e4f4', '#68b4d4')); else if (n === 2) en(c, 0, 0, 2.3, (q) => pieuvre(q)); else if (n === 3) { en(c, -20, -16, 1.1, clown); en(c, 24, -4, 1.3, clown); en(c, -14, 22, 1, clown); } else en(c, 4, 4, 2, (q) => AIDES_MER[7](q));
});
/** La tortue qui porte tout le monde au fond, 340 x 110. Le dessus de la carapace est à y = 14. */
export const imageTortue = () => image(420, 130, (c) => {
  for (const [x, s] of [[110, -1], [290, 1]]) peindre(c, lisse([[x - 22, 60, 1], [x - 46, 112], [x - 20, 120], [x + 24, 72, 1]]), '#7cc29a', P.encre, 4);
  peindre(c, lisse([[60, 62, 1], [28, 56], [50, 80, 1]]), '#7cc29a', P.encre, 4); ombrer(c, lisse([[330, 50], [362, 22], [398, 28], [406, 56], [384, 78], [340, 78]]), '#8fd4aa', () => remplir(c, rond(370, 80, 40, 12), '#5fa680')); remplir(c, rond(384, 44, 4.4, 6), P.encre); remplir(c, rond(382.6, 41, 1.8), '#ffffff'); ligne(c, [[384, 62], [392, 64], [398, 59]], P.encre, 3); c.globalAlpha = 0.6; remplir(c, rond(372, 58, 6, 4), P.rose); c.globalAlpha = 1;
  ombrer(c, lisse([[44, 70, 1], [70, 22], [150, 12], [260, 12], [324, 24], [350, 70, 1], [300, 86], [96, 86]]), '#4f9c86', () => { for (const x of [96, 160, 226, 290]) peindre(c, lisse([[x - 26, 40], [x - 13, 20], [x + 13, 20], [x + 26, 40], [x + 13, 62], [x - 13, 62]]), '#6fbf9c', '#357a68', 4); remplir(c, rond(200, 88, 170, 12), '#357a68'); });
});
/** Le fond de sable, quand tout le monde a été trouvé. */
export const imageFond = () => image(960, 200, (c) => {
  remplir(c, lisse([[-20, 34, 1], [160, 14], [330, 30], [480, 16], [660, 30], [820, 12], [980, 34, 1], [980, 220, 1], [-20, 220, 1]]), '#54689c'); remplir(c, lisse([[-20, 60, 1], [220, 40], [480, 54], [740, 38], [980, 60, 1], [980, 220, 1], [-20, 220, 1]]), '#7f90b8');
  for (const [x, s, k, f] of [[60, 1.5, '#6ff0d8', '#2fae9c'], [130, 1, '#b79cff', '#7a5cd0'], [830, 1.2, '#f58fb8', '#c85c8c'], [900, 1.7, '#8ab8ff', '#4c78cc']]) corail(c, x, 60, s, k, f); etoileMer(c, 250, 78, 12); etoileMer(c, 700, 82, 13, '#f7a8d0');
});
/** L'icône du bouton : une vague et une queue de baleine. */
export const iconeMer = (c) => { peindre(c, lisse([[-1, 6, 1], [-3, -3], [-13, -9], [-12, -13], [-3, -10], [0, -6], [3, -10], [12, -13], [13, -9], [4, -3], [3, 6, 1]]), '#9fd4f0', P.encre, 2.4); for (const [k, w] of [[P.encre, 7], ['#ffffff', 3.4]]) ligne(c, [[-14, 8], [-8, 5], [-3, 9], [3, 5], [8, 9], [14, 6]], k, w); };
/** La bulle d'air autour d'un nageur, centrée, 150 x 180. */
export const imageBulle = () => image(150, 180, (c) => {
  const g = c.createRadialGradient(75, 90, 40, 75, 90, 88); g.addColorStop(0, 'rgba(220,250,255,0)'); g.addColorStop(1, 'rgba(200,244,255,0.5)'); c.fillStyle = g; c.fill(rond(75, 90, 68, 82)); c.globalAlpha = 0.85; c.lineWidth = 3; c.strokeStyle = '#eaffff'; c.stroke(rond(75, 90, 68, 82)); remplir(c, rond(42, 42, 14, 8, -0.8), '#ffffff'); remplir(c, rond(28, 66, 5, 4), '#ffffff');
});

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = (a) => `rgb(${a.map(Math.round).join(',')})`;
const EAU = [[0, [112, 208, 208]], [0.25, [46, 142, 178]], [0.6, [26, 78, 132]], [1, [10, 24, 66]]];
const eau = (p) => { let i = 0; while (i < EAU.length - 2 && p > EAU[i + 1][0]) i++; const [a, b] = [EAU[i], EAU[i + 1]]; return mix(a[1], b[1], Math.max(0, Math.min(1, (p - a[0]) / (b[0] - a[0])))); };
const GRAINS = (() => { const r = createRng(21); return Array.from({ length: 34 }, () => [r.range(0, 960), r.range(0, 640), r.range(2, 7), r.range(0, 6), r.range(14, 40)]); })();
// [image, vitesse, hauteur dans le décor, taille, phase]
const BALADEURS = [[0, 34, 0.18, 0.8, 0], [3, 26, 0.5, 0.7, 500], [4, 18, 0.74, 1.1, 900], [1, 10, 0.34, 0.75, 220], [2, 14, 0.9, 0.7, 700]];
/** surface : y de l'eau à l'écran. prof : 0 en haut, 1 au fond. defile : pixels déjà descendus. bete(n) : image en cache. */
export function dessinerEau(c, W, H, surface, prof, defile, t, bete) {
  if (surface > H) return;
  const haut = Math.max(0, surface - 8), g = c.createLinearGradient(0, haut, 0, H);
  g.addColorStop(0, rgb(eau(prof - 0.06))); g.addColorStop(1, rgb(eau(prof + 0.1))); c.fillStyle = g;
  c.beginPath(); c.moveTo(0, H); c.lineTo(0, surface);
  if (surface > -10) for (let x = 0; x <= W; x += 24) c.lineTo(x, surface + Math.sin(x * 0.022 + t * 1.6) * 5 + Math.sin(x * 0.05 - t) * 2.5); else c.lineTo(W, 0);
  c.lineTo(W, H); c.closePath(); c.fill();
  if (surface > -10) { c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); for (let x = 0; x <= W; x += 24) c.lineTo(x, surface + Math.sin(x * 0.022 + t * 1.6) * 5 + Math.sin(x * 0.05 - t) * 2.5); c.stroke(); }
  if (surface > 40) return;
  const clair = Math.max(0, 1 - prof * 2); // rayons du jour, près de la surface
  if (clair > 0) { c.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { const x = 60 + i * 210 + Math.sin(t * 0.3 + i) * 30; c.globalAlpha = 0.1 * clair; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 60, 0); c.lineTo(x - 60, H); c.lineTo(x - 170, H); c.fill(); } }
  for (const [n, v, h, s, f] of BALADEURS) {
    const im = bete(n), vers = n % 2 ? -1 : 1, x = (t * v + f) % 1260, px = vers > 0 ? x - 150 : 1110 - x, py = (((h * 900 - defile * 0.35) % 900) + 900) % 900 - 120 + Math.sin(t * 1.1 + f) * 10;
    c.globalAlpha = 0.75; c.save(); c.translate(px, py); c.scale(vers * s * (n === 1 || n === 2 ? vers : 1), s); c.drawImage(im.c, -75, -55, 150, 110); c.restore();
  }
  c.globalAlpha = 0.5; c.lineWidth = 1.8; c.strokeStyle = '#ffffff';
  for (const [x, y, r, f, v] of GRAINS) { const yy = (((y - t * v - defile) % 640) + 640) % 640 - 50; if (yy < surface + 8) continue; c.beginPath(); c.arc(x + Math.sin(t * 1.4 + f) * 7, yy, r, 0, 7); c.stroke(); }
  c.globalAlpha = 1;
}
