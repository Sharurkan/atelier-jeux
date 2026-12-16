// L'arbre, ses pièces, les objets à cueillir, les aides, le ciel. Dessin seulement.
// Pièces, sol, feuillage et objets sont peints une fois dans des images, puis copiés.
import { createRng } from '@kit/index.js';
import { P, accessoires } from './personnages.js';
import { etage, tailleMonde, evenement, voyage, TYPE_MER } from './economie.js';
import { monde, mondeIci } from './mondes.js';
import { MURS_SUITE, MEUBLES_SUITE, OBJETS_SUITE, AIDES_SUITE } from './decor-suite.js';
import { OBJETS_MER, AIDES_MER, peindrePiece } from './mer-decor.js';
import { MURS_NOEL, MEUBLES_NOEL, OBJETS_NOEL, AIDES_NOEL, habillerPiece, neigeCime, teinteNoel } from './noel-decor.js';

const { rond, lisse, peindre, remplir, ombrer, ligne, champignon, fiole, etoile, panier } = accessoires;
export const ET = 190;          // hauteur d'un étage
export const GAUCHE = 176, DROITE = 784; // murs intérieurs
const HAUT = 174;               // hauteur libre d'une pièce
const NET = 2;                  // netteté des images

export function image(w, h, dessin, net = NET) {
  const c = document.createElement('canvas');
  c.width = w * net;
  c.height = h * net;
  const x = c.getContext('2d');
  x.scale(net, net);
  dessin(x);
  return { c, w, h };
}
export const boite = (c, x, y, w, h, r, fond, trait = P.encre, lw = 3) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  peindre(c, p, fond, trait, lw);
  return p;
};

// ---------- Lune ----------
const DECOS = {
  noeud: (c) => { for (const k of [-1, 1]) peindre(c, lisse([[0, -92, 1], [k * 34, -116], [k * 36, -74]]), P.rose, P.encre, 5); peindre(c, rond(0, -93, 9), '#b04a5e', P.encre, 5); },
  fleur: (c) => { for (let i = 0; i < 5; i++) peindre(c, rond(52 + Math.cos(i * 1.2566) * 14, -76 + Math.sin(i * 1.2566) * 14, 11), '#fffaf0', P.encre, 4); remplir(c, rond(52, -76, 10), P.miel); },
  bonnet: (c) => { peindre(c, lisse([[-66, -72, 1], [-30, -128], [34, -146], [72, -112, 1], [50, -108], [66, -72, 1], [0, -92]]), P.canard, P.encre, 5); peindre(c, rond(74, -108, 14), P.creme, P.encre, 5); peindre(c, lisse([[-70, -66], [0, -90], [70, -66], [66, -54], [0, -76], [-66, -54]]), P.creme, P.encre, 5); },
  couronne: (c) => { peindre(c, lisse([[-38, -86, 1], [-46, -128, 1], [-20, -108, 1], [0, -138, 1], [20, -108, 1], [46, -128, 1], [38, -86, 1], [0, -94]]), P.miel, P.encre, 5); for (const x of [-22, 0, 22]) remplir(c, rond(x, -101, 5), P.rose); },
  etoile: (c) => { etoile(c, 56, -78, 24, P.miel, 0.3, 5); },
  coquillage: (c) => { c.save(); c.translate(50, -80); c.rotate(0.4); ombrer(c, lisse([[0, 22, 1], [-30, 6], [-26, -18], [0, -30], [26, -18], [30, 6]]), P.lueur, () => { for (const a of [-18, -9, 0, 9, 18]) ligne(c, [[a * 0.3, 22], [a * 1.3, -30]], '#58b89c', 4); }); c.restore(); for (const [x, y, r] of [[-88, -70, 12], [-70, -100, 8], [-104, -44, 7]]) peindre(c, rond(x, y, r), 'rgba(230,252,255,0.6)', '#ffffff', 3.5); },
  halo: (c) => { c.lineWidth = 5; c.strokeStyle = '#d6b0f0'; c.stroke(rond(0, 0, 100)); },
};
/** style : le monde de la lune ({ lune: [couleur, cratères], deco }). */
export function lune(c, x, y, r, t = 0, visage = 0, style = null) {
  const [robe, crateres] = style?.lune ?? ['#fff3dc', '#f3dfba'];
  c.save();
  c.translate(x, y);
  const h = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 2.1);
  h.addColorStop(0, 'rgba(255,243,220,0.5)');
  h.addColorStop(1, 'rgba(255,243,220,0)');
  c.fillStyle = h;
  c.fillRect(-r * 2.1, -r * 2.1, r * 4.2, r * 4.2);
  c.scale(r / 100, r / 100);
  remplir(c, rond(0, 0, 100), robe);
  for (const [a, b, q] of [[-52, -48, 15], [48, -58, 11], [66, 30, 17], [-64, 34, 10], [8, -76, 7], [20, 74, 12]]) remplir(c, rond(a, b, q), crateres);
  if (visage > 0) {
    c.globalAlpha = visage;
    const oeil = style?.deco === 'halo' ? P.creme : P.encre; // visage clair sur la lune sombre
    const cli = (t % 4.1) < 0.15;
    for (const k of [-1, 1]) {
      if (cli) ligne(c, [[k * 26 - 8, 0], [k * 26, 5], [k * 26 + 8, 0]], oeil, 5);
      else { remplir(c, rond(k * 26, 0, 7, 10), oeil); remplir(c, rond(k * 26 - 2, -4, 2.6, 3.4), '#ffffff'); }
      c.globalAlpha = visage * 0.6;
      remplir(c, rond(k * 44, 18, 11, 7), P.rose);
      c.globalAlpha = visage;
    }
    ligne(c, [[-11, 17], [0, 26], [11, 17]], oeil, 5);
    if (style?.deco) DECOS[style.deco](c);
  }
  c.restore();
}

// ---------- Ciel ----------
const CIELS = [
  [0, [31, 43, 69], [53, 85, 122], [109, 154, 152]],
  [0.35, [28, 34, 70], [62, 68, 118], [150, 120, 140]],
  [0.7, [18, 22, 56], [38, 42, 92], [84, 78, 130]],
  [1, [10, 12, 36], [20, 24, 62], [44, 46, 100]],
];
const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
const ASTRES = (() => { const r = createRng(11); return Array.from({ length: 110 }, () => [r.range(0, 960), r.range(0, 900), r.range(0.6, 2), r.range(0, 6)]); })();
/** pos : monde + fraction montée. Chaque monde a son ciel, on glisse doucement de l'un à l'autre. */
function etapes(pos) {
  const C = evenement.noel ? mondeIci(0).cieux : CIELS;
  if (pos < 1) { let i = 0; while (i < C.length - 2 && pos > C[i + 1][0]) i++; return [C[i], C[i + 1]]; }
  const m = Math.floor(pos), p = m - 1 === voyage.mer ? m - 2 : m - 1, avant = m === 1 ? CIELS.at(-1) : [m, ...monde(p).ciel]; // le ciel ne passe pas par la mer
  const ici = monde(m).ciel;
  return pos < m + 0.12 ? [[m, ...avant.slice(1)], [m + 0.12, ...ici]] : [[m + 0.12, ...ici], [m + 1, ...ici]];
}
export function ciel(c, W, H, alt, cam, t) {
  const [A, B] = etapes(alt);
  const k = Math.max(0, Math.min(1, (alt - A[0]) / (B[0] - A[0])));
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(A[1], B[1], k));
  g.addColorStop(0.6, mix(A[2], B[2], k));
  g.addColorStop(1, mix(A[3], B[3], k));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.fillStyle = P.creme;
  for (const [x, y, q, f] of ASTRES) {
    const yy = (y + cam * 26) % 900;
    if (yy > H) continue;
    c.globalAlpha = (0.35 + 0.35 * Math.sin(t * 1.5 + f)) * Math.min(1, 0.5 + alt) * (1 - (yy / H) * 0.6);
    c.beginPath();
    c.arc(x, yy, q, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
}

// ---------- Sol et forêt ----------
function sapin(c, x, y, h, couleur, neige = false) {
  const l = h * 0.3;
  remplir(c, lisse([[x - l * 0.16, y, 1], [x - l * 0.16, y - h * 0.2, 1], [x + l * 0.16, y - h * 0.2, 1], [x + l * 0.16, y, 1]]), couleur);
  for (let i = 0; i < 3; i++) {
    const k = 1 - i * 0.25, b = y - h * (0.13 + i * 0.25);
    remplir(c, lisse([[x - l * k, b, 1], [x - l * 0.34 * k, b - h * 0.2], [x, b - h * 0.37], [x + l * 0.34 * k, b - h * 0.2], [x + l * k, b, 1], [x, b + h * 0.045]]), couleur);
    if (neige) remplir(c, lisse([[x - l * 0.46 * k, b - h * 0.13], [x - l * 0.22 * k, b - h * 0.25], [x, b - h * 0.37, 1], [x + l * 0.22 * k, b - h * 0.25], [x + l * 0.46 * k, b - h * 0.13], [x + l * 0.2 * k, b - h * 0.17], [x, b - h * 0.12], [x - l * 0.2 * k, b - h * 0.17]]), '#eef5fa');
  }
}
export const SOL_HAUT = 360; // au-dessus du niveau 0
export const imageSol = () => image(960, 520, (c) => {
  const n = evenement.noel, loin = n ? '#7f9cb8' : '#446f80', pres = n ? '#3c6470' : P.sapin, [h1, h2, h3] = n ? ['#b4c8dc', '#d4e2ee', '#eef5fa'] : ['#3f7a68', '#57966f', P.mousse];
  const r = createRng(7);
  c.translate(0, SOL_HAUT);
  for (let x = -10; x < 1000; x += 46) sapin(c, x + r.range(-12, 12), 0, r.range(130, 210), loin, n);
  for (let x = -10; x < 1020; x += 78) sapin(c, x + r.range(-14, 14), 8, r.range(210, 320), pres, n);
  remplir(c, lisse([[-40, -14], [240, -30], [490, -34], [740, -30], [1000, -14], [1000, 200, 1], [-40, 200, 1]]), h1);
  remplir(c, lisse([[-40, 14], [260, -6], [490, -14], [720, -6], [1000, 14], [1000, 200, 1], [-40, 200, 1]]), h2);
  remplir(c, rond(480, 30, 330, 36), h3);
  if (n) { for (let i = 0; i < 70; i++) remplir(c, rond(r.range(0, 960), r.range(20, 150), r.range(1.2, 3)), r.chance(0.5) ? '#ffffff' : '#a9bfd6'); return; }
  for (let i = 0; i < 80; i++) {
    const x = r.range(0, 960), y = r.range(12, 140);
    c.lineWidth = 2.6; c.lineCap = 'round'; c.strokeStyle = r.chance(0.5) ? P.mousse : '#3f7a68';
    c.beginPath(); c.moveTo(x - 4, y - 8); c.lineTo(x, y); c.lineTo(x + 4, y - 10); c.stroke();
  }
  for (const [x, y, s, k] of [[70, 40, 1.1, P.rose], [96, 48, 0.7, P.miel], [880, 44, 1.2, P.miel], [852, 54, 0.8, P.rose]]) champignon(c, x, y, s, k);
});
// Racines, par-dessus l'herbe
export const imageRacines = () => image(960, 90, (c) => {
  for (const k of [-1, 1]) {
    const m = (p) => p.map(([x, y, q]) => [480 + k * x, y + 16, q]);
    ombrer(c, lisse(m([[250, -14], [336, -16], [352, 14], [400, 30], [446, 40, 1], [380, 46], [330, 40], [300, 52, 1], [280, 34], [240, 30]])), P.bois, () => ligne(c, m([[330, -10], [340, 22], [400, 38]]), P.boisFonce, 4));
  }
});

// ---------- Pièces ----------
const MURS = [['#c98d5c', '#a96f47'], ['#8c5f5a', '#6e4648'], ['#8fb59a', '#6b957f'], ['#4a5c86', '#374569'], ['#a97350', '#845540'], ['#a9c2dc', '#85a3c6'], ['#3f4a80', '#2e3765'], ['#5a6aa6', '#434f8a'], ...MURS_SUITE, ...MURS_NOEL];

function ecorce(c) {
  for (const k of [-1, 1]) {
    const m = (p) => p.map(([x, y, q]) => [380 + k * x, y, q]);
    ombrer(c, lisse(m([[302, -8, 1], [338, -8, 1], [343, 50], [335, 100], [342, 150], [338, 200, 1], [302, 200, 1]])), P.bois, () => {
      ligne(c, m([[330, 0], [334, 60], [327, 110], [332, 190]]), P.boisFonce, 4);
      ligne(c, m([[313, 20], [316, 70]]), P.boisFonce, 3);
      ligne(c, m([[315, 120], [313, 165]]), P.boisFonce, 3);
      peindre(c, rond(380 + k * 322, 96, 6, 10), P.boisFonce, null);
    });
  }
}
function fenetre(c, x, y, r, taille, ciel1, M) {
  peindre(c, rond(x, y, r + 5), P.bois);
  c.save();
  c.clip(rond(x, y, r));
  c.fillStyle = ciel1;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  for (const [a, b] of [[-0.6, -0.4], [0.5, -0.6], [-0.3, 0.5], [0.65, 0.4]]) remplir(c, rond(x + a * r, y + b * r, 1.5), P.creme);
  if (M.noel) { for (let i = 0; i < 16; i++) remplir(c, rond(x + Math.cos(i * 2.4) * r * Math.sqrt(i / 16), y + Math.sin(i * 2.4) * r * Math.sqrt(i / 16), 1.8), '#ffffff'); c.save(); c.translate(x, y - 3); halo(c, taille * 2, 'rgba(255,233,168,0.8)'); c.restore(); etoile(c, x, y - 3, taille * 0.72, M.lune[0], 0.1, 0); } else lune(c, x + r * 0.12, y - r * 0.05, taille, 0, 0, M);
  c.restore();
  c.lineWidth = 3; c.strokeStyle = P.encre; c.stroke(rond(x, y, r));
}
export function pot(c, x, y, s, plante) {
  c.save(); c.translate(x, y); c.scale(s, s);
  plante?.(c);
  ombrer(c, lisse([[-17, -24, 1], [17, -24, 1], [12, 0, 1], [-12, 0, 1]]), P.mielFonce, () => { c.fillStyle = P.bois; c.fillRect(5, -30, 20, 40); });
  boite(c, -20, -30, 40, 9, 3, P.miel);
  c.restore();
}
export const feuilles = (c) => { for (const a of [-0.8, -0.35, 0.1, 0.55, 0.95]) { c.save(); c.translate(0, -28); c.rotate(a); peindre(c, lisse([[0, 0, 1], [-8, -20], [0, -42, 1], [8, -20]]), P.mousse); c.restore(); } };
export function etagere(c, x, y, w) { boite(c, x, y, w, 8, 3, P.bois); }
function livres(c, x, y, w, graine) {
  const r = createRng(graine);
  const tons = [P.canard, P.rose, P.miel, P.creme, P.canardPale, '#b04a5e', P.mousse];
  let a = x;
  while (a < x + w - 12) { const l = r.range(8, 15), h = r.range(24, 36); boite(c, a, y - h, l, h, 2, r.pick(tons), P.encre, 2.2); a += l + 1; if (r.chance(0.14)) a += 14; }
}
function bocal(c, x, y, t) {
  ligne(c, [[x, -4], [x, y - 26]], P.encre, 2);
  boite(c, x - 13, y - 22, 26, 32, 9, 'rgba(255,243,220,0.28)');
  boite(c, x - 10, y - 28, 20, 7, 3, P.bois);
  for (let i = 0; i < 3; i++) { const g = c.createRadialGradient(x - 5 + i * 5, y - 6 + (i % 2) * 7, 0, x - 5 + i * 5, y - 6 + (i % 2) * 7, 8); g.addColorStop(0, t); g.addColorStop(1, 'rgba(247,187,79,0)'); c.fillStyle = g; c.fillRect(x - 14, y - 20, 28, 30); }
}

// Repère : x réel - 100, y de 0 (plafond) à 174 (sol).
const MEUBLES = [
  (c) => { // potager
    etagere(c, 100, 62, 120); pot(c, 124, 62, 0.75, feuilles); pot(c, 162, 62, 0.65, feuilles); fiole(c, 196, 50, P.rose, 0, 0.8);
    for (const x of [560, 590, 620]) { ligne(c, [[x, 0], [x, 14]], P.encre, 2.5); for (const a of [-0.3, 0, 0.3]) { c.save(); c.translate(x, 12); c.rotate(a); peindre(c, lisse([[0, 0, 1], [-5, 14], [0, 30, 1], [5, 14]]), P.mousse, P.encre, 2.4); c.restore(); } }
    const terre = lisse([[84, 176, 1], [92, 160], [230, 152], [380, 156], [530, 152], [668, 160], [676, 176, 1]]);
    ombrer(c, terre, P.boisFonce, () => { for (let i = 0; i < 16; i++) remplir(c, rond(100 + i * 37, 168 + (i % 3) * 3, 7, 3), P.bois); });
  },
  (c) => { // chaudron
    etagere(c, 96, 74, 150); [P.rose, P.lueur, P.miel, P.canardPale].forEach((k, i) => fiole(c, 118 + i * 34, 62, k, i, 0.85));
    etagere(c, 548, 66, 112); fiole(c, 570, 54, P.miel, 2, 0.85); pot(c, 606, 66, 0.6, feuilles); fiole(c, 640, 54, P.rose, 1, 0.85);
    for (const a of [-46, -16, 16, 46]) peindre(c, lisse([[380 + a - 22, 176], [380 + a - 18, 164], [380 + a + 18, 164], [380 + a + 22, 176]]), P.boisFonce);
    for (const [x, h] of [[348, 22], [372, 30], [398, 26], [416, 18]]) peindre(c, lisse([[x - 9, 168], [x - 4, 168 - h * 0.6], [x, 168 - h, 1], [x + 7, 160 - h * 0.2], [x + 9, 168]]), P.miel, P.mielFonce, 3);
    ombrer(c, lisse([[322, 100], [310, 128], [330, 158], [380, 168], [430, 158], [450, 128], [438, 100]]), '#4a4258', () => remplir(c, lisse([[400, 90], [420, 130], [396, 170], [470, 170], [470, 90]]), '#352e44'));
    peindre(c, rond(380, 100, 64, 13), '#5c5370'); peindre(c, rond(380, 100, 54, 8.5), P.lueur);
  },
  (c) => { // serre
    c.save(); c.globalAlpha = 0.35;
    for (let i = 0; i < 6; i++) { boite(c, 88 + i * 98, 8, 88, 112, 30, '#cfeee6', P.creme, 4); }
    c.restore();
    for (const x of [112, 640]) pot(c, x, 172, 1.15, feuilles);
    ligne(c, [[76, 20], [150, 34], [240, 18], [330, 34], [430, 18], [530, 34], [610, 18], [690, 30]], P.mousse, 6);
    for (let i = 0; i < 12; i++) remplir(c, rond(96 + i * 50, 26 + (i % 2) * 8, 8, 5, i), i % 3 ? P.mousse : '#5c9a6a');
    boite(c, 200, 152, 350, 22, 6, P.bois); remplir(c, rond(375, 154, 166, 6), P.boisFonce);
  },
  (c) => { // lucioles
    for (const [x, y] of [[130, 60], [186, 40], [560, 46], [622, 70]]) bocal(c, x, y, '#ffe7a0');
    for (const [x, k, r] of [[130, P.canard, 34], [186, P.rose, 26], [610, P.miel, 34]]) peindre(c, lisse([[x - r, 172], [x - r + 4, 158], [x, 152], [x + r - 4, 158], [x + r, 172], [x, 176]]), k);
    peindre(c, rond(380, 172, 160, 9), P.canardFonce); c.lineWidth = 3; c.strokeStyle = P.miel; c.stroke(rond(380, 172, 144, 6));
  },
  (c) => { // bibliothèque
    for (const [x, w, g] of [[86, 170, 1], [504, 170, 5]]) {
      boite(c, x, 4, w, 170, 4, P.boisFonce);
      for (let i = 0; i < 4; i++) { livres(c, x + 8, 44 + i * 42, w - 12, g + i); etagere(c, x + 2, 44 + i * 42, w - 4); }
    }
    boite(c, 330, 140, 100, 9, 3, P.bois); for (const x of [342, 412]) boite(c, x, 149, 7, 25, 2, P.bois);
    peindre(c, lisse([[352, 138, 1], [366, 130], [380, 138, 1], [394, 130], [408, 138, 1], [394, 136], [380, 141, 1], [366, 136]]), P.creme);
  },
  (c) => { // nuages
    for (const [x, y, s] of [[140, 40, 1], [600, 54, 1.2], [520, 24, 0.7]]) { c.save(); c.globalAlpha = 0.5; for (const [a, b, q] of [[-22, 4, 12], [0, -4, 17], [22, 4, 13]]) remplir(c, rond(x + a * s, y + b * s, q * s), '#ffffff'); c.restore(); }
    for (const x of [128, 620]) { for (const [a, b, q] of [[-18, 138, 13], [0, 130, 17], [18, 138, 13]]) peindre(c, rond(x + a, b, q), '#ffffff'); panier(c, x, 152, 1.15); }
    peindre(c, rond(560, 130, 34), null, P.encre, 11); peindre(c, rond(560, 130, 34), null, P.bois, 5);
    for (let i = 0; i < 4; i++) { const a = i * 0.785; ligne(c, [[560 - Math.cos(a) * 32, 130 - Math.sin(a) * 32], [560 + Math.cos(a) * 32, 130 + Math.sin(a) * 32]], P.bois, 3); }
    boite(c, 526, 164, 68, 9, 3, P.bois);
  },
  (c) => { // observatoire
    c.strokeStyle = P.miel; c.lineWidth = 2; c.globalAlpha = 0.5;
    for (const g of [[[110, 40], [150, 24], [184, 52], [226, 34]], [[540, 30], [580, 56], [620, 36], [654, 64]]]) { c.beginPath(); g.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); g.forEach(([x, y]) => etoile(c, x, y, 5, P.miel, 0, 0)); }
    c.globalAlpha = 1;
    ligne(c, [[600, 118], [576, 174]], P.encre, 9); ligne(c, [[600, 118], [624, 174]], P.encre, 9); ligne(c, [[600, 118], [576, 174]], P.bois, 4); ligne(c, [[600, 118], [624, 174]], P.bois, 4);
    c.save(); c.translate(600, 112); c.rotate(-0.5); boite(c, -48, -12, 64, 24, 5, P.canard); boite(c, 14, -16, 34, 32, 5, P.miel); boite(c, -60, -8, 14, 16, 4, P.mielFonce); c.restore();
    peindre(c, rond(140, 130, 26), P.canardPale); ligne(c, [[118, 126], [140, 136], [162, 122]], P.mousse, 7); boite(c, 122, 160, 36, 12, 4, P.bois);
  },
  (c) => { // ponton
    for (let i = 0; i < 9; i++) boite(c, 90 + i * 70, 116, 8, 58, 3, P.argent);
    boite(c, 80, 112, 600, 9, 4, P.argent);
    ligne(c, [[76, 10], [220, 40], [380, 18], [540, 40], [684, 10]], P.encre, 3);
    for (const [x, y] of [[150, 40], [270, 44], [490, 44], [610, 38]]) { const g = c.createRadialGradient(x, y, 2, x, y, 34); g.addColorStop(0, 'rgba(255,231,160,0.8)'); g.addColorStop(1, 'rgba(255,231,160,0)'); c.fillStyle = g; c.fillRect(x - 34, y - 34, 68, 68); peindre(c, rond(x, y, 11, 13), P.miel); }
  },
  ...MEUBLES_SUITE, ...MEUBLES_NOEL,
];
const rvb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
/** i : numéro de l'étage, aussi haut qu'on veut. */
export const imagePiece = (i) => image(760, ET, (c) => {
  const { type, monde: m, rang } = etage(i);
  if (type >= TYPE_MER) { peindrePiece(c, type - TYPE_MER, rang); return; }
  const M = mondeIci(m), part = rang / tailleMonde(m);
  // Au-delà du 2e monde, les pièces reviennent avec la lumière du monde où l'on est.
  const [a, b] = M.noel ? MURS[type].map((k) => mix(rvb(k), rvb(teinteNoel(rang)), rang < 8 ? 0 : 0.32)) : m < 2 ? MURS[type] : MURS[type].map((k, j) => mix(rvb(k), rvb(M.mur).map((v) => v * (j ? 0.72 : 1)), 0.5));
  const g = c.createLinearGradient(0, 0, 0, HAUT);
  g.addColorStop(0, b); g.addColorStop(1, a);
  c.fillStyle = g;
  c.fillRect(70, 0, 620, HAUT);
  if (![6, 7, 11, 12, 15].includes(type)) { c.globalAlpha = 0.1; c.fillStyle = P.encre; for (let x = 96; x < 690; x += 46) c.fillRect(x, 0, 3, HAUT); c.globalAlpha = 1; }
  fenetre(c, 380, 58, type === 7 ? 50 : 42, 11 + part * 35, m ? mix(M.ciel[0], M.ciel[1], 0.5) : i < 3 ? '#35557a' : '#20285a', M);
  MEUBLES[type](c);
  if (M.noel) habillerPiece(c, rang);
  c.globalAlpha = 0.22; c.fillStyle = P.encre; c.fillRect(70, 0, 620, 9); c.globalAlpha = 1; // ombre du plafond
  boite(c, 66, HAUT, 628, 16, 2, P.bois);
  for (let x = 120; x < 690; x += 94) ligne(c, [[x, HAUT + 3], [x, HAUT + 13]], P.boisFonce, 2.5);
  ecorce(c);
  if (M.noel) for (const x of [44, 716]) remplir(c, rond(x, 2, 26, 7), '#f4f9fc');
});

// ---------- Feuillage (couleur selon la lune en cours) ----------
export const CIME_BAS = 250;
export const imageCime = (s) => image(960, 300, (c) => {
  const q = [[120, 210, 50], [180, 160, 62], [270, 120, 66], [370, 96, 72], [480, 84, 76], [590, 96, 72], [690, 120, 66], [780, 160, 62], [840, 210, 50], [170, 226, 46], [790, 226, 46]];
  const coeur = rond(480, 200, 330, 92);
  c.fillStyle = P.encre; for (const [x, y, r] of q) c.fill(rond(x, y, r + 2.5));
  c.fillStyle = s.ombre; for (const [x, y, r] of q) c.fill(rond(x, y, r)); c.fill(coeur);
  c.fillStyle = s.base; for (const [x, y, r] of q) c.fill(rond(x - 6, y - 8, r * 0.82)); c.fill(rond(480, 190, 290, 66));
  const r = createRng(3);
  for (let i = 0; i < 60; i++) { const x = r.range(130, 830), y = 250 - r.range(10, 150) * (1 - Math.abs(x - 480) / 520); c.save(); c.translate(x, y); c.rotate(r.range(-1, 1)); remplir(c, lisse([[0, 8, 1], [-5, 0], [0, -9, 1], [5, 0]]), r.chance(0.6) ? s.clair : s.ombre); c.restore(); }
  if (s.noel) neigeCime(c, q);
  boite(c, 166, 250, 628, 16, 3, P.bois); // plancher de la terrasse
  for (let x = 220; x < 780; x += 94) ligne(c, [[x, 253], [x, 263]], P.boisFonce, 2.5);
});
export const imageBranche = (s) => image(120, 80, (c) => {
  ligne(c, [[118, 52], [80, 46], [46, 40]], P.encre, 12); ligne(c, [[118, 52], [80, 46], [46, 40]], P.bois, 6.5);
  const q = [[30, 44, 20], [46, 28, 20], [66, 34, 18], [50, 50, 17]];
  c.fillStyle = P.encre; for (const [x, y, r] of q) c.fill(rond(x, y, r + 2.4));
  c.fillStyle = s.base; for (const [x, y, r] of q) c.fill(rond(x, y, r));
  c.fillStyle = s.clair; for (const [x, y, r] of q) c.fill(rond(x - 4, y - 5, r * 0.45));
  if (s.noel) { for (const [x, y, r] of q) remplir(c, rond(x, y - r * 0.6, r * 0.75, r * 0.36), '#f4f9fc'); for (const [x, y, k] of [[34, 56, '#e0444c'], [58, 60, P.miel], [70, 44, '#5fb2c6']]) peindre(c, rond(x, y, 5), k, P.encre, 2); }
});

// ---------- Objets à cueillir (dessinés centrés, rayon ~16) ----------
export const halo = (c, r, couleur) => { const g = c.createRadialGradient(0, 0, 2, 0, 0, r); g.addColorStop(0, couleur); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); };
const OBJETS = {
  champignon: (c) => { halo(c, 28, 'rgba(255,220,160,0.7)'); champignon(c, 0, 15, 1.15, P.rose); },
  bulle: (c) => { halo(c, 28, 'rgba(168,240,208,0.8)'); c.globalAlpha = 0.85; peindre(c, rond(0, 0, 15), P.lueur); c.globalAlpha = 1; remplir(c, rond(-5, -6, 4.5, 3.4, -0.6), '#ffffff'); ligne(c, [[3, 9], [9, 5], [10, -1]], '#ffffff', 2.4); },
  fleur: (c) => { halo(c, 28, 'rgba(255,230,180,0.8)'); for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * 1.2566); if (k) remplir(c, rond(0, -9, 7, 8), P.rose); else peindre(c, rond(0, -9, 7, 8), null); c.restore(); } peindre(c, rond(0, 0, 6), P.miel, P.encre, 2.4); },
  luciole: (c) => { halo(c, 30, 'rgba(255,225,120,1)'); peindre(c, rond(-6, -8, 8, 5, 0.6), '#ffffff', P.encre, 2.4); peindre(c, rond(6, -8, 8, 5, -0.6), '#ffffff', P.encre, 2.4); peindre(c, rond(0, 2, 9, 10), P.miel); remplir(c, rond(-3, -1, 1.7, 2.2), P.encre); remplir(c, rond(3, -1, 1.7, 2.2), P.encre); ligne(c, [[-2.5, 4], [0, 6], [2.5, 4]], P.encre, 1.8); },
  page: (c) => { halo(c, 28, 'rgba(255,243,220,0.9)'); c.rotate(-0.14); boite(c, -11, -15, 22, 29, 3, P.creme); for (const y of [-8, -2, 4]) ligne(c, [[-6, y], [6, y]], P.canardPale, 2.2); etoile(c, 5, 9, 4, P.miel, 0, 0); },
  nuage: (c) => { halo(c, 30, 'rgba(255,255,255,0.8)'); const q = [[-11, 4, 9], [0, -4, 12], [11, 4, 9], [0, 6, 9]]; for (const [x, y, r] of q) peindre(c, rond(x, y, r), null, P.encre, 5); for (const [x, y, r] of q) remplir(c, rond(x, y, r), '#ffffff'); for (const k of [-1, 1]) { remplir(c, rond(k * 4, 1, 1.6, 2.2), P.encre); remplir(c, rond(k * 8, 5, 2.6, 1.6), P.rose); } },
  etoile: (c) => { halo(c, 32, 'rgba(255,225,120,0.95)'); etoile(c, 0, 0, 15, P.miel, 0.15); remplir(c, rond(-4, 0, 1.6, 2.2), P.encre); remplir(c, rond(4, 0, 1.6, 2.2), P.encre); },
  poussiere: (c) => { halo(c, 32, 'rgba(255,243,220,1)'); peindre(c, lisse([[0, -17, 1], [5, -5], [14, 0, 1], [5, 5], [0, 17, 1], [-5, 5], [-14, 0, 1], [-5, -5]]), '#fffaf0'); remplir(c, rond(0, 0, 4), P.canardPale); },
  ...OBJETS_SUITE, ...OBJETS_NOEL, ...OBJETS_MER,
};
/** rare : 0 normal, 1 argenté, 2 doré, 3 arc-en-ciel. */
export const imageObjet = (nom, rare = 0) => image(68, 68, (c) => {
  if (!rare) { c.translate(34, 34); OBJETS[nom](c); return; }
  const im = image(68, 68, (x) => {
    x.translate(34, 34); OBJETS[nom](x);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    const g = x.createLinearGradient(30, 30, 140, 140);
    const tons = [null, ['#ffffff', '#a9b8cc', '#eef4fb'], ['#fff2b0', '#f0a818', '#ffe27a'], ['#ff8fa8', '#ffd76a', '#8ff0b4', '#7fc4ff', '#cf9cf6']][rare];
    tons.forEach((k, i) => g.addColorStop(i / (tons.length - 1), k));
    x.globalAlpha = 0.62; x.fillStyle = g; x.fillRect(0, 0, 170, 170);
  }, 2.5);
  c.drawImage(im.c, 0, 0, 68, 68);
  for (const [x, y, q] of [[13, 14, 6], [55, 20, 4.5], [50, 54, 5.5]]) remplir(c, lisse([[x, y - q, 1], [x + q * 0.25, y - q * 0.25], [x + q, y, 1], [x + q * 0.25, y + q * 0.25], [x, y + q, 1], [x - q * 0.25, y + q * 0.25], [x - q, y, 1], [x - q * 0.25, y - q * 0.25]]), '#ffffff');
}, 2.5);

// ---------- Aides : objets enchantés avec un petit visage ----------
export function frimousse(c, x, y, s = 1) {
  for (const k of [-1, 1]) { remplir(c, rond(x + k * 5 * s, y, 1.9 * s, 2.6 * s), P.encre); c.globalAlpha = 0.6; remplir(c, rond(x + k * 9 * s, y + 4 * s, 2.8 * s, 1.8 * s), P.rose); c.globalAlpha = 1; }
  ligne(c, [[x - 3 * s, y + 4 * s], [x, y + 6 * s], [x + 3 * s, y + 4 * s]], P.encre, 2 * s);
}
const AIDES = [
  (c) => { panier(c, 0, 4, 0.8); frimousse(c, 0, 10, 0.9); },
  (c) => { c.rotate(0.35); ligne(c, [[0, 0], [0, 28]], P.encre, 9); ligne(c, [[0, 0], [0, 28]], P.mielFonce, 4.5); peindre(c, rond(0, -10, 14, 16), P.miel); frimousse(c, 0, -12); },
  (c) => { ligne(c, [[12, 2], [24, -10]], P.encre, 10); ligne(c, [[12, 2], [24, -10]], P.canardPale, 5); peindre(c, rond(-16, 2, 10, 11), null, P.encre, 7); peindre(c, rond(-16, 2, 10, 11), null, P.canard, 3); boite(c, -14, -12, 28, 28, 7, P.canardPale); frimousse(c, 0, 0); },
  (c) => { halo(c, 34, 'rgba(255,225,120,0.9)'); peindre(c, rond(0, -20, 7), null, P.encre, 3); boite(c, -13, -14, 26, 30, 8, P.miel); boite(c, -15, -18, 30, 7, 3, P.canard); boite(c, -15, 13, 30, 6, 3, P.canard); frimousse(c, 0, -1); },
  (c) => { peindre(c, rond(0, 2, 17, 19), P.bois); remplir(c, rond(0, 8, 11, 11), P.cremeFonce); for (const k of [-1, 1]) { peindre(c, lisse([[k * 15, -18, 1], [k * 4, -14], [k * 13, -6]]), P.bois); peindre(c, rond(k * 7, -4, 7), P.creme); remplir(c, rond(k * 6, -4, 3, 3.6), P.encre); peindre(c, rond(k * 18, 6, 5, 11, k * 0.4), P.boisFonce); } peindre(c, lisse([[-3, 1, 1], [3, 1, 1], [0, 7, 1]]), P.miel, P.encre, 2); },
  (c) => { ligne(c, [[0, -4], [0, 22], [5, 25], [9, 21]], P.encre, 7); ligne(c, [[0, -4], [0, 22], [5, 25], [9, 21]], P.bois, 3); ombrer(c, lisse([[-24, 2, 1], [-18, -16], [0, -24], [18, -16], [24, 2, 1], [12, -2], [0, 2, 1], [-12, -2]]), P.rose, () => { remplir(c, rond(0, -8, 7, 20), P.creme); }); frimousse(c, 0, -10, 0.9); },
  (c) => { c.rotate(-0.4); boite(c, -20, -9, 26, 18, 4, P.canard); boite(c, 4, -12, 16, 24, 4, P.miel); boite(c, -27, -6, 8, 12, 3, P.mielFonce); frimousse(c, -7, -1, 0.85); },
  (c) => { halo(c, 30, 'rgba(255,255,255,0.6)'); c.rotate(0.5); ombrer(c, lisse([[0, 26, 1], [-11, 8], [-10, -12], [2, -28, 1], [11, -10], [10, 8]]), '#fffaf0', () => ligne(c, [[0, 26], [1, 0], [2, -24]], P.argentFonce, 2)); frimousse(c, 0, -2, 0.9); },
  ...AIDES_SUITE, ...AIDES_NOEL, ...AIDES_MER,
];
/** type : sorte de pièce. */
export const imageAide = (i) => image(76, 76, (c) => { c.translate(38, 38); AIDES[i](c); }, 2.5);
