// « Pipou est coincé ! » : un sauvetage à travers une porte, sur le moteur pointclic.js. Partie gardée dans vus.enferme.
import { P, dessinerPipoute, dessinerLoup } from './personnages.js';
import { image } from './decor.js';
import { son } from './sons.js';
import { rond, lisse, peindre, remplir, ombrer, ligne, etoile, carre, ecrire, lueur, sur, img } from './jeux-outils.js';
import { loulou } from './loulous.js';
import { pointClic } from './pointclic.js';
import { mur, sol, porteD, SOL, H, K, coeur } from './enquete-decors.js';
import { LIEUX, OBJETS, CONSEILS, INTRO, REFUS, BAVARDAGES, AIDES, CODE_BON, CODE_FAUX, EAU_BONNE, FIN } from './enferme-histoire.js';

const FIL = ['#f7bb4f', '#4fa864', '#e0444c', '#4f8ad0']; // l'ordre des chaussettes est le code
const chaussette = (c, x, y, k, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); ombrer(c, lisse([[-11, 0, 1], [11, 0, 1], [11, 34], [26, 44], [24, 58], [2, 58], [-10, 48]]), k, () => { for (const q of [8, 20]) ligne(c, [[-14, q], [14, q]], P.creme, 5); }, 3.5); c.restore(); };
const tabouret = (c, x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); for (const d of [-1, 1]) { ligne(c, [[d * 16, -34], [d * 24, 0]], P.encre, 11); ligne(c, [[d * 16, -34], [d * 24, 0]], P.bois, 6); } carre(c, -30, -46, 60, 15, 7, '#e0566e', P.encre, 4); c.restore(); };
const SAC = {
  biscuit: (c) => { peindre(c, rond(0, 0, 19), '#e0a860', P.encre, 3.5); for (const [x, y] of [[-8, -6], [5, -9], [9, 4], [-3, 8], [-10, 5]]) remplir(c, rond(x, y, 3), '#7c4a2c'); },
  savon: (c) => { ombrer(c, rond(0, 3, 21, 14, -0.2), '#f0a0c0', () => remplir(c, rond(4, 12, 20, 8), '#d87ca4'), 3.5); for (const [x, y, r] of [[-12, -12, 6], [2, -17, 4], [14, -11, 7]]) peindre(c, rond(x, y, r), '#e8f8ff', '#8cb8cc', 2); },
  tournevis: (c) => { c.rotate(0.6); ligne(c, [[0, -2], [0, 23]], P.encre, 8); ligne(c, [[0, -2], [0, 23]], P.argent, 4); carre(c, -7, -24, 14, 24, 6, '#e0444c', P.encre, 3.5); },
  tabouret: (c) => tabouret(c, 0, 21, 0.85),
};
const imageSac = (id) => img(`sacE${id}`, () => image(60, 60, (c) => { c.translate(30, 30); SAC[id](c); }, 3));
const mousse = (c, l) => { for (const [x, y, r] of l) peindre(c, rond(x, y, r), null, '#a8ccdc', 5); for (const [x, y, r] of l) remplir(c, rond(x, y, r), '#ffffff'); for (const [x, y, r] of l) remplir(c, rond(x - r * 0.3, y - r * 0.3, r * 0.28), '#dff2fc'); };
const tuyau = (c, pts, k = '#b0b8c8') => { ligne(c, pts, P.encre, 22); ligne(c, pts, k, 14); };
const FIXES = {
  couloir(c) {
    mur(c, '#d8b490', () => { for (let i = 0; i < 16; i++) { ligne(c, [[i * 64, 78], [i * 64, 300]], '#cca67e', 12); } remplir(c, lisse([[-10, 310, 1], [970, 310, 1], [970, SOL, 1], [-10, SOL, 1]]), '#a8704c'); ligne(c, [[-10, 310], [970, 310]], P.encre, 5); }); sol(c, '#8a5a3c', '#784a30'); porteD(c, 18); porteD(c, 858);
    carre(c, 408, 130, 156, 278, 14, '#5c3624', P.encre, 6); carre(c, 424, 146, 124, 262, 8, '#5fa89c', P.encre, 5); for (const y of [262]) carre(c, 440, y, 92, 88, 6, 'rgba(0,0,0,0.12)', null); peindre(c, rond(532, 286, 9), '#3a2430', P.encre, 3); carre(c, 436, 102, 100, 24, 6, P.creme, P.encre, 3.5); ecrire(c, 'BAIN', 486, 115, 15, P.encre); remplir(c, lisse([[426, 396, 1], [546, 396, 1], [546, 406, 1], [426, 406, 1]]), '#2c1c24');
    c.save(); c.translate(248, 182); c.rotate(-0.04); carre(c, -60, -54, 120, 108, 5, P.miel, P.encre, 4.5); carre(c, -48, -42, 96, 84, 3, '#9cd8ec', P.encre, 3); remplir(c, lisse([[-48, 14, 1], [48, 14, 1], [48, 42, 1], [-48, 42, 1]]), '#f2d890'); c.save(); c.beginPath(); c.rect(-48, -42, 96, 84); c.clip(); dessinerPipoute(c, -20, 38, 0.2, 1, 'salut', { sansOmbre: true }); c.globalAlpha = 0.35; for (const d of [0, 7, 14]) dessinerLoup(c, 18 + d, 38, 0.32, 1, 'joie', { sansOmbre: true }); c.restore(); c.restore();
    ombrer(c, lisse([[748, 350, 1], [812, 350, 1], [802, 408, 1], [758, 408, 1]]), '#e0566e', () => {}, 5); for (const [a, l] of [[-2.2, 70], [-1.8, 90], [-1.35, 92], [-0.9, 72], [-2.6, 46], [-0.5, 48]]) { c.save(); c.translate(780, 350); c.rotate(a); ombrer(c, lisse([[0, 0, 1], [l * 0.5, -13], [l, 0, 1], [l * 0.5, 13]]), '#4fa864', () => ligne(c, [[0, 0], [l, 0]], '#3a8450', 3), 4); c.restore(); } peindre(c, rond(480, 436, 210, 16), '#b8505c', P.encre, 3.5);
  },
  buanderie(c) {
    mur(c, '#a8c8d8', () => { for (let y = 0; y < 6; y++) for (let x = 0; x < 16; x++) carre(c, x * 62 + 2, 82 + y * 54, 58, 50, 4, (x + y) % 2 ? '#b4d4e2' : '#bcdce8', null); }); sol(c, '#c8b8a0', '#b4a48c'); porteD(c, 858);
    carre(c, 112, 264, 146, 144, 12, '#f4f4f0', P.encre, 5); carre(c, 112, 264, 146, 30, 10, '#dcdcd8', P.encre, 4); for (const x of [206, 232]) peindre(c, rond(x, 279, 7), '#8b90a0', P.encre, 2.5); peindre(c, rond(185, 350, 46), '#8b90a0', P.encre, 5); ombrer(c, lisse([[150, 264, 1], [156, 224], [186, 214], [216, 226], [222, 264, 1]]), '#b592dc', () => {}, 4.5);
    for (const x of [206, 540]) peindre(c, rond(x, 124, 7), P.bois, P.encre, 3); ligne(c, [[206, 124], [373, 140], [540, 124]], P.encre, 3.5);
    carre(c, 344, 296, 166, 112, 8, '#c88a5c', P.encre, 5); for (const y of [308, 358]) { carre(c, 358, y, 138, 40, 5, '#d89c6c', P.encre, 3.5); peindre(c, rond(427, y + 20, 6), P.miel, P.encre, 3); } carre(c, 366, 262, 44, 34, 4, '#7fb8d8', P.encre, 3.5); ecrire(c, 'PROPRE', 388, 280, 10, P.encre); carre(c, 436, 252, 34, 44, 6, '#f0909c', P.encre, 3.5);
    tuyau(c, [[560, 232], [620, 232], [620, 290], [690, 290], [690, 240], [770, 240]]); tuyau(c, [[590, 404], [590, 340], [740, 340], [740, 404]]); tuyau(c, [[690, 290], [690, 340]]); for (const [x, y] of [[620, 232], [690, 290], [590, 340], [740, 340]]) peindre(c, rond(x, y, 14), '#8b90a0', P.encre, 4); peindre(c, rond(655, 290, 19), '#e0444c', P.encre, 4); peindre(c, rond(655, 290, 8), '#a82c38', P.encre, 3);
  },
  chambre(c) {
    mur(c, '#54487c', () => { for (let i = 0; i < 40; i++) peindre(c, rond((i * 151) % 960, 96 + (i * 71) % 290, 3 + (i % 3)), '#645890', null); }); sol(c, '#a0704c', '#8c5e3e'); porteD(c, 18); peindre(c, rond(420, 434, 220, 18), '#4f9a94', P.encre, 3.5);
    carre(c, 196, 216, 300, 130, 24, '#8a5230', P.encre, 5); for (const x of [222, 354]) ombrer(c, lisse([[x, 300], [x + 8, 270], [x + 60, 264], [x + 112, 272], [x + 116, 302]]), '#ffffff', () => {}, 4); ombrer(c, lisse([[190, 404, 1], [194, 310], [346, 294], [498, 310], [502, 404, 1]]), '#07807e', () => { for (let i = 0; i < 12; i++) etoile(c, 216 + (i % 6) * 52, 334 + (i > 5) * 40, 8, P.miel, i, 0); }, 5); for (let i = 0; i < 12; i++) ligne(c, [[370 + (i * 37) % 110, 284 + (i * 13) % 22], [378 + (i * 37) % 110, 278 + (i * 13) % 22]], '#c8642c', 2.4);
    carre(c, 512, 308, 88, 98, 7, '#b4764a', P.encre, 5); carre(c, 522, 330, 68, 30, 5, '#c88a5c', P.encre, 3.5); peindre(c, rond(556, 345, 5), P.miel, P.encre, 2.5); ligne(c, [[534, 306], [534, 286]], P.encre, 6); ombrer(c, lisse([[514, 286, 1], [522, 258, 1], [546, 258, 1], [554, 286, 1]]), '#ffe9a8', () => {}, 4);
    carre(c, 618, 116, 130, 142, 12, '#8a5230', P.encre, 5); carre(c, 630, 128, 106, 118, 6, '#141c40', P.encre, 3); peindre(c, rond(684, 182, 24), P.creme, P.encre, 3); for (const d of [-1, 1]) ligne(c, [[684 + d * 8 - 3, 178], [684 + d * 8 + 3, 178]], P.encre, 3); peindre(c, rond(684, 190, 4), P.encre, null); for (let i = 0; i < 8; i++) remplir(c, rond(638 + (i * 41) % 90, 136 + (i * 29) % 100, 1.6), P.creme);
    carre(c, 790, 146, 140, 262, 10, '#a8683c', P.encre, 5); for (const x of [802, 864]) carre(c, x, 160, 54, 226, 6, '#b87c4c', P.encre, 3.5); for (const x of [848, 872]) peindre(c, rond(x, 276, 5), P.miel, P.encre, 2.5); ombrer(c, lisse([[796, 408], [812, 392], [850, 396], [868, 408]]), '#e0566e', () => {}, 4);
  },
  bain(c) {
    mur(c, '#5c8ca4', () => { for (let y = 0; y < 6; y++) for (let x = 0; x < 16; x++) carre(c, x * 62 + 2, 82 + y * 54, 58, 50, 4, (x + y) % 2 ? '#6496ae' : '#6c9eb4', null); }); sol(c, '#d8c0a4', '#c4ac90'); carre(c, 396, 104, 170, 120, 40, '#e8c060', P.encre, 5); carre(c, 410, 118, 142, 92, 30, '#24305c', P.encre, 3.5); peindre(c, rond(510, 154, 18), P.creme, P.encre, 2.5); for (let i = 0; i < 9; i++) remplir(c, rond(426 + (i * 43) % 112, 132 + (i * 31) % 66, 1.8), P.creme);
    carre(c, 60, 250, 130, 18, 6, P.bois, P.encre, 4); for (const [x, k] of [[76, 0], [106, 2], [136, 3]]) { carre(c, x, 216, 24, 34, 6, K[k], P.encre, 3.5); } carre(c, 832, 150, 24, 90, 6, '#f0909c', P.encre, 4); carre(c, 866, 150, 24, 76, 6, '#7fb8d8', P.encre, 4); ligne(c, [[816, 150], [906, 150]], P.encre, 8);
  },
};
/** La baignoire, les bougies et les pétales. Dessinée devant Pipou. */
const BULLES = Array.from({ length: 26 }, (_, i) => [336 + i * 11.6, 330 - Math.sin((i / 25) * Math.PI) * 26 - (i * 7) % 13, 17 + (i * 5) % 12]);
function baignoire(c, t) {
  mousse(c, BULLES); for (const x of [366, 594]) peindre(c, rond(x, 440, 17, 14), P.miel, P.encre, 4.5); ombrer(c, lisse([[318, 338, 1], [642, 338, 1], [622, 406], [566, 436], [394, 436], [338, 406]]), '#fff6e8', () => remplir(c, lisse([[330, 420], [630, 400], [630, 450], [330, 450]]), '#e8d8c0'), 6); carre(c, 304, 324, 352, 24, 12, '#ffffff', P.encre, 5); coeur(c, 480, 390, 2.2);
  for (const [x, y, h] of [[232, 448, 34], [262, 450, 24], [690, 448, 30], [718, 450, 40]]) { lueur(c, x, y - h - 10, 60, 0.7 + Math.sin(t * 6 + x) * 0.1); carre(c, x - 9, y - h, 18, h, 4, '#fff0d0', P.encre, 3.5); peindre(c, lisse([[x - 5, y - h - 4], [x + Math.sin(t * 7 + x) * 2, y - h - 20, 1], [x + 5, y - h - 4], [x, y - h]]), '#ffb03a', P.encre, 2); }
  for (let i = 0; i < 14; i++) { const k = (t * 0.09 + i / 14) % 1; c.globalAlpha = Math.min(1, (1 - k) * 4); peindre(c, rond(220 + (i * 89) % 520 + Math.sin(t + i) * 12, 90 + k * 350, 7, 4.5, i + t * 0.6), '#f0707c', '#b8404c', 1.5); } c.globalAlpha = 1;
}
function lieu(c, l, f, t) {
  const im = img(`lieuE${l}`, () => image(960, H, (g) => FIXES[l](g), 1.5)); c.drawImage(im.c, 0, 0, 960, H); c.fillStyle = 'rgba(30,20,44,0.66)'; c.fillRect(0, 0, 960, 78);
  if (l === 'couloir') {
    const oeil = Math.sin(t * 0.7) > -0.5; if (oeil) { peindre(c, rond(532, 286, 6), '#ffffff', null); remplir(c, rond(532 + Math.sin(t) * 2, 286, 3.4), '#3d9be0'); }
    carre(c, 566, 226, 80, 92, 8, '#f7bb4f', P.encre, 4.5); ecrire(c, 'SÉQURITÉ', 606, 242, 12, P.encre); if (f.boitier) ecrire(c, 'OFF', 606, 280, 22, '#3f8a5c'); else if (f.visse) FIL.forEach((_, i) => peindre(c, rond(588 + (i % 2) * 36, 266 + (i >> 1) * 30, 11), ['#4f8ad0', '#f7bb4f', '#e0444c', '#4fa864'][i], P.encre, 3)); else { for (const [x, y] of [[574, 254], [638, 254], [574, 310], [638, 310]]) { peindre(c, rond(x, y, 4), P.argent, P.encre, 2); ligne(c, [[x - 2, y], [x + 2, y]], P.encre, 1.5); } peindre(c, rond(606, 282, 14), Math.sin(t * 5) > 0 ? '#ff6a5c' : '#8a2c34', P.encre, 3.5); }
    if (f.tirer) { carre(c, 442, 178, 88, 36, 5, P.creme, P.encre, 3.5); ecrire(c, 'TIRER', 486, 197, 21, '#c8323c'); } else { for (const x of [452, 520]) peindre(c, rond(x, 166, 5), P.miel, P.encre, 2.5); ombrer(c, lisse([[444, 166, 1], [528, 166, 1], [530, 246, 1], [442, 244, 1]]), f.eau ? '#c86c84' : '#f0909c', () => { for (const y of [226, 236]) ligne(c, [[440, y], [532, y]], P.creme, 4); }, 4.5); if (f.eau) for (let i = 0; i < 4; i++) remplir(c, rond(454 + i * 22, 250 + ((t * 60 + i * 31) % 110), 2.6, 4.5), '#8cd0f0'); }
    const g = Math.abs(Math.sin(t * 1.4)) * 8; if (!(f.boitier && !f.eau)) { peindre(c, rond(466 + Math.sin(t * 0.8) * 8, 408 - g * 0.3, 13, 8), '#e08a4c', P.encre, 3.5); for (const d of [-5, 0, 5]) ligne(c, [[466 + Math.sin(t * 0.8) * 8 + d, 411], [466 + Math.sin(t * 0.8) * 8 + d, 414]], P.encre, 2); } else mousse(c, Array.from({ length: 11 }, (_, i) => [432 + i * 11, 408 + Math.sin(i * 2 + t) * 3, 10 + (i * 5) % 9 + g * 0.3]));
  }
  if (l === 'buanderie') { c.save(); c.beginPath(); c.arc(185, 350, 36, 0, 7); c.clip(); c.fillStyle = '#5cacd0'; c.fillRect(140, 310, 90, 90); c.translate(185, 350); c.rotate(t * 2.4); chaussette(c, -6, -26, '#e0566e'); c.restore(); c.lineWidth = 4; c.strokeStyle = P.encre; c.stroke(rond(185, 350, 36)); FIL.forEach((k, i) => { const x = 250 + i * 78; ligne(c, [[x, 120], [x, 136]], P.miel, 6); chaussette(c, x, 134, k, Math.sin(t * 1.3 + i) * 0.07); }); if (f.tournevis) { carre(c, 352, 312, 150, 44, 5, '#d89c6c', P.encre, 4); peindre(c, rond(427, 336, 6), P.miel, P.encre, 3); } if (!f.eau) for (let i = 0; i < 3; i++) remplir(c, rond(620 + i * 35, 306 + ((t * 70 + i * 40) % 96), 3, 5), '#4f9ad0'); }
  if (l === 'chambre' && !f.tabouret) tabouret(c, 730, 404, 1.4);
  if (l === 'bain') { for (let i = 0; i < 4; i++) { const k = (t * 0.18 + i / 4) % 1; c.globalAlpha = Math.sin(k * Math.PI) * 0.4; ligne(c, [[380 + i * 66, 300 - k * 120], [390 + i * 66, 280 - k * 120], [380 + i * 66, 260 - k * 120]], '#ffffff', 8); } c.globalAlpha = 1; }
}
const loupBain = (c, x, y, s, t) => { dessinerLoup(c, x, y - 108, s * 1.2, t, 'joie', { sansQueue: true, sansOmbre: true }); const r = -Math.abs(Math.sin(t * 5.5)) * 13 * s * 1.2; mousse(c, [[x - 18, y - 248 + r, 11], [x, y - 256 + r, 14], [x + 18, y - 248 + r, 11]]); };

// ---------- Énigmes ----------
const COULEURS = ['#4f8ad0', '#f7bb4f', '#e0444c', '#4fa864'], ORDRE = [1, 3, 2, 0], TOUCHE = (i) => ({ x: 356 + (i % 2) * 130, y: 160 + (i >> 1) * 124, w: 118, h: 112 });
const code = {
  debut(s) { s.suite4 = []; },
  touche(s, p, o, jeu) {
    const i = COULEURS.findIndex((_, k) => sur(p, TOUCHE(k))); if (i < 0) return; s.suite4.push(i); son.note(i * 2 + 1); if (s.suite4.length < 4) return;
    s.ouvre = ''; if (s.suite4.every((q, k) => q === ORDRE[k])) { s.e.f.boitier = 1; son.palier(); o.eclat(480, 280, 30); jeu.dire(s, CODE_BON); } else { son.refus(); jeu.dire(s, CODE_FAUX[s.rate++ % CODE_FAUX.length], 'code'); } s.suite4 = [];
  },
  dessin(c, s) { carre(c, 316, 134, 328, 292, 26, '#f7bb4f', P.encre, 7); COULEURS.forEach((k, i) => { const b = TOUCHE(i); carre(c, b.x, b.y, b.w, b.h, 24, k, P.encre, 6); c.globalAlpha = 0.3; carre(c, b.x + 14, b.y + 12, b.w - 50, 16, 8, '#ffffff', null); c.globalAlpha = 1; }); for (let i = 0; i < 4; i++) peindre(c, rond(426 + i * 36, 116, 11), s.suite4[i] === undefined ? '#4a3a5c' : COULEURS[s.suite4[i]], P.creme, 3); ecrire(c, 'Le code : quatre couleurs, dans l\'ordre des chaussettes.', 480, 92, 17); },
};
// Tuyaux : « C » coude, « D » droit. tour : quarts de tour. Un coude à 0 relie la droite et le bas.
const CASE = (i, j) => ({ x: 248 + i * 116, y: 150 + j * 132, w: 112, h: 112 }), GRILLE = [['D', 'C', 'D', 'C'], ['C', 'C', 'D', 'C']];
const sorties = (q, r) => (q === 'D' ? [r % 2, (r % 2) + 2] : [r % 4, (r + 1) % 4]), PAS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // 0 droite, 1 bas, 2 gauche, 3 haut
/** Les cases où l'eau passe, depuis la gauche de la première rangée ; true à la fin si elle ressort à droite. */
export function couler(tours) { const vu = []; let i = 0, j = 0, d = 0; while (i >= 0 && i < 4 && j >= 0 && j < 2) { const e = sorties(GRILLE[j][i], tours[j * 4 + i]), k = e.indexOf((d + 2) % 4); if (k < 0 || vu.includes(j * 4 + i)) return [vu, false]; vu.push(j * 4 + i); d = e[1 - k]; i += PAS[d][0]; j += PAS[d][1]; } return [vu, i === 4 && j === 0]; }
const tuyaux = {
  touche(s, p, o, jeu) { for (let k = 0; k < 8; k++) if (sur(p, CASE(k % 4, k >> 2))) { s.tours[k] = (s.tours[k] + 1) % 4; son.note(k); if (couler(s.tours)[1]) { s.ouvre = ''; s.e.f.eau = 1; son.palier(); son.filante(); o.eclat(700, 200, 30); jeu.dire(s, EAU_BONNE); } return; } },
  dessin(c, s, t) {
    const [plein] = couler(s.tours), bleu = '#6cc4f0'; tuyau(c, [[170, 206], [250, 206]], bleu); tuyau(c, [[710, 206], [790, 206]]); ecrire(c, 'Eau', 144, 206, 18, bleu); ecrire(c, 'Égout', 826, 206, 18);
    for (let k = 0; k < 8; k++) { const b = CASE(k % 4, k >> 2), x = b.x + 56, y = b.y + 56, q = GRILLE[k >> 2][k % 4], a = plein.includes(k) ? bleu : '#b0b8c8'; carre(c, b.x, b.y, b.w, b.h, 14, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.35)', 2.5); c.save(); c.translate(x, y); c.rotate(s.tours[k] * Math.PI / 2); const pts = q === 'D' ? [[-54, 0], [54, 0]] : [[54, 0], [16, 4], [4, 16], [0, 54]]; ligne(c, pts, P.encre, 30); ligne(c, pts, a, 20); c.restore(); }
    ecrire(c, 'Touche un tuyau pour le tourner. L\'eau doit aller jusqu\'à l\'égout.', 480, 112, 18);
  },
};

function dessinCarnet(c, s) {
  carre(c, 150, 96, 660, 410, 18, '#fff8e8', P.encre, 5); ecrire(c, 'Les conseils de Pipou', 480, 136, 26, '#a8404c'); ecrire(c, 'À travers la porte. Aucun n\'a jamais marché.', 480, 166, 15, '#8a5a3c');
  Object.entries(CONSEILS).forEach(([id, texte], i) => { const y = 216 + i * 50, ok = s.e.indices.includes(id); ecrire(c, String(i + 1), 196, y, 24, ok ? '#e07a3c' : '#cfc0a4'); ecrire(c, ok ? texte : 'Parle encore à la porte…', 230, y, 18, ok ? P.encre : '#a89878', 'left'); ligne(c, [[190, y + 24], [770, y + 24]], '#d8cdb4', 1.5); });
}
export const enferme = pointClic({
  cle: 'enferme', nom: 'Pipou est coincé !', energie: 1, fond: ['#4a3450', '#6a4a5c'], consigne: 'Il est enfermé dans la salle de bain. Fouille la maison.',
  lieux: LIEUX, objets: OBJETS, indices: CONSEILS, intro: INTRO, refus: REFUS, bavardages: BAVARDAGES, aides: AIDES, debut: 'couloir', sac: [],
  etat: () => ({ suite4: [], rate: 0, tours: [1, 0, 1, 2, 2, 1, 1, 0] }), enigmes: { code, tuyaux },
  suites: { ouvert: (s, o, jeu) => { s.e.lieu = 'bain'; s.e.f.eau = 1; jeu.reveler(s, o, FIN, 480); } },
  scene: { pipoute: 208, loup: 480, viggo: 770, harry: 850, voix: { loup: [480, 188] } }, classer: 'Au bain !', resolu: 'Pipou est sauvé',
  carnet: (e) => `Conseils  ${e.indices.length} / 5`, motIndice: (id, e) => `Mauvais conseil numéro ${e.indices.length}`, dessinCarnet,
  dessins: { lieu, sac: imageSac, pipoute: (c, x, y, s, t, pose, regard) => dessinerPipoute(c, x, y, s, t, pose, { regard, miroir: pose === 'marche' && regard < 0 }), loup: loupBain, garcon: (c, q, x, y, s, joie, a) => loulou(c, q, x, y, s, joie, a), devant: (c, l, f, t) => { if (l === 'bain') baignoire(c, t); } },
});
