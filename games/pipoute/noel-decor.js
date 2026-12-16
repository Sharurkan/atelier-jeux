// Le décor de Noël : 8 pièces, leurs objets, leurs aides, le chalet, le Père Noël. Dessin seulement.
// Mêmes repères que decor.js (pièce : x réel - 100, y de 0 plafond à 174 sol ; objets et aides centrés).
import { P, accessoires } from './personnages.js';
import { boite, halo, frimousse, etagere, image } from './decor.js';
import { dessinerRenne } from './betes.js';

const { rond, lisse, peindre, remplir, ombrer, ligne, etoile, bonnet, VISAGE } = accessoires;
const ROUGE = '#d23c46', ROUGE_F = '#8f1f2c', VERT = '#3f8a5c', VERT_F = '#22583f', NEIGE = '#f4f9fc', GLACE = '#b8d4e8', EPICE = '#c07a42', EPICE_F = '#8a4f2a', CHOCO = '#6a3c2a', BLEU = '#5fb2c6';
export const AMPOULES = [ROUGE, P.miel, '#7fc08a', BLEU, P.rose];
const haloA = (c, x, y, r, k) => { c.save(); c.translate(x, y); halo(c, r, k); c.restore(); };
const en = (c, x, y, s, f, a = 0) => { c.save(); c.translate(x, y); c.scale(s, s); c.rotate(a); f(c); c.restore(); };

// ---------- Formes ----------
/** Sapin décoré, pied en (0, 0), ~165 de haut. */
export function sapinDecore(c) {
  boite(c, -8, -22, 16, 24, 2, P.boisFonce);
  for (let i = 0; i < 3; i++) {
    const l = 56 - i * 13, y = -16 - i * 38;
    ombrer(c, lisse([[-l, y, 1], [-l * 0.45, y - 28], [0, y - 62, 1], [l * 0.45, y - 28], [l, y, 1], [l * 0.35, y + 6], [0, y], [-l * 0.35, y + 6]]), VERT, () => remplir(c, lisse([[6, y - 70], [l * 0.3, y - 20], [4, y + 12], [l + 20, y + 12], [l, y - 60]]), VERT_F));
    ligne(c, [[-l * 0.62, y - 14], [0, y - 7], [l * 0.62, y - 16]], P.miel, 3);
  }
  for (const [x, y, k] of [[-30, -24, 0], [2, -18, 1], [32, -26, 3], [-18, -50, 1], [17, -56, 4], [-6, -84, 3], [12, -92, 0]]) peindre(c, rond(x, y, 5.6), AMPOULES[k], P.encre, 2.2);
  haloA(c, 0, -152, 34, 'rgba(255,233,168,0.9)'); etoile(c, 0, -152, 12, P.miel, 0, 2.4);
}
/** Sucre d'orge en forme de canne, centré, ~34 de haut. */
export const canne = (c, s = 1, k = ROUGE) => {
  c.save(); c.scale(s, s); const p = [[-5, 16], [-5, -5], [-3, -13], [4, -16], [10, -11], [10, -6]];
  ligne(c, p, P.encre, 11); ligne(c, p, '#ffffff', 7);
  for (const [x, y, a] of [[-5, 11, 0.5], [-5, 3, 0.5], [-5, -5, 0.4], [-1, -14, 1.4], [8, -14, 2.6]]) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = k; c.fillRect(-3.8, -1.8, 7.6, 3.6); c.restore(); }
  c.restore();
};
/** Posé, centré sur x, bas en 0. */
export const cadeau = (c, w, h, k, ruban) => {
  boite(c, -w / 2, -h, w, h, 3, k); c.fillStyle = ruban; c.fillRect(-w * 0.09, -h, w * 0.18, h); boite(c, -w / 2 - 2, -h - 2, w + 4, h * 0.24, 2, k, P.encre, 2.6); c.fillStyle = ruban; c.fillRect(-w * 0.09, -h - 1, w * 0.18, h * 0.22);
  for (const s of [-1, 1]) peindre(c, lisse([[0, -h - 2, 1], [s * w * 0.3, -h - w * 0.36], [s * w * 0.42, -h - w * 0.08]]), ruban, P.encre, 2.4);
};
export const chaussette = (c, k) => { ombrer(c, lisse([[-9, -14, 1], [7, -14, 1], [7, 2], [17, 8], [15, 16], [0, 16], [-9, 9]]), k, () => { remplir(c, rond(14, 13, 8), '#ffffff'); remplir(c, rond(-7, 13, 6), '#ffffff'); }); boite(c, -12, -20, 22, 9, 4, '#ffffff', P.encre, 2.6); };
export const bonhommeEpice = (c) => {
  const p = lisse([[-5, -5], [-15, -8], [-18, -2], [-7, 3], [-12, 14], [-5, 17], [0, 9], [5, 17], [12, 14], [7, 3], [18, -2], [15, -8], [5, -5]]);
  peindre(c, p, EPICE, P.encre, 4); peindre(c, rond(0, -11, 9.5), EPICE); remplir(c, p, EPICE);
  for (const y of [-1, 5]) remplir(c, rond(0, y, 1.9), ROUGE);
  for (const s of [-1, 1]) { ligne(c, [[s * 12, -7], [s * 14, -2]], '#ffffff', 1.8); ligne(c, [[s * 6, 12], [s * 10, 11]], '#ffffff', 1.8); remplir(c, rond(s * 3.4, -12, 1.5, 2), P.encre); }
  ligne(c, [[-3.5, -8], [0, -6], [3.5, -8]], P.encre, 1.8);
};
const tasseChoco = (c) => { // centrée
  for (const x of [-5, 3]) ligne(c, [[x, -13], [x + 3, -17], [x, -21]], '#ffffff', 2.2);
  peindre(c, rond(13, 3, 6), null, P.encre, 7); peindre(c, rond(13, 3, 6), null, ROUGE, 3.2);
  ombrer(c, lisse([[-13, -8, 1], [11, -8, 1], [9, 11], [5, 14], [-7, 14], [-11, 11]]), ROUGE, () => { for (const x of [-8, -1, 6]) etoile(c, x, 4, 3, '#ffffff', 0.2, 0); });
  for (const [x, y, r] of [[-7, -9, 5], [1, -11, 6], [7, -9, 4.6]]) peindre(c, rond(x, y, r), '#ffffff', P.encre, 2.2);
  c.fillStyle = '#ffffff'; c.fillRect(-10, -9, 18, 3); for (const [x, y] of [[-3, -12], [4, -9]]) remplir(c, rond(x, y, 1.2), CHOCO);
};
/** Bonhomme de neige, pied en (0, 0), ~117 de haut. */
export function bonhommeNeige(c) {
  for (const s of [-1, 1]) { ligne(c, [[s * 20, -44], [s * 38, -58], [s * 44, -68]], P.encre, 5); ligne(c, [[s * 20, -44], [s * 38, -58], [s * 44, -68]], P.bois, 2.4); }
  for (const [y, r] of [[-22, 27], [-56, 20]]) ombrer(c, rond(0, y, r, r * 0.94), NEIGE, () => remplir(c, rond(r * 0.55, y + r * 0.4, r * 0.8), '#cfdfec'));
  ombrer(c, rond(0, -84, 17), NEIGE, () => remplir(c, rond(12, -76, 12), '#cfdfec'));
  ligne(c, [[-15, -71], [0, -66], [15, -71]], P.encre, 11); ligne(c, [[-15, -71], [0, -66], [15, -71]], VERT, 6.5); boite(c, 4, -70, 8, 20, 3, VERT, P.encre, 2.6);
  for (const y of [-40, -22]) remplir(c, rond(0, y, 2.8), P.encre);
  for (const s of [-1, 1]) { remplir(c, rond(s * 6, -88, 2.3, 3), P.encre); c.globalAlpha = 0.5; remplir(c, rond(s * 11, -82, 3, 2), P.rose); c.globalAlpha = 1; }
  peindre(c, lisse([[-1, -86, 1], [-15, -81, 1], [0, -80, 1]]), '#f09040', P.encre, 2.2); ligne(c, [[-3, -76], [2, -74.5], [7, -77]], P.encre, 2);
  boite(c, -17, -101, 34, 6, 3, '#3a3550'); boite(c, -11, -117, 22, 18, 3, '#3a3550'); c.fillStyle = ROUGE; c.fillRect(-10, -106, 20, 4);
}
/** Le Père Noël : pieds en (0, 0), ~275 avec le bonnet. bras : 0 le long du corps, 1 levé. echarpe : le cadeau du duo. */
export function dessinerPereNoel(c, x, y, s, t = 0, { bras = 0, joie = false, echarpe = false } = {}) {
  const souffle = Math.sin(t * 2) * 1.2;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.globalAlpha = 0.28; remplir(c, rond(0, 2, 62, 10), P.encre); c.globalAlpha = 1;
  for (const k of [-1, 1]) { peindre(c, lisse([[k * 22 - 13, -40, 1], [k * 22 + 13, -40, 1], [k * 22 + 13, -14, 1], [k * 22 - 13, -14, 1]]), ROUGE_F); peindre(c, lisse([[k * 22 - 14, -20, 1], [k * 22 + 14, -20, 1], [k * 26 + 16, 0, 1], [k * 26 - 18, 0, 1]]), '#2c2436'); }
  const membre = (p) => { ligne(c, p, P.encre, 32); ligne(c, p, ROUGE, 25.5); const b = p.at(-1), q = [b[0] + 0.1, b[1]]; ligne(c, [b, q], P.encre, 35); ligne(c, [b, q], '#ffffff', 28); };
  membre([[-40, -104], [-64, -84], [-54, -58]]); peindre(c, rond(-50, -42, 11), '#3a3550');
  ombrer(c, lisse([[0, -126], [38, -116], [60, -78], [58, -42], [40, -28], [0, -24], [-40, -28], [-58, -42], [-60, -78], [-38, -116]]), ROUGE, () => {
    remplir(c, lisse([[26, -130], [40, -80], [26, -20], [80, -20], [80, -130]]), ROUGE_F); c.fillStyle = '#ffffff'; c.fillRect(-9, -130, 18, 110); c.fillRect(-70, -38, 140, 16); c.fillStyle = '#2c2436'; c.fillRect(-70, -66, 140, 14);
  });
  boite(c, -13, -70, 26, 22, 4, P.miel); boite(c, -6, -64, 12, 10, 2, '#2c2436', null);
  if (bras < 0.5) { membre([[40, -104], [64, -84], [54, -58]]); peindre(c, rond(50, -42, 11), '#3a3550'); }
  c.translate(0, -150 + souffle);
  for (const k of [-1, 1]) peindre(c, rond(k * 50, 8, 8, 10), P.peau);
  peindre(c, VISAGE, P.peau);
  for (const k of [-1, 1]) {
    if (joie || t % 3.9 < 0.14) ligne(c, [[k * 20 - 8, 6], [k * 20, -1], [k * 20 + 8, 6]], P.encre, 4); else { remplir(c, rond(k * 20, 3, 6, 8), P.encre); remplir(c, rond(k * 20 - 2, 0, 2.2, 3), '#ffffff'); }
    ligne(c, [[k * 11, -13], [k * 20, -18], [k * 30, -12]], '#ffffff', 7); c.globalAlpha = 0.6; remplir(c, rond(k * 35, 15, 9, 6), P.rose); c.globalAlpha = 1;
  }
  ombrer(c, lisse([[-52, -8, 1], [-58, 22], [-50, 52], [-32, 62, 1], [-22, 78], [0, 92, 1], [22, 78], [32, 62, 1], [50, 52], [58, 22], [52, -8, 1], [42, 18], [24, 24], [0, 20], [-24, 24], [-42, 18]]), '#ffffff', () => { for (const k of [-1, 1]) for (const [a, b] of [[40, 34], [24, 44], [9, 56]]) ligne(c, [[k * a, b], [k * (a - 3), b + 12], [k * (a - 9), b + 20]], '#d5deea', 3); });
  if (joie || bras) peindre(c, lisse([[-11, 33, 1], [0, 35], [11, 33, 1], [5, 45], [-5, 45]]), '#b04a5e', P.encre, 2.6);
  for (const k of [-1, 1]) peindre(c, lisse([[0, 22, 1], [k * 14, 18], [k * 31, 24], [k * 38, 34, 1], [k * 22, 36], [k * 6, 32]]), '#ffffff', P.encre, 2.6);
  peindre(c, rond(0, 18, 8.5, 7), '#f2a58c'); remplir(c, rond(-3, 15, 2.4, 1.8), '#ffffff');
  if (echarpe) { ligne(c, [[-44, 50], [0, 66], [44, 50]], P.encre, 17); ligne(c, [[-44, 50], [0, 66], [44, 50]], P.lueur, 11.5); boite(c, 16, 56, 15, 44, 4, P.lueur); for (const q of [66, 78, 90]) ligne(c, [[17, q], [30, q]], P.canard, 2.6); }
  bonnet(c, t);
  c.translate(0, 150 - souffle);
  if (bras >= 0.5) { const m = [76, -132 + Math.sin(t * 7) * 5]; membre([[42, -100], [66, -96], m]); peindre(c, rond(m[0] + 2, m[1] - 16, 12), '#3a3550'); }
  c.restore();
}
/** Le chalet du Père Noël sur son nuage, 320 x 280. La fenêtre brille : on l'aperçoit de très loin. */
export const imageChalet = () => image(320, 280, (c) => {
  const nuage = [[60, 226, 34], [110, 236, 40], [170, 240, 36], [228, 234, 38], [270, 224, 30]];
  haloA(c, 160, 130, 130, 'rgba(255,222,150,0.55)');
  for (const [x, y, r] of nuage) peindre(c, rond(x, y, r), null, P.encre, 6);
  for (const [x, y, r] of nuage) remplir(c, rond(x, y, r), NEIGE);
  remplir(c, rond(165, 222, 112, 20), '#ffffff');
  en(c, 54, 216, 0.72, sapinDecore); en(c, 278, 214, 0.5, sapinDecore);
  boite(c, 198, 62, 24, 46, 3, '#8c5f5a'); peindre(c, rond(210, 62, 17, 8), NEIGE);
  c.globalAlpha = 0.6; for (const [x, y, r] of [[216, 40, 9], [226, 22, 12]]) remplir(c, rond(x, y, r), '#ffffff'); c.globalAlpha = 1;
  ombrer(c, lisse([[94, 128, 1], [236, 128, 1], [236, 218, 1], [94, 218, 1]]), P.bois, () => { for (let y = 142; y < 218; y += 15) ligne(c, [[94, y], [236, y]], P.boisFonce, 2.4); });
  ombrer(c, lisse([[72, 136, 1], [165, 62, 1], [258, 136, 1], [244, 146], [165, 92], [86, 146]]), NEIGE, () => ligne(c, [[84, 148], [165, 94], [246, 148]], '#cfdfec', 7));
  for (let i = 0; i < 9; i++) { const u = i / 8, x = 88 + u * 154, y = 144 - (1 - Math.abs(u * 2 - 1)) * 48; peindre(c, rond(x, y, 4.4), AMPOULES[i % 5], P.encre, 2); }
  peindre(c, lisse([[148, 218, 1], [148, 178], [165, 164], [182, 178], [182, 218, 1]]), ROUGE); peindre(c, rond(165, 186, 9), null, P.encre, 6); peindre(c, rond(165, 186, 9), null, VERT, 3.4); remplir(c, rond(165, 195, 2.6), ROUGE);
  for (const x of [104, 196]) { haloA(c, x + 15, 180, 40, 'rgba(255,220,130,0.9)'); boite(c, x, 164, 30, 32, 4, '#ffe08a'); ligne(c, [[x + 15, 165], [x + 15, 195]], P.boisFonce, 2.6); ligne(c, [[x + 1, 180], [x + 29, 180]], P.boisFonce, 2.6); ligne(c, [[x - 2, 197], [x + 32, 197]], NEIGE, 5); }
  haloA(c, 165, 50, 46, 'rgba(255,240,180,1)'); etoile(c, 165, 48, 20, P.miel, 0.08, 3);
}, 2);

// ---------- Pièces ----------
export const MURS_NOEL = [['#9fc0da', '#7a9fc4'], ['#b86a58', '#8f4a44'], ['#a9715a', '#7f4c42'], ['#b58a68', '#8c6450'], ['#d69a62', '#b0743f'], ['#6f9a78', '#4c7560'], ['#e0a0a4', '#be7a84'], ['#a8794e', '#7e5638']];
/** Le 2e et le 3e tour des pièces : nuit bleue, puis soir rose. */
export const teinteNoel = (rang) => (rang < 16 ? '#4a5c9c' : '#8a4a78');
/** Guirlande lumineuse au bord du plafond, dans toutes les pièces. */
export function habillerPiece(c, rang) {
  ligne(c, [[70, 12], [170, 22], [270, 10], [330, 14]], VERT_F, 5); ligne(c, [[430, 14], [490, 10], [590, 22], [690, 12]], VERT_F, 5);
  for (let i = 0; i < 12; i++) { const x = i < 6 ? 86 + i * 46 : 440 + (i - 6) * 46, y = 22 + ((i * 5) % 7); haloA(c, x, y, 17, 'rgba(255,235,170,0.55)'); peindre(c, rond(x, y, 4.4, 5.6), AMPOULES[(i + rang) % 5], P.encre, 2); }
}
const feu = (c, x, y) => {
  haloA(c, x, y - 18, 80, 'rgba(255,180,90,0.7)');
  for (const [dx, h, k] of [[-16, 30, '#e8743a'], [14, 34, '#e8743a'], [0, 44, '#f09a3c'], [-6, 26, P.miel], [8, 22, '#ffe27a']]) remplir(c, lisse([[x + dx - 11, y], [x + dx - 7, y - h * 0.5], [x + dx, y - h, 1], [x + dx + 9, y - h * 0.4], [x + dx + 11, y]]), k);
  for (const a of [-1, 1]) { ligne(c, [[x - 28, y + a * 2], [x + 28, y - a * 3]], P.encre, 11); ligne(c, [[x - 28, y + a * 2], [x + 28, y - a * 3]], P.bois, 6); }
};
const bocal = (c, x, k, d) => { boite(c, x, 112, 46, 60, 12, 'rgba(255,255,255,0.45)'); for (let i = 0; i < 9; i++) peindre(c, rond(x + 11 + (i % 3) * 12, 162 - Math.floor(i / 3) * 12, 5.4), AMPOULES[(i + d) % 5], P.encre, 2); boite(c, x - 4, 104, 54, 11, 5, k); };
export const MEUBLES_NOEL = [
  (c) => { // jardin de neige
    for (const [x, h] of [[112, 1], [654, 0.85]]) en(c, x, 168, h * 0.82, sapinDecore);
    en(c, 572, 170, 1, bonhommeNeige); for (const [x, y, s] of [[196, 162, 12], [216, 163, 10], [206, 147, 8]]) peindre(c, rond(x, y, s), NEIGE);
    ombrer(c, lisse([[72, 176, 1], [78, 162], [220, 156], [380, 162], [540, 156], [682, 162], [690, 176, 1]]), NEIGE, () => { for (let i = 0; i < 22; i++) remplir(c, rond(90 + i * 28, 170 + (i % 3) * 2, 5, 2), GLACE); });
  },
  (c) => { // salon du sapin
    en(c, 148, 172, 0.98, sapinDecore); for (const [x, w, h, k, r] of [[98, 30, 24, BLEU, '#ffffff'], [196, 34, 20, P.miel, ROUGE], [222, 22, 28, ROUGE, '#ffffff']]) en(c, x, 173, 1, (q) => cadeau(q, w, h, k, r));
    peindre(c, rond(380, 172, 130, 9), VERT_F); c.lineWidth = 3; c.strokeStyle = P.miel; c.stroke(rond(380, 172, 114, 6));
    boite(c, 546, 92, 112, 66, 22, ROUGE); boite(c, 534, 124, 26, 46, 10, ROUGE_F); boite(c, 644, 124, 26, 46, 10, ROUGE_F); boite(c, 556, 136, 92, 30, 10, '#e8606a'); boite(c, 584, 106, 36, 32, 8, P.creme); etoile(c, 602, 122, 9, P.miel, 0.1, 2);
  },
  (c) => { // coin du feu
    boite(c, 498, 54, 168, 120, 6, '#9a5c50'); for (let y = 66; y < 170; y += 18) for (let x = 0; x < 5; x++) ligne(c, [[506 + x * 34 + (y % 36 ? 12 : 0), y], [526 + x * 34 + (y % 36 ? 12 : 0), y]], '#7c443e', 2.4);
    boite(c, 532, 92, 100, 82, 10, '#33202c'); feu(c, 582, 168); boite(c, 486, 46, 192, 13, 5, P.bois);
    [ROUGE, VERT, BLEU].forEach((k, i) => en(c, 516 + i * 66, 82, 0.95, (q) => chaussette(q, k)));
    boite(c, 96, 84, 110, 76, 24, '#4c7a68'); boite(c, 86, 120, 26, 50, 10, VERT_F); boite(c, 190, 120, 26, 50, 10, VERT_F); boite(c, 106, 132, 90, 30, 10, '#6fa08a');
    ombrer(c, lisse([[112, 90], [160, 86], [166, 140], [140, 152, 1], [108, 144]]), ROUGE, () => { for (const y of [100, 116, 132]) ligne(c, [[100, y], [180, y - 4]], P.creme, 3); });
    peindre(c, rond(360, 173, 110, 7), '#b04a5e');
  },
  (c) => { // bar à chocolat
    etagere(c, 92, 72, 150); for (const [x, k] of [[112, 0], [148, 1], [184, 0], [220, 1]]) en(c, x, 56, 0.82, (q) => (k ? canne(q) : tasseChoco(q)));
    boite(c, 84, 116, 174, 58, 5, CHOCO); boite(c, 78, 106, 186, 13, 4, P.bois); for (const x of [104, 146, 188]) boite(c, x, 128, 32, 36, 4, '#54301f'); en(c, 120, 92, 0.9, tasseChoco); for (const [x, y] of [[214, 100], [228, 100], [221, 90]]) boite(c, x - 7, y - 6, 14, 12, 4, '#ffffff', P.encre, 2.4);
    boite(c, 540, 40, 120, 134, 16, '#8f5a3c'); boite(c, 556, 54, 88, 70, 12, '#f0dcc0');
    ombrer(c, lisse([[580, 54, 1], [620, 54, 1], [626, 76], [612, 96], [636, 124, 1], [564, 124, 1], [588, 96], [574, 76]]), CHOCO, () => {}); for (const y of [66, 82]) ligne(c, [[582, y], [600, y + 5], [618, y]], '#94603f', 3); boite(c, 566, 160, 68, 14, 4, CHOCO); en(c, 600, 147, 0.7, tasseChoco);
  },
  (c) => { // maison d'épices
    for (const x of [84, 524]) {
      const w = 156, m = x + w / 2;
      ombrer(c, lisse([[x + 14, 84, 1], [x + w - 14, 84, 1], [x + w - 14, 174, 1], [x + 14, 174, 1]]), EPICE, () => {});
      ombrer(c, lisse([[x, 96, 1], [m, 34, 1], [x + w, 96, 1]]), EPICE_F, () => { for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) remplir(c, rond(m + (j - i / 2) * 30, 52 + i * 13, 5), AMPOULES[(i + j) % 5]); });
      const g = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [x - 2 + i * 20, 97 + (i % 2) * 8]); ligne(c, g, P.encre, 11); ligne(c, g, '#ffffff', 7);
      boite(c, m - 16, 128, 32, 46, 12, '#fff3dc'); remplir(c, rond(m + 8, 152, 3), ROUGE);
      for (const a of [-1, 1]) { boite(c, m + a * 44 - 13, 122, 26, 26, 4, '#ffe08a'); ligne(c, [[m + a * 44, 123], [m + a * 44, 147]], '#ffffff', 3); }
    }
    for (const x of [266, 498]) en(c, x, 148, 1.5, (q) => canne(q));
  },
  (c) => { // atelier des lutins
    boite(c, 84, 112, 184, 12, 4, P.bois); for (const x of [94, 248]) boite(c, x, 124, 12, 50, 2, P.boisFonce); en(c, 120, 112, 1, (q) => cadeau(q, 34, 28, ROUGE, P.miel)); en(c, 168, 112, 1, (q) => cadeau(q, 26, 36, BLEU, '#ffffff'));
    boite(c, 206, 92, 40, 12, 4, VERT); for (const x of [214, 238]) peindre(c, rond(x, 106, 5), P.miel, P.encre, 2.4); boite(c, 228, 78, 16, 16, 3, ROUGE);
    for (const [x, l] of [[104, 18], [132, 24], [160, 16]]) { ligne(c, [[x, 46], [x, 46 + l]], P.encre, 7); ligne(c, [[x, 46], [x, 46 + l]], P.bois, 3); boite(c, x - 9, 40, 18, 9, 2, P.argent, P.encre, 2.6); }
    for (const y of [78, 124]) etagere(c, 520, y, 150);
    en(c, 548, 78, 0.9, (q) => { for (const s of [-1, 1]) peindre(q, rond(s * 9, -35, 5), EPICE); peindre(q, rond(0, -12, 14, 13), EPICE); peindre(q, rond(0, -30, 11), EPICE); for (const s of [-1, 1]) remplir(q, rond(s * 4, -31, 1.7), P.encre); remplir(q, rond(0, -27, 2.2, 1.7), P.encre); });
    en(c, 596, 78, 1, (q) => { peindre(q, rond(0, -15, 15), P.miel); remplir(q, lisse([[-15, -15], [0, -20], [15, -15], [0, -10]]), ROUGE); }); en(c, 644, 78, 1, (q) => { boite(q, -13, -24, 26, 24, 4, ROUGE); for (const x of [-8, 0, 8]) ligne(q, [[x, -20], [x + 3, -4]], P.miel, 2.4); peindre(q, rond(0, -25, 13, 4), P.creme); });
    for (const [x, y, w, h, k, r] of [[542, 124, 32, 26, P.miel, VERT], [584, 124, 26, 28, VERT, ROUGE], [628, 124, 38, 24, P.rose, '#ffffff'], [548, 174, 44, 32, ROUGE, '#ffffff'], [604, 174, 40, 26, BLEU, P.miel], [650, 174, 30, 34, '#b592dc', P.miel]]) en(c, x, y, 1, (q) => cadeau(q, w, h, k, r));
  },
  (c) => { // sucres d'orge
    for (const [x, k] of [[112, ROUGE], [172, VERT], [596, VERT], [652, ROUGE]]) en(c, x, 118, 3.2, (q) => canne(q, 1, k));
    bocal(c, 208, ROUGE, 0); bocal(c, 504, VERT, 2);
    boite(c, 320, 158, 120, 16, 6, '#ffffff'); for (let i = 0; i < 6; i++) remplir(c, rond(332 + i * 19, 166, 5), i % 2 ? ROUGE : VERT);
  },
  (c) => { // écurie des rennes
    en(c, 160, 106, 1.35, (q) => dessinerRenne(q, true)); en(c, 606, 110, 1.2, (q) => { q.scale(-1, 1); dessinerRenne(q, false); });
    for (const x of [84, 530]) { for (const a of [0, 70, 140]) boite(c, x + a, 120, 12, 54, 3, P.bois); for (const y of [134, 154]) boite(c, x - 4, y, 160, 11, 4, P.bois); }
    for (const x of [300, 460]) for (const [k, w] of [[P.encre, 6], [P.miel, 3.4]]) for (let i = 0; i < 9; i++) ligne(c, [[x - 34 + i * 8, 174], [x - 30 + i * 7, 160 - (i % 3) * 5]], k, w);
    ligne(c, [[250, 44], [262, 66], [284, 44]], ROUGE_F, 6); for (const [x, y] of [[252, 50], [265, 68], [282, 50]]) peindre(c, rond(x, y, 6), P.miel, P.encre, 2.4);
  },
];
/** Neige et boules sur la cime du sapin. q : les ronds de feuillage. */
export function neigeCime(c, q) {
  for (const [x, y, r] of q) if (y < 200) remplir(c, rond(x - 2, y - r * 0.72, r * 0.72, r * 0.26), NEIGE);
  ligne(c, [[150, 196], [270, 226], [400, 200], [480, 224], [570, 200], [700, 226], [812, 196]], P.miel, 3.4);
  for (let i = 0; i < 18; i++) { const x = 164 + i * 37.5, y = 170 + ((i * 47) % 66); haloA(c, x, y, 20, 'rgba(255,235,170,0.5)'); peindre(c, rond(x, y, 7), AMPOULES[i % 5], P.encre, 2.4); remplir(c, rond(x - 2, y - 2.4, 2), '#ffffff'); }
}

// ---------- Objets à cueillir ----------
export const OBJETS_NOEL = {
  flocon: (c) => { halo(c, 30, 'rgba(255,255,255,0.95)'); for (const [k, w] of [[P.encre, 6], ['#ffffff', 2.8]]) for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * 1.0472); ligne(c, [[0, 0], [0, -15]], k, w); ligne(c, [[-5, -13], [0, -8], [5, -13]], k, w); c.restore(); } remplir(c, rond(0, 0, 4.4), GLACE); },
  boule: (c) => { halo(c, 30, 'rgba(255,200,190,0.9)'); peindre(c, rond(0, -17, 3.4), null, P.encre, 3); boite(c, -5, -16, 10, 6, 2, P.miel, P.encre, 2.4); ombrer(c, rond(0, 2, 14), ROUGE, () => { remplir(c, rond(8, 9, 11), ROUGE_F); ligne(c, [[-15, 1], [0, 6], [15, 1]], P.miel, 3.4); }); remplir(c, rond(-5, -4, 3.4, 2.6, -0.6), '#ffffff'); },
  chaussette: (c) => { halo(c, 29, 'rgba(255,220,200,0.85)'); c.translate(-2, 1); chaussette(c, ROUGE); },
  chocolat: (c) => { halo(c, 30, 'rgba(255,225,190,0.9)'); c.translate(0, 2); tasseChoco(c); },
  epice: (c) => { halo(c, 30, 'rgba(255,220,160,0.9)'); bonhommeEpice(c); },
  cadeau: (c) => { halo(c, 30, 'rgba(190,240,200,0.9)'); c.translate(0, 15); cadeau(c, 27, 24, VERT, P.miel); },
  sucre: (c) => { halo(c, 29, 'rgba(255,220,225,0.95)'); c.rotate(0.22); canne(c, 1); },
  grelot: (c) => { halo(c, 30, 'rgba(255,225,120,0.95)'); for (const s of [-1, 1]) peindre(c, lisse([[0, -12, 1], [s * 12, -20], [s * 13, -8]]), ROUGE, P.encre, 2.6); ombrer(c, rond(0, 2, 13), P.miel, () => { remplir(c, rond(7, 8, 9), P.mielFonce); ligne(c, [[-14, 3], [0, 6], [14, 3]], P.encre, 2); }); remplir(c, rond(0, 8, 2.6), P.encre); ligne(c, [[0, 8], [0, 14]], P.encre, 2.6); remplir(c, rond(-5, -3, 2.6, 2), '#ffffff'); },
};
export const AIDES_NOEL = [
  (c) => { c.rotate(0.3); ligne(c, [[0, -30], [0, 4]], P.encre, 9); ligne(c, [[-6, -30], [6, -30]], P.encre, 9); ligne(c, [[0, -30], [0, 4]], P.bois, 4.5); ligne(c, [[-6, -30], [6, -30]], P.bois, 4.5); peindre(c, lisse([[-15, 0, 1], [15, 0, 1], [13, 20], [0, 30], [-13, 20]]), BLEU); frimousse(c, 0, 10, 0.9); }, // pelle
  (c) => { for (const s of [-1, 1]) { ligne(c, [[s * 9, -24], [s * 18, 28]], P.encre, 9); ligne(c, [[s * 9, -24], [s * 18, 28]], P.bois, 4.5); } for (const y of [-6, 6, 18]) boite(c, -14, y, 28, 6, 2, P.miel, P.encre, 2.4); boite(c, -15, -30, 30, 20, 4, P.mielFonce); frimousse(c, 0, -22, 0.85); }, // escabeau
  (c) => { halo(c, 34, 'rgba(255,190,100,0.7)'); boite(c, -27, -12, 54, 25, 11, P.bois); peindre(c, rond(22, 0.5, 8, 12), '#e0b07c'); peindre(c, rond(22, 0.5, 3, 5), null, P.boisFonce, 2); frimousse(c, -6, -2); peindre(c, lisse([[-14, -13, 1], [-10, -24], [-2, -14, 1]]), VERT, P.encre, 2.4); }, // bûche
  (c) => { c.rotate(-0.35); ligne(c, [[0, 4], [0, 30]], P.encre, 10); ligne(c, [[0, 4], [0, 30]], ROUGE, 5); for (const [k, w] of [[P.encre, 5.5], [P.argent, 2.6]]) for (const r of [15, 8]) peindre(c, rond(0, -12, r, 18), null, k, w); peindre(c, rond(0, -8, 11, 10), P.creme); frimousse(c, 0, -10, 0.85); }, // fouet
  (c) => { ombrer(c, lisse([[-12, 12, 1], [-15, -8], [-10, -24], [4, -27], [13, -18], [14, -2], [22, -10], [28, -4], [22, 8], [12, 12, 1]]), VERT, () => { for (const x of [-8, 2]) etoile(c, x, -18, 3, '#ffffff', 0.2, 0); }); boite(c, -16, 10, 32, 13, 5, '#ffffff'); frimousse(c, 0, -6); }, // moufle
  (c) => { boite(c, -26, -10, 34, 24, 5, ROUGE); boite(c, 4, -24, 22, 38, 4, VERT); boite(c, 9, -18, 12, 12, 2, '#ffe08a', P.encre, 2.4); boite(c, -20, -24, 9, 15, 2, P.miel); for (const x of [-18, -2, 16]) peindre(c, rond(x, 17, 7.5), P.miel); frimousse(c, -9, 0, 0.85); }, // petit train
  (c) => { en(c, -7, -10, 0.9, (q) => canne(q)); en(c, 7, -10, 0.9, (q) => canne(q, 1, VERT)); boite(c, -18, -2, 36, 28, 9, '#ffd6dc'); frimousse(c, 0, 10); }, // bocal
  (c) => { peindre(c, rond(0, -8, 19, 18), null, P.encre, 6); peindre(c, rond(0, -8, 19, 18), null, P.argentFonce, 2.6); ombrer(c, lisse([[-20, -8, 1], [20, -8, 1], [15, 24, 1], [-15, 24, 1]]), P.argent, () => remplir(c, lisse([[8, -10], [10, 30], [30, 30], [30, -10]]), P.argentFonce)); peindre(c, rond(0, -8, 20, 5), '#e8c070'); frimousse(c, 0, 6); }, // seau
];
