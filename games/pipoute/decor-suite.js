// Suite du décor : 8 pièces de plus, leurs objets, leurs aides, les habitants de la forêt.
// Mêmes repères que decor.js (pièce : x réel - 100, y de 0 plafond à 174 sol ; objets et aides centrés).
import { P, accessoires } from './personnages.js';
import { boite, pot, feuilles, etagere, halo, frimousse, image } from './decor.js';

const { rond, lisse, peindre, remplir, ombrer, ligne, fiole, etoile } = accessoires;
const VERRE = '#cfeee6', VIOLET = '#b592dc', VIOLET_F = '#7d5fa8', EAU = '#5fb2c6', EAU_F = '#3a7f9c';

export const MURS_SUITE = [['#e0b07c', '#c48e5e'], ['#8a6a9c', '#694f7c'], ['#d69a94', '#b87874'], ['#5a93a8', '#3f7188'], ['#5c5488', '#443e6a'], ['#e0a84c', '#bd8434'], ['#a8bf9c', '#86a07e'], ['#565a96', '#3e4276']];

function cristal(c, x, y, h, couleur, clair) {
  const l = h * 0.28;
  ombrer(c, lisse([[x - l, y, 1], [x - l, y - h * 0.68, 1], [x, y - h, 1], [x + l, y - h * 0.68, 1], [x + l, y, 1]]), couleur, () => remplir(c, lisse([[x - l, y, 1], [x - l, y - h * 0.68, 1], [x, y - h, 1], [x - l * 0.2, y - h * 0.6, 1], [x - l * 0.2, y, 1]]), clair));
}
const pelote = (c, x, y, r, k) => ombrer(c, rond(x, y, r), k, () => { for (const a of [-0.5, 0, 0.5]) ligne(c, [[x - r, y + a * r * 1.4 + 3], [x, y + a * r * 1.4 - 4], [x + r, y + a * r * 1.4 + 3]], 'rgba(43,30,58,0.28)', 2); });
const tasse = (c, x, y, s, k) => {
  c.save(); c.translate(x, y); c.scale(s, s);
  peindre(c, rond(12, -8, 6, 6), null, P.encre, 6.5); peindre(c, rond(12, -8, 6, 6), null, k, 3);
  peindre(c, lisse([[-12, -17, 1], [12, -17, 1], [9, -2], [5, 1], [-5, 1], [-9, -2]]), k); remplir(c, rond(0, -16, 9.5, 2.6), P.bois);
  c.restore();
};
const alveole = (x, y, r) => lisse(Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * 1.0472 + 0.5236) * r, y + Math.sin(i * 1.0472 + 0.5236) * r, 1]));

export const MEUBLES_SUITE = [
  (c) => { // cuisine
    for (const [x, k] of [[120, P.argent], [160, P.mielFonce], [204, P.argent]]) { ligne(c, [[x, 0], [x, 22]], P.encre, 2.5); peindre(c, rond(x, 38, 15), k); remplir(c, rond(x, 38, 10), 'rgba(43,30,58,0.18)'); }
    boite(c, 86, 106, 170, 68, 5, P.bois); boite(c, 82, 98, 178, 11, 3, P.creme); for (const x of [98, 180]) { boite(c, x, 118, 66, 44, 4, P.boisFonce); remplir(c, rond(x + 33, 126, 4), P.miel); }
    tasse(c, 110, 98, 1, P.canardPale); pot(c, 226, 98, 0.6, feuilles);
    boite(c, 540, 64, 130, 110, 14, '#b04a5e'); boite(c, 556, 92, 98, 58, 12, P.encre); const g = c.createRadialGradient(605, 140, 4, 605, 130, 50); g.addColorStop(0, '#ffd070'); g.addColorStop(1, '#e0703c'); c.fillStyle = g; c.fill(rond(605, 124, 38, 20)); boite(c, 580, 34, 50, 30, 4, '#8f3a4e');
    for (const x of [572, 605, 638]) remplir(c, rond(x, 78, 5), P.miel);
  },
  (c) => { // musique
    c.globalAlpha = 0.45; for (let i = 0; i < 4; i++) ligne(c, [[84, 34 + i * 8], [200, 26 + i * 8], [320, 38 + i * 8]], P.creme, 1.6); c.globalAlpha = 1;
    boite(c, 88, 78, 150, 96, 6, P.boisFonce); boite(c, 82, 72, 162, 10, 3, P.bois); boite(c, 94, 118, 138, 16, 2, P.creme); for (let i = 0; i < 13; i++) { c.fillStyle = P.encre; c.fillRect(103 + i * 10, 118, i % 7 === 2 || i % 7 === 6 ? 1.5 : 5, 9); }
    boite(c, 126, 88, 74, 24, 3, P.creme); for (const y of [95, 103]) ligne(c, [[134, y], [192, y]], P.canardPale, 2);
    ligne(c, [[600, 66], [600, 24]], P.encre, 8); ligne(c, [[600, 66], [600, 24]], P.boisFonce, 4); ombrer(c, lisse([[600, 62], [576, 76], [586, 104], [568, 134], [600, 162], [632, 134], [614, 104], [624, 76]]), P.mielFonce, () => peindre(c, rond(600, 116, 11), P.encre)); ligne(c, [[600, 30], [600, 146]], P.creme, 1.8);
    peindre(c, lisse([[640, 172, 1], [652, 120, 1], [672, 120, 1], [684, 172, 1]]), '#b04a5e');
  },
  (c) => { // laine
    etagere(c, 92, 58, 150); [P.rose, P.miel, P.canardPale, P.lueur].forEach((k, i) => pelote(c, 112 + i * 36, 42, 15, k)); etagere(c, 92, 106, 150); [P.lueur, '#b04a5e', P.creme, P.miel].forEach((k, i) => pelote(c, 112 + i * 36, 90, 15, k));
    boite(c, 548, 40, 8, 134, 3, P.bois); boite(c, 662, 40, 8, 134, 3, P.bois); boite(c, 540, 34, 138, 9, 3, P.bois);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { c.fillStyle = [P.canard, P.creme, P.rose][(x + y) % 3]; c.fillRect(560 + x * 11.2, 48 + y * 11, 10.4, 10); }
    ligne(c, [[560, 137], [612, 142], [660, 137]], P.encre, 3);
    ombrer(c, lisse([[110, 146, 1], [190, 146, 1], [182, 174, 1], [118, 174, 1]]), P.mielFonce, () => {}); pelote(c, 132, 140, 14, P.rose); pelote(c, 164, 138, 15, P.canard);
  },
  (c) => { // bassin
    for (const x of [120, 640]) { ligne(c, [[x, 0], [x + 6, 26], [x - 4, 52]], P.mousse, 5); for (let i = 0; i < 4; i++) remplir(c, rond(x + (i % 2 ? 9 : -9), 10 + i * 13, 9, 5, i % 2 ? 0.5 : -0.5), P.mousse); }
    ombrer(c, lisse([[84, 128, 1], [676, 128, 1], [660, 174, 1], [100, 174, 1]]), EAU, () => { remplir(c, rond(380, 186, 320, 30), EAU_F); c.globalAlpha = 0.5; for (let i = 0; i < 7; i++) ligne(c, [[120 + i * 82, 146 + (i % 2) * 8], [136 + i * 82, 141 + (i % 2) * 8], [152 + i * 82, 146 + (i % 2) * 8]], '#ffffff', 2.4); c.globalAlpha = 1; });
    boite(c, 78, 120, 604, 11, 4, P.argent);
    for (const [x, k] of [[170, P.rose], [590, P.creme]]) { peindre(c, rond(x, 142, 26, 6), P.mousse); for (const a of [-0.7, 0, 0.7]) { c.save(); c.translate(x, 139); c.rotate(a); peindre(c, lisse([[0, 0, 1], [-5, -9], [0, -18, 1], [5, -9]]), k, P.encre, 2.2); c.restore(); } }
  },
  (c) => { // cristaux
    c.globalAlpha = 0.5; for (let i = 0; i < 12; i++) remplir(c, lisse([[76 + i * 52, 0, 1], [100 + i * 52, 16 + (i * 37) % 30, 1], [124 + i * 52, 0, 1]]), '#3a3460'); c.globalAlpha = 1;
    const g = c.createRadialGradient(380, 160, 10, 380, 160, 300); g.addColorStop(0, 'rgba(200,160,255,0.4)'); g.addColorStop(1, 'rgba(200,160,255,0)'); c.fillStyle = g; c.fillRect(70, 0, 620, 174);
    for (const [x, h, k] of [[112, 80, 0], [148, 110, 1], [184, 62, 2], [214, 40, 0], [560, 54, 1], [594, 96, 2], [632, 120, 0], [664, 70, 1]]) cristal(c, x, 174, h, [VIOLET, EAU, P.rose][k], ['#dcc4f6', '#a6e0ea', '#ffd3da'][k]);
  },
  (c) => { // ruche
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) for (const b of [86, 520]) { const px = b + 12 + x * 29 + (y % 2) * 14, py = 18 + y * 25; if (px > b + 158) continue; peindre(c, alveole(px, py, 15), (x * 3 + y * 5) % 4 ? P.miel : P.mielFonce, '#a8702c', 2.5); }
    for (const [x, h] of [[270, 30], [300, 46], [470, 38], [498, 22]]) { remplir(c, lisse([[x - 9, 0, 1], [x - 5, h], [x, h + 9], [x + 5, h], [x + 9, 0, 1]]), P.miel); remplir(c, rond(x - 2, h, 1.6, 5), P.creme); }
    for (const x of [124, 634]) { ombrer(c, lisse([[x - 22, 140, 1], [x + 22, 140, 1], [x + 20, 170], [x - 20, 170]]), P.mielFonce, () => {}); boite(c, x - 25, 132, 50, 10, 4, P.creme); }
  },
  (c) => { // thé
    for (let i = 0; i < 12; i++) peindre(c, lisse([[84 + i * 51, 8 + Math.sin(i) * 4, 1], [118 + i * 51, 8 + Math.sin(i) * 4, 1], [101 + i * 51, 32 + Math.sin(i) * 4, 1]]), [P.rose, P.creme, P.canardPale, P.miel][i % 4], P.encre, 2.2);
    for (const [x, k] of [[150, P.rose], [610, P.canard]]) { peindre(c, lisse([[x - 12, 174, 1], [x - 5, 130], [x + 5, 130], [x + 12, 174, 1]]), P.bois); peindre(c, rond(x, 128, 62, 10), P.creme); ombrer(c, lisse([[x - 62, 128, 1], [x + 62, 128, 1], [x + 54, 146], [x + 30, 140], [x, 150], [x - 30, 140], [x - 54, 146]]), k, () => {}); tasse(c, x - 34, 126, 0.95, P.creme); tasse(c, x + 30, 126, 0.95, P.miel); }
    boite(c, 138, 116, 26, 8, 3, P.argent); for (const [y, l] of [[106, 22], [94, 16]]) boite(c, 151 - l / 2, y, l, 12, 3, y > 100 ? P.rose : P.creme); remplir(c, rond(151, 91, 4), '#b04a5e');
    peindre(c, rond(608, 110, 14, 12), P.canardPale); ligne(c, [[621, 108], [632, 98]], P.encre, 6); ligne(c, [[621, 108], [632, 98]], P.canardPale, 3); remplir(c, rond(608, 97, 3.5), P.encre);
  },
  (c) => { // rêves
    for (const [x, l, k] of [[250, 34, P.miel], [300, 56, P.creme], [460, 48, P.rose], [510, 28, P.miel]]) { ligne(c, [[x, 0], [x, l]], P.encre, 2); etoile(c, x, l + 9, 9, k, 0.1, 2.4); }
    boite(c, 86, 84, 12, 90, 4, P.bois); boite(c, 232, 112, 12, 62, 4, P.bois); boite(c, 92, 138, 146, 22, 5, P.bois);
    peindre(c, rond(124, 128, 26, 14), P.creme); ombrer(c, lisse([[130, 120, 1], [200, 116], [236, 124, 1], [238, 154, 1], [128, 154, 1]]), P.canard, () => { for (const [x, y] of [[156, 136], [186, 142], [214, 134], [172, 150]]) etoile(c, x, y, 4.5, P.miel, 0.2, 0); });
    ligne(c, [[630, 174], [630, 96]], P.encre, 8); ligne(c, [[630, 174], [630, 96]], P.bois, 4); halo(c, 1, 'rgba(0,0,0,0)'); const g = c.createRadialGradient(630, 96, 4, 630, 96, 74); g.addColorStop(0, 'rgba(255,231,160,0.75)'); g.addColorStop(1, 'rgba(255,231,160,0)'); c.fillStyle = g; c.fillRect(556, 22, 148, 148); peindre(c, lisse([[612, 70, 1], [648, 70, 1], [662, 104, 1], [598, 104, 1]]), P.miel);
    for (const [x, k] of [[560, P.rose], [586, P.lueur]]) peindre(c, lisse([[x - 20, 172], [x - 18, 156], [x, 150], [x + 18, 156], [x + 20, 172]]), k);
  },
];

const visage = (c, y = 0, e = 4) => { for (const k of [-1, 1]) remplir(c, rond(k * e, y, 1.6, 2.2), P.encre); };
export const OBJETS_SUITE = {
  biscuit: (c) => { halo(c, 28, 'rgba(255,220,150,0.8)'); etoile(c, 0, 0, 15, '#e8b06c', 0.1); for (const [x, y] of [[-6, -5], [6, -3], [-1, 7], [0, -9]]) remplir(c, rond(x, y, 1.8), P.boisFonce); visage(c, 1); },
  note: (c) => { halo(c, 30, 'rgba(214,176,240,0.95)'); const t = [[-5, 9], [-5, -13], [10, -16], [10, 6]]; ligne(c, t.slice(0, 3).map((p) => [...p, 1]), P.encre, 7); ligne(c, t.slice(2).map((p) => [...p, 1]), P.encre, 7); ligne(c, t.slice(0, 3).map((p) => [...p, 1]), VIOLET, 3.4); ligne(c, t.slice(2).map((p) => [...p, 1]), VIOLET, 3.4); peindre(c, rond(-9, 9, 7, 5.6, -0.3), VIOLET); peindre(c, rond(6, 6, 7, 5.6, -0.3), VIOLET); },
  pelote: (c) => { halo(c, 28, 'rgba(255,200,200,0.8)'); ligne(c, [[10, 10], [18, 14], [22, 8]], P.encre, 4.5); pelote(c, 0, 0, 14, P.rose); ligne(c, [[10, 10], [18, 14], [22, 8]], P.rose, 2.2); visage(c, 2); },
  poisson: (c) => { halo(c, 30, 'rgba(160,230,240,0.9)'); peindre(c, lisse([[10, 0, 1], [21, -10, 1], [19, 0], [21, 10, 1]]), P.miel); ombrer(c, rond(-2, 0, 15, 12), P.miel, () => remplir(c, rond(-2, 9, 14, 7), P.creme)); remplir(c, rond(-9, -2, 2.2, 3), P.encre); remplir(c, rond(-5, 4, 2.6, 1.6), P.rose); },
  cristal: (c) => { halo(c, 32, 'rgba(214,180,255,1)'); cristal(c, -7, 15, 22, EAU, '#a6e0ea'); cristal(c, 5, 16, 33, VIOLET, '#dcc4f6'); },
  goutte: (c) => { halo(c, 28, 'rgba(255,210,110,0.9)'); ombrer(c, lisse([[0, -18, 1], [12, 3], [0, 15], [-12, 3]]), P.miel, () => remplir(c, rond(4, 12, 11, 7), P.mielFonce)); remplir(c, rond(-5, -1, 2, 4, 0.4), '#ffffff'); visage(c, 5); },
  tasse: (c) => { halo(c, 28, 'rgba(255,243,220,0.85)'); for (const x of [-5, 4]) ligne(c, [[x, -11], [x + 3, -15], [x, -19]], '#ffffff', 2.4); c.translate(-2, 13); tasse(c, 0, 0, 1.25, P.canardPale); visage(c, -9, 5); },
  reve: (c) => { halo(c, 32, 'rgba(190,190,255,0.95)'); peindre(c, lisse([[6, -15, 1], [-9, -10], [-13, 3], [-4, 14], [11, 11, 1], [0, 5], [-2, -6]]), P.creme); etoile(c, 10, -3, 5.5, P.miel, 0.2, 2); remplir(c, rond(-7, 1, 1.5, 2), P.encre); },
};

export const AIDES_SUITE = [
  (c) => { c.rotate(-0.5); boite(c, -30, -4, 60, 8, 4, P.bois); boite(c, -20, -11, 40, 22, 8, '#e8b06c'); frimousse(c, 0, -2); }, // rouleau
  (c) => { peindre(c, rond(0, -21, 5), null, P.encre, 3); ombrer(c, lisse([[0, -20], [-13, -10], [-15, 8], [-21, 15, 1], [21, 15, 1], [15, 8], [13, -10]]), P.miel, () => {}); peindre(c, rond(0, 18, 5), P.mielFonce); frimousse(c, 0, 1); }, // clochette
  (c) => { boite(c, -17, -22, 34, 8, 4, P.bois); boite(c, -17, 16, 34, 8, 4, P.bois); boite(c, -13, -15, 26, 31, 4, P.rose); for (const y of [-10, 12]) ligne(c, [[-12, y], [12, y + 1]], '#b04a5e', 1.8); frimousse(c, 0, -2); }, // bobine
  (c) => { c.rotate(0.35); ligne(c, [[0, 8], [0, 32]], P.encre, 8); ligne(c, [[0, 8], [0, 32]], P.bois, 4); c.globalAlpha = 0.75; peindre(c, rond(0, -8, 17, 18), VERRE); c.globalAlpha = 1; peindre(c, rond(0, -8, 17, 18), null, P.encre, 6); peindre(c, rond(0, -8, 17, 18), null, P.canard, 3); frimousse(c, 0, -10); }, // épuisette
  (c) => { c.rotate(0.3); ligne(c, [[0, -12], [0, 28]], P.encre, 9); ligne(c, [[0, -12], [0, 28]], P.bois, 4.5); peindre(c, lisse([[-27, -4, 1], [-12, -20], [12, -20], [27, -4, 1], [10, -8], [-10, -8]]), P.argent); frimousse(c, 0, -13, 0.8); }, // pioche
  (c) => { for (const k of [-1, 1]) { c.globalAlpha = 0.85; peindre(c, rond(k * 13, -14, 8, 13, k * 0.6), '#ffffff'); c.globalAlpha = 1; ligne(c, [[k * 4, -14], [k * 7, -23]], P.encre, 2.4); } ombrer(c, rond(0, 2, 17, 15), P.miel, () => { c.fillStyle = P.encre; c.fillRect(-20, 8, 40, 4); c.fillRect(-20, 15, 40, 4); }); frimousse(c, 0, -2); }, // abeille
  (c) => { peindre(c, rond(18, 2, 8, 9), null, P.encre, 7); peindre(c, rond(18, 2, 8, 9), null, P.rose, 3); peindre(c, lisse([[-14, 8, 1], [-22, -2], [-28, -11, 1], [-22, -12, 1], [-13, -5, 1]]), P.rose); peindre(c, rond(0, 2, 18, 16), P.rose); boite(c, -10, -17, 20, 6, 3, P.creme); peindre(c, rond(0, -20, 3.5), P.miel); frimousse(c, 0, 0); }, // théière
  (c) => { halo(c, 34, 'rgba(255,243,220,0.7)'); peindre(c, lisse([[-26, -15, 1], [0, -12], [26, -15, 1], [23, 2], [26, 17, 1], [0, 14], [-26, 17, 1], [-23, 2]]), P.creme); for (const k of [-1, 1]) { ligne(c, [[k * 7 - 4, 0], [k * 7, 3], [k * 7 + 4, 0]], P.encre, 2.2); remplir(c, rond(k * 14, 5, 3, 2), P.rose); } ligne(c, [[-3, 6], [0, 8], [3, 6]], P.encre, 2); }, // oreiller
];

// ---------- Habitants de la forêt (tête, rayon ~24) ----------
const yeux = (c, y, e, r = 3.4) => { for (const k of [-1, 1]) { remplir(c, rond(k * e, y, r, r * 1.25), P.encre); remplir(c, rond(k * e - 1, y - 1.6, r * 0.38), '#ffffff'); c.globalAlpha = 0.7; remplir(c, rond(k * (e + 5), y + 7, 3.6, 2.2), P.rose); c.globalAlpha = 1; } };
const nez = (c, y, k = P.encre) => { remplir(c, rond(0, y, 2.6, 1.9), k); ligne(c, [[-4, y + 4], [0, y + 6], [4, y + 4]], P.encre, 1.9); };
const TETES = [
  (c) => { for (const k of [-1, 1]) peindre(c, lisse([[k * 8, -14, 1], [k * 19, -28, 1], [k * 21, -8, 1]]), '#c9743c'); peindre(c, rond(0, 2, 22, 19), '#c9743c'); remplir(c, rond(0, 10, 12, 9), P.creme); yeux(c, 0, 9); nez(c, 8); }, // écureuil
  (c) => { for (const k of [-1, 1]) { peindre(c, lisse([[k * 5, -15, 1], [k * 19, -27, 1], [k * 21, -6, 1]]), '#3c3650'); remplir(c, lisse([[k * 10, -15, 1], [k * 17, -22, 1], [k * 18, -9, 1]]), P.rose); } peindre(c, rond(0, 2, 22, 18), '#3c3650'); for (const k of [-1, 1]) { remplir(c, rond(k * 9, 0, 5.2, 6), P.miel); remplir(c, rond(k * 9, 0, 1.9, 4.8), P.encre); } remplir(c, rond(0, 8, 2.6, 1.9), P.rose); ligne(c, [[-4, 12], [0, 14], [4, 12]], P.creme, 1.7); for (const k of [-1, 1]) ligne(c, [[k * 14, 9], [k * 25, 7]], P.creme, 1.5); }, // chat noir
  (c) => { for (const k of [-1, 1]) peindre(c, rond(k * 11, -14, 9), '#7cc07a'); peindre(c, rond(0, 3, 23, 17), '#7cc07a'); for (const k of [-1, 1]) { remplir(c, rond(k * 11, -14, 5.4), '#ffffff'); remplir(c, rond(k * 10, -14, 3, 3.8), P.encre); remplir(c, rond(k * 16, 7, 3.8, 2.3), P.rose); } ligne(c, [[-11, 7], [0, 13], [11, 7]], P.encre, 2.4); }, // grenouille
  (c) => { const p = []; for (let i = 0; i <= 22; i++) { const a = Math.PI * (0.92 + (i / 22) * 1.16), r = i % 2 ? 22 : 29; p.push([Math.cos(a) * r, Math.sin(a) * r + 3, 1]); } peindre(c, lisse([...p, [17, 18], [-17, 18]]), P.boisFonce); peindre(c, lisse([[-17, -2], [0, -9], [17, -2], [16, 14], [0, 20], [-16, 14]]), '#e8c49a'); yeux(c, 3, 8); nez(c, 10); }, // hérisson
  (c) => { for (const k of [-1, 1]) { peindre(c, rond(k * 9, -20, 6, 15, k * 0.16), '#fffaf0'); remplir(c, rond(k * 9, -19, 2.8, 10, k * 0.16), P.rose); } peindre(c, rond(0, 4, 21, 18), '#fffaf0'); yeux(c, 2, 9); nez(c, 10, P.rose); }, // lapin
  (c) => { for (const k of [-1, 1]) peindre(c, lisse([[k * 6, -16, 1], [k * 19, -25, 1], [k * 20, -8, 1]]), '#9a7cb0'); peindre(c, rond(0, 2, 22, 20), '#9a7cb0'); for (const k of [-1, 1]) { peindre(c, rond(k * 8.5, 0, 9), P.creme, P.encre, 2.2); remplir(c, rond(k * 7.5, 0, 4, 4.8), P.encre); remplir(c, rond(k * 7.5 - 1.2, -1.8, 1.4), '#ffffff'); } peindre(c, lisse([[-4, 7, 1], [4, 7, 1], [0, 14, 1]]), P.miel, P.encre, 2); }, // chouette
];
export const imageTete = (i) => image(64, 64, (c) => { c.translate(32, 35); TETES[i](c); }, 2);
