// Personnages du chapitre 2 : équipage, habitants d'Octopolis, fantôme, Pépin.
import { P, ctx, forme, trace, rr, rond, ovale, poly, ligne, courbe, pieuvre, halo, CHAPEAUX, ICONES, etoile } from './dessin.js';

const O = { lw: 3 };

// ---------- Chapeaux des habitants ----------
Object.assign(CHAPEAUX, {
  foulard() { // Tante Sépia
    forme(trace((p) => { p.moveTo(-52, -32); p.quadraticCurveTo(0, -96, 52, -32); p.quadraticCurveTo(0, -54, -52, -32); }), P.danger, { lw: 4 });
    for (const [x, y] of [[-24, -54], [0, -64], [24, -54]]) rond(x, y, 4.5, P.creme, { lw: 0 });
    poly([[46, -36], [70, -46], [66, -26]], P.danger, { lw: 3.5 });
  },
  hautdeforme() { // Maestro
    rr(-26, -112, 52, 50, 4, P.metal2, { lw: 4 });
    rr(-26, -78, 52, 11, 0, P.danger, { lw: 3 });
    rr(-42, -68, 84, 11, 5, P.metal2, { lw: 4 });
    courbe([[-14, 17], [-26, 10], [-30, 20]], '#090720', 5); // moustache
    courbe([[14, 17], [26, 10], [30, 20]], '#090720', 5);
  },
  casquette() { // Barnabé
    forme(trace((p) => { p.moveTo(-44, -46); p.quadraticCurveTo(0, -92, 44, -46); p.closePath(); }), P.bleu, { lw: 4 });
    rr(-48, -52, 96, 12, 5, P.encre, { lw: 3 });
    etoile(0, -64, 9, P.secondary, { lw: 2.5 });
  },
  perles() { // Dame Nacre
    for (let i = -3; i <= 3; i++) rond(i * 13, -64 + i * i * 1.9, 6.5, P.creme, { lw: 3 });
    poly([[-9, -70], [0, -90], [9, -70]], P.glace, { lw: 3.5 });
    for (const k of [-1, 1]) for (const d of [0, 7]) ligne([[k * (30 + d), -10 - d], [k * (38 + d), -18 - d]], P.encre, 3);
  },
  bonnet() { // Pépin
    forme(trace((p) => { p.moveTo(-46, -42); p.quadraticCurveTo(-10, -92, 34, -78); p.quadraticCurveTo(62, -70, 60, -46); p.quadraticCurveTo(50, -60, 46, -42); p.closePath(); }), P.bleu, { lw: 4 });
    rr(-50, -48, 100, 13, 6, P.creme, { lw: 3.5 });
    rond(60, -42, 9, P.creme, { lw: 3.5 });
  },
});

// ---------- Icônes ----------
Object.assign(ICONES, {
  corail() { for (const [k, w] of [[P.encre, 11], [P.danger, 6]]) { courbe([[0, 17], [0, 2], [-2, -15]], k, w); courbe([[0, 8], [-12, 4], [-13, -9]], k, w); courbe([[0, 5], [12, 0], [13, -12]], k, w); } },
  bijou() { courbe([[-13, -14], [0, 12], [13, -14]], P.encre, 7); courbe([[-13, -14], [0, 12], [13, -14]], P.secondary, 3); poly([[0, -2], [9, 6], [0, 18], [-9, 6]], P.accent, O); ligne([[-5, 6], [5, 6]], '#ffffff', 2); },
  masqueT() { forme(trace((p) => { p.moveTo(-15, -14); p.quadraticCurveTo(0, -8, 15, -14); p.quadraticCurveTo(17, 12, 0, 18); p.quadraticCurveTo(-17, 12, -15, -14); }), P.creme, O); for (const k of [-1, 1]) courbe([[k * 10, -2], [k * 6, -7], [k * 2, -2]], P.encre, 3); forme(trace((p) => { p.moveTo(-8, 5); p.quadraticCurveTo(0, 17, 8, 5); p.closePath(); }), P.danger, { lw: 2 }); },
  trompette() { ligne([[-17, 3], [6, 3]], P.encre, 9); ligne([[-17, 3], [6, 3]], P.secondary, 4); poly([[4, 0], [18, -10], [18, 15], [4, 6]], P.secondary, O); for (const x of [-9, -3, 3]) rr(x - 1.5, -9, 4, 10, 1, P.orange, { lw: 2 }); },
  couronne() { poly([[-16, 13], [-18, -10], [-8, 0], [0, -16], [8, 0], [18, -10], [16, 13]], P.secondary, O); for (const x of [-9, 0, 9]) rond(x, 7, 2.6, P.danger, { lw: 1.5 }); },
  telescope() { ctx().rotate(-0.5); rr(-18, -5, 15, 10, 2, P.bois, O); rr(-4, -7, 13, 14, 2, P.secondary, O); rr(8, -9, 10, 18, 2, P.bois, O); ovale(18, 0, 3, 8, P.glace, { lw: 2.5 }); },
  huile() { rr(-11, -8, 22, 26, 5, P.secondary, O); rr(-5, -17, 10, 11, 2, P.metal, O); ovale(0, 6, 5, 7, P.lueur, { lw: 2 }); },
  billet() { ctx().rotate(-0.15); rr(-18, -10, 36, 21, 3, P.orange, O); rr(-13, -6, 26, 13, 1, P.creme, { lw: 2 }); etoile(0, 0.5, 5.5, P.danger, { lw: 0 }); },
  lanterne() { ICONES.lampe(); },
  filet() { courbe([[-15, -10], [0, -18], [15, -10]], P.encre, 4); forme(trace((p) => { p.moveTo(-15, -10); p.quadraticCurveTo(-8, 18, 0, 18); p.quadraticCurveTo(8, 18, 15, -10); p.closePath(); }), P.bois, O); for (const k of [-8, 0, 8]) { ligne([[k, -10], [k * 0.4, 15]], P.encre, 2); } ligne([[-11, 0], [11, 0]], P.encre, 2); },
  parapluie() { ligne([[0, -12], [0, 12]], P.encre, 4); courbe([[0, 12], [1, 19], [8, 15]], P.encre, 4); forme(trace((p) => { p.moveTo(-18, 1); p.quadraticCurveTo(-14, -18, 0, -18); p.quadraticCurveTo(14, -18, 18, 1); p.quadraticCurveTo(12, -5, 6, 1); p.quadraticCurveTo(0, -5, -6, 1); p.quadraticCurveTo(-12, -5, -18, 1); }), P.violet, O); },
  marche() { rr(-14, -2, 28, 18, 2, P.bois, O); for (let i = 0; i < 4; i++) rr(-17 + i * 8.5, -14, 8.5, 13, 2, i % 2 ? P.creme : P.danger, { lw: 2 }); },
  theatre() { ICONES.masqueT(); },
  fontaine() { ovale(0, 12, 17, 6, P.metal, O); rr(-4, -4, 8, 15, 2, P.metal, O); for (const k of [-1, 1]) courbe([[0, -6], [k * 10, -18], [k * 13, 6]], P.glace, 3.5); },
  toits() { poly([[-18, 2], [-6, -16], [6, 2]], P.violet, O); poly([[-2, 12], [9, -8], [19, 12]], P.danger, O); rr(-14, 2, 16, 13, 1, P.metal2, O); },
  nautile() { ICONES.plonger(); },
});

// ---------- Équipage : petits plongeurs à casque de verre ----------
const GENS = {
  maren: { peau: '#f0b48c', combi: 'danger', cheveux: 'orange' },
  oriol: { peau: '#e9b090', combi: 'bleu', cheveux: 'creme' },
  abel: { peau: '#8d5a3c', combi: 'mousse', cheveux: 'encre' },
  sacha: { peau: '#d59a70', combi: 'secondary', cheveux: 'brun' },
  lou: { peau: '#6f4430', combi: 'violet', cheveux: 'primary' },
};
export function humain(qui, x, y, s = 1, { t = 0, coucou = false, humeur = 'content', regard = 0 } = {}) {
  const c = ctx();
  const q = GENS[qui];
  const col = P[q.combi];
  const ch = P[q.cheveux];
  c.save();
  c.translate(x, y + Math.sin(t * 1.8) * 1.5);
  c.scale(s, s);
  for (const k of [-1, 1]) rr(k * 11 - 8, 52, 16, 22, 6, col, { lw: 4 });
  const bras = coucou ? -34 + Math.sin(t * 7) * 9 : 40;
  for (const [w, k] of [[17, P.encre], [10, col]]) { courbe([[-20, 26], [-36, 32], [-34, 46]], k, w); courbe([[20, 26], [38, 22], [coucou ? 42 : 34, coucou ? bras : 46]], k, w); }
  rr(-23, 16, 46, 44, 14, col, { lw: 4 });
  rr(-9, 30, 18, 13, 3, P.creme, { lw: 3 });
  rond(0, -14, 36, P.glace, { lw: 0 });
  // Tête dans le casque
  if (qui === 'lou') for (const k of [-1, 1]) rond(k * 25, -14, 9, ch, { lw: 3 });
  if (qui === 'maren') { ovale(0, -16, 30, 27, ch, { lw: 3 }); }
  rond(0, -10, 23, q.peau, { lw: 3.5 });
  const C = {
    maren() { forme(trace((p) => { p.moveTo(-24, -14); p.quadraticCurveTo(-14, -40, 10, -33); p.quadraticCurveTo(26, -28, 24, -12); p.quadraticCurveTo(8, -18, 0, -26); p.quadraticCurveTo(-10, -16, -24, -14); }), ch, { lw: 3 }); },
    oriol() { forme(trace((p) => { p.moveTo(-23, -8); p.quadraticCurveTo(-22, 20, 0, 19); p.quadraticCurveTo(22, 20, 23, -8); p.quadraticCurveTo(12, 4, 0, 1); p.quadraticCurveTo(-12, 4, -23, -8); }), ch, { lw: 3 }); rr(-21, -38, 42, 14, 6, P.bleu, { lw: 3.5 }); rr(-25, -27, 50, 7, 3, P.encre, { lw: 2 }); },
    abel() { forme(trace((p) => { p.arc(0, -14, 24, Math.PI, 0); p.quadraticCurveTo(0, -24, -24, -14); }), ch, { lw: 2 }); courbe([[-10, 3], [0, -4], [10, 3]], ch, 7); },
    sacha() { ovale(-2, -31, 25, 9, P.danger, { lw: 3.5 }, -0.12); ligne([[-2, -39], [0, -44]], P.encre, 4); courbe([[-21, -18], [-24, -8], [-20, -2]], ch, 6); courbe([[21, -18], [24, -8], [20, -2]], ch, 6); },
    lou() { forme(trace((p) => { p.arc(0, -13, 24, Math.PI, 0); p.quadraticCurveTo(12, -24, 2, -24); p.quadraticCurveTo(-14, -22, -24, -13); }), ch, { lw: 3 }); },
  };
  C[qui]();
  const clin = (t + x * 0.01) % 3.7 < 0.12;
  for (const k of [-1, 1]) {
    if (clin) ligne([[k * 9 - 4, -9], [k * 9 + 4, -9]], P.encre, 3);
    else { ovale(k * 9 + regard * 2, -9, 4, 5.5, P.encre, { lw: 0 }); rond(k * 9 - 1.2 + regard * 2, -11, 1.6, '#ffffff', { lw: 0 }); }
    if (qui === 'abel') ligne([[k * 5, -17], [k * 14, -20]], P.encre, 3);
  }
  if (qui === 'maren') for (const k of [-1, 1]) rond(k * 9, -9, 8, 'rgba(0,0,0,0)', { lw: 2.5 });
  if (qui !== 'oriol' && qui !== 'abel') { if (humeur === 'triste') courbe([[-5, 6], [0, 1], [5, 6]], P.encre, 3); else courbe([[-5, 2], [0, 8], [5, 2]], P.encre, 3); } else if (qui === 'abel') ligne([[-4, 7], [4, 7]], P.encre, 3);
  // Reflet du casque
  rond(0, -14, 37, 'rgba(155,228,242,0.14)', { lw: 4.5 });
  courbe([[-27, -20], [-25, -36], [-12, -42]], '#ffffff', 4);
  rr(-21, 15, 42, 9, 4, P.metal, { lw: 3.5 });
  c.restore();
}

// ---------- Habitants ----------
const GENS8 = [['rouge', 'foulard'], ['violet', 'hautdeforme'], ['glace', 'casquette'], ['joue', 'perles']];
export const suspect = (i, x, y, s, o = {}) => pieuvre(x, y, s, { col: P[GENS8[i][0]], chapeau: GENS8[i][1], ...o });
export const pepin = (x, y, s, o = {}) => pieuvre(x, y, s, { col: P.mauve, chapeau: 'bonnet', ...o });

// Le fantôme : un drap, deux yeux, et des petits bouts de bras qui dépassent.
export function fantome(x, y, s, t, { alpha = 1, regard = 0 } = {}) {
  const c = ctx();
  halo(x, y, 120 * s, P.glace, 0.5 * alpha);
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y + Math.sin(t * 1.9) * 7 * s);
  c.scale(s, s);
  for (const k of [-1, 1]) { const o = Math.sin(t * 3 + k) * 4; courbe([[k * 16, 44], [k * 20, 62], [k * 30 + o, 60]], P.encre, 13); courbe([[k * 16, 44], [k * 20, 62], [k * 30 + o, 60]], P.mauve, 7); }
  const b = (i) => Math.sin(t * 2.6 + i) * 5;
  forme(trace((p) => {
    p.moveTo(-50, 48 + b(0));
    p.bezierCurveTo(-58, -20, -50, -70, 0, -72);
    p.bezierCurveTo(50, -70, 58, -20, 50, 48 + b(3));
    p.quadraticCurveTo(38, 34, 26, 50 + b(2));
    p.quadraticCurveTo(13, 34, 0, 52 + b(1));
    p.quadraticCurveTo(-13, 34, -26, 50 + b(4));
    p.quadraticCurveTo(-38, 34, -50, 48 + b(0));
    p.closePath();
  }), P.creme, { vers: P.glace, y0: -40, y1: 80, lw: 5 });
  for (const k of [-1, 1]) { ovale(k * 18 + regard * 4, -18, 10, 15, P.encre, { lw: 0 }, k * 0.1); rond(k * 18 + regard * 6 - 2, -22, 3.4, P.lueur, { lw: 0 }); }
  ovale(regard * 4, 12, 8, 11 + Math.sin(t * 4) * 2, P.encre, { lw: 0 });
  courbe([[-36, -34], [-30, -54], [-14, -60]], '#ffffff', 5);
  rr(22, 14, 17, 15, 2, P.danger, { lw: 3 }); // pièce cousue
  for (const [a, e, f, h] of [[22, 18, 18, 18], [39, 24, 43, 24]]) ligne([[a, e], [f, h]], P.encre, 2.5);
  c.restore();
}
