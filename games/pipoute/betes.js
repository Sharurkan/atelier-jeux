// Les bêtes de la forêt, façon album griffonné : poil au pinceau, longs museaux, gros yeux ronds un peu
// de travers, pattes maigres, deux ou trois mouches. Pipoute, le loup, Viggo et Harry gardent leur style chibi.
// Toutes regardent à gauche. Corps : origine au sol, ~95 de haut. Têtes : centrées, museau vers -x.
import { createRng } from '@kit/index.js';
import { accessoires } from './personnages.js';
import { betesSuite } from './betes-suite.js';

const { rond, lisse, remplir, ligne } = accessoires;
const NOIR = '#2a2024', BLANC = '#fbf6ea', LANGUE = '#d9727e', OCRE = '#d8a23c';

/** Contour fermé échantillonné (Catmull-Rom), pour y planter des poils. */
function contour(pts, n = 10) {
  const l = pts.length, s = [];
  for (let i = 0; i < l; i++) {
    const [a, b, c, d] = [pts[(i + l - 1) % l], pts[i], pts[(i + 1) % l], pts[(i + 2) % l]];
    for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t; s.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * v))); }
  }
  return s;
}
const dans = (q, x, y) => { let r = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) r = !r; return r; };
const trait = (c, x, y, a, l, k, w) => { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6, x + Math.cos(a + 0.35) * l, y + Math.sin(a + 0.35) * l); c.stroke(); };
/** Une masse de poils. k : [fond, foncé, clair]. long : longueur des mèches, 0 = peau lisse griffonnée. */
function poil(c, pts, k, long = 5, graine = 1, dense = 1) {
  const q = contour(pts), r = createRng(graine), p = new Path2D();
  q.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath();
  let aire = 0; q.forEach(([x, y], i) => { const [u, v] = q[(i + 1) % q.length]; aire += x * v - u * y; });
  const sens = Math.sign(aire), bord = (couleur, plus, w) => q.forEach(([x, y], i) => {
    const [u, v] = q[(i + 1) % q.length], d = Math.hypot(u - x, v - y), m = Math.max(1, Math.round(d / 1.9)), n = Math.atan2(-(u - x) * sens, (v - y) * sens);
    if (long) for (let j = 0; j < m; j++) { const a = n + r.range(-0.5, 0.5), dx = Math.cos(a) * 0.8, dy = Math.sin(a) * 0.8 + 0.45; trait(c, x + ((u - x) * j) / m, y + ((v - y) * j) / m, Math.atan2(dy, dx), long * r.range(0.45, 1.15) + plus, couleur, w); }
  });
  if (long) bord(k[1], 1.2, 2.1);
  c.lineWidth = long ? 2.4 : 2; c.strokeStyle = k[1]; c.lineJoin = 'round'; c.stroke(p);
  c.fillStyle = k[0]; c.fill(p);
  if (long) bord(k[0], -1, 1.5);
  const X = q.map((z) => z[0]), Y = q.map((z) => z[1]), [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];
  for (let i = 0; i < (Math.abs(aire) / 2 / 13) * dense; i++) {
    const x = r.range(x0, x1), y = r.range(y0, y1), bas = (y - y0) / (y1 - y0);
    if (dans(q, x, y)) trait(c, x, y, 1.57 + r.range(-0.6, 0.6), long ? long * r.range(0.6, 1) : r.range(2, 4), r.chance(0.25 + bas * 0.5) ? k[1] : k[2], r.range(0.7, 1.3));
  }
}
/** Deux gros yeux collés, jamais tout à fait d'accord. */
function yeux(c, x, y, r, { e = r * 0.92, r2 = r * 0.84, p = [[-0.35, 0.1], [-0.1, 0.3]], fond = BLANC } = {}) {
  for (const [k, q, [u, v]] of [[1, r2, p[1]], [-1, r, p[0]]]) {
    const o = rond(x + k * e, y + (k > 0 ? 1.2 : 0), q, q * 1.05);
    remplir(c, o, fond); c.lineWidth = 1.7; c.strokeStyle = NOIR; c.stroke(o);
    remplir(c, rond(x + k * e + u * q, y + v * q, Math.max(1.6, q * 0.27)), NOIR);
  }
}
const patte = (c, pts, k, w = 3) => { ligne(c, pts, NOIR, w + 1.8); ligne(c, pts, k, w); };
const pied = (c, x, y, k) => { for (const d of [-5, -2, 1.5]) ligne(c, [[x, y - 1.5], [x + d - 1.5, y + 0.6]], k, 2); };
const mouche = (c, x, y, a) => {
  c.globalAlpha = 0.55; for (let i = 0; i < 7; i++) { const t = i / 6; remplir(c, rond(x + Math.cos(a) * (5 + t * 13), y + Math.sin(a) * (5 + t * 13) + Math.sin(t * 5) * 4, 0.7), NOIR); } c.globalAlpha = 1;
  remplir(c, rond(x - 1.5, y - 2, 2, 1.2, -0.6), '#d5dde2'); remplir(c, rond(x + 1.7, y - 2, 2, 1.2, 0.6), '#d5dde2'); remplir(c, rond(x, y, 1.7), NOIR);
};
const pansement = (c, x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); for (const z of [0, 1.57]) { c.save(); c.rotate(z); c.fillStyle = '#f0cfa4'; c.strokeStyle = NOIR; c.lineWidth = 1; c.beginPath(); c.roundRect(-5.5, -1.9, 11, 3.8, 1.9); c.fill(); c.stroke(); c.restore(); } c.restore(); };
const couture = (c, pts) => { ligne(c, pts, NOIR, 1.2); for (let i = 0; i <= 3; i++) { const t = i / 3, [a, b] = [pts[0], pts.at(-1)], x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; ligne(c, [[x - 1.6, y - 2], [x + 1.6, y + 2]], NOIR, 1.1); } };
const moustaches = (c, x, y) => { for (const [a, l] of [[-0.35, 11], [0.05, 13], [0.45, 10]]) ligne(c, [[x, y], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 - 1], [x + Math.cos(a) * l, y + Math.sin(a) * l]], NOIR, 0.8); };

const ROUX = ['#b5602f', '#7a3a20', '#d98a4c'], SUIE = ['#4a4450', '#2b272f', '#6d6674'], VASE = ['#7d8f3e', '#4c5a26', '#a3b25a'], TERRE = ['#5d4436', '#35261f', '#8a6a52'], GRIS = ['#cfc5b6', '#8d8274', '#f0e9dc'], BRUME = ['#85788f', '#544a60', '#b0a3b6'], SABLE = ['#dcb98c', '#a27e58', '#efd9b6'];

// ---------- Têtes ----------
const TETES = [
  (c) => { // Noisette, écureuil : deux grandes dents, une oreille en moins bon état
    poil(c, [[8, -12], [6, -27], [14, -24], [16, -10]], ROUX, 5, 2); poil(c, [[-4, -14], [-8, -25], [0, -28], [5, -14]], ROUX, 6, 3);
    poil(c, [[-27, 8], [-12, -4], [-6, -16], [8, -17], [18, -4], [14, 12], [0, 17], [-16, 15]], ROUX, 4.5, 4);
    remplir(c, lisse([[-26, 11], [-12, 10], [2, 11], [-2, 17], [-16, 16]]), '#ecd2a8');
    for (const x of [-21, -17]) { c.fillStyle = BLANC; c.strokeStyle = NOIR; c.lineWidth = 1.1; c.beginPath(); c.roundRect(x, 13, 4, 8, 1); c.fill(); c.stroke(); }
    ligne(c, [[-26, 13], [-14, 14], [-3, 11]], NOIR, 1.5); remplir(c, rond(-28, 7, 4, 3.2), NOIR); moustaches(c, -10, 9);
    yeux(c, -5, -7, 8.5);
  },
  (c) => { // Ronron, chat : oreille mordue, pansement, regard de travers
    poil(c, [[5, -12], [9, -27], [13, -22], [15, -25], [19, -8]], SUIE, 3, 5); poil(c, [[-15, -10], [-17, -27], [-4, -15]], SUIE, 3, 6); remplir(c, lisse([[-13, -13, 1], [-15, -22, 1], [-8, -15, 1]]), LANGUE);
    poil(c, [[-25, 7], [-18, -8], [-6, -16], [10, -15], [21, -2], [15, 13], [-2, 17], [-18, 15]], SUIE, 4, 7);
    remplir(c, rond(-19, 9, 7, 5), '#8d8592'); remplir(c, lisse([[-26, 4, 1], [-18, 4, 1], [-22, 8, 1]]), LANGUE);
    ligne(c, [[-26, 13], [-21, 10], [-15, 14], [-8, 11]], NOIR, 1.5); c.fillStyle = BLANC; c.beginPath(); c.moveTo(-17, 12.5); c.lineTo(-13.5, 13); c.lineTo(-15, 17); c.fill();
    moustaches(c, -12, 8); yeux(c, -5, -5, 8.5, { fond: '#efd98a', p: [[-0.1, 0.35], [0.35, -0.25]] }); pansement(c, 12, 5, 0.4);
  },
  (c) => { // Ploc, grenouille : bouche immense, verrues, yeux sur le dessus
    poil(c, [[-27, 6], [-18, -6], [0, -9], [17, -5], [23, 7], [14, 17], [-12, 18]], VASE, 0, 8, 1.6);
    for (const [x, y, r] of [[10, -2, 2.2], [16, 4, 1.6], [4, 1, 1.4], [-14, 0, 1.5]]) { remplir(c, rond(x, y, r), VASE[2]); c.lineWidth = 0.8; c.strokeStyle = VASE[1]; c.stroke(rond(x, y, r)); }
    ligne(c, [[-26, 8], [-10, 12], [8, 11], [19, 5]], NOIR, 1.7); remplir(c, lisse([[-17, 11], [-8, 12.5], [-9, 22], [-15, 21]]), LANGUE); ligne(c, [[-12.5, 13], [-12, 18]], '#a84c5a', 1);
    for (const x of [-24, -20]) remplir(c, rond(x, 3, 1), NOIR);
    yeux(c, -4, -13, 9.5, { e: 9.5, r2: 8, p: [[0.4, 0.2], [-0.45, 0]] });
  },
  (c) => { // Piquette, hérisson : une brosse à habits sur un long museau
    poil(c, [[-8, -18], [8, -22], [22, -10], [23, 8], [10, 18], [-2, 12]], TERRE, 11, 9, 1.4);
    poil(c, [[-31, 8], [-16, 0], [-8, -11], [6, -10], [10, 4], [2, 15], [-14, 14]], SABLE, 2.5, 10);
    remplir(c, rond(-31, 7, 3.6, 3), NOIR); ligne(c, [[-27, 12], [-16, 13], [-8, 9]], NOIR, 1.4);
    yeux(c, -6, -5, 7.5, { p: [[-0.3, -0.2], [-0.3, 0.35]] });
    c.save(); c.translate(15, -16); c.rotate(0.7); remplir(c, lisse([[0, 5, 1], [-4, 0], [0, -8, 1], [4, 0]]), '#c98a34'); ligne(c, [[0, 5], [0, -5]], '#7a4c1c', 1); c.restore();
  },
  (c) => { // Coton, lapin : une oreille cassée, recousu main
    poil(c, [[-8, -12], [-13, -30], [-5, -33], [1, -13]], GRIS, 3, 11); remplir(c, lisse([[-6, -15], [-9, -28], [-5, -29], [-3, -15]]), '#dba09c');
    poil(c, [[4, -13], [8, -27], [17, -27], [24, -12], [18, -9], [13, -19], [11, -10]], GRIS, 3, 12);
    poil(c, [[-25, 6], [-14, -5], [-6, -15], [8, -14], [18, 0], [13, 14], [-2, 18], [-17, 15]], GRIS, 4.5, 13);
    for (const x of [-20, -16]) { c.fillStyle = BLANC; c.strokeStyle = NOIR; c.lineWidth = 1.1; c.beginPath(); c.roundRect(x, 12, 4, 7.5, 1); c.fill(); c.stroke(); }
    ligne(c, [[-24, 11], [-14, 12.5], [-6, 10]], NOIR, 1.5); remplir(c, lisse([[-28, 3, 1], [-20, 3, 1], [-24, 8, 1]]), '#c9626e'); moustaches(c, -11, 8);
    yeux(c, -5, -5, 8.5, { p: [[-0.45, 0.35], [0.1, 0.4]] }); couture(c, [[7, 6], [14, 1]]);
  },
  (c) => { // Hulotte, chouette : un plumeau avec des yeux
    poil(c, [[-16, -14], [-21, -27], [-6, -18]], BRUME, 5, 14); poil(c, [[8, -17], [19, -24], [17, -9]], BRUME, 5, 15);
    poil(c, [[-23, 2], [-18, -15], [0, -20], [18, -14], [23, 3], [14, 18], [-12, 19]], BRUME, 6, 16);
    remplir(c, rond(-3, -2, 18, 13), '#c5b8c4'); yeux(c, -4, -3, 10.5, { e: 9.6, r2: 8.4, p: [[0.25, 0.3], [-0.5, -0.1]] });
    const b = lisse([[-10, 5, 1], [0, 5, 1], [-8, 17, 1]]); remplir(c, b, OCRE); c.lineWidth = 1.5; c.strokeStyle = NOIR; c.stroke(b);
  },
];

// ---------- En entier ----------
const CORPS = [
  (c) => { // écureuil
    poil(c, [[10, -8], [30, -14], [37, -42], [28, -72], [13, -70], [22, -54], [20, -34], [8, -22]], ROUX, 8, 21);
    for (const [x, d] of [[-6, -3], [6, 2]]) { patte(c, [[x, -22], [x + d + 2, -12], [x + d, -1]], ROUX[1]); pied(c, x + d, 0, NOIR); }
    poil(c, [[-9, -50], [7, -50], [13, -28], [8, -16], [-8, -16], [-12, -30]], ROUX, 5, 22); remplir(c, rond(-4, -30, 5, 10), '#e2b98a');
    patte(c, [[-7, -44], [-18, -36], [-14, -27]], ROUX[1], 2.6); patte(c, [[7, -44], [12, -34], [-6, -28]], ROUX[1], 2.6); remplir(c, rond(-12, -27, 4.4, 5), '#8a5a2c'); remplir(c, rond(-12, -31, 5, 2.6), '#5a3a1e');
  },
  (c) => { // chat
    ligne(c, [[9, -14], [28, -18], [32, -40], [22, -50], [32, -62]], SUIE[1], 7); ligne(c, [[9, -14], [28, -18], [32, -40], [22, -50], [32, -62]], SUIE[0], 4);
    for (const [x, d] of [[-6, -4], [6, 3]]) { patte(c, [[x, -22], [x + d - 2, -12], [x + d, -1]], SUIE[1]); pied(c, x + d, 0, NOIR); }
    poil(c, [[-7, -52], [7, -52], [12, -26], [8, -14], [-8, -14], [-11, -28]], SUIE, 4.5, 23);
    patte(c, [[-7, -44], [-16, -32], [-10, -24]], SUIE[1], 2.6); patte(c, [[7, -44], [17, -34], [10, -25]], SUIE[1], 2.6);
    ligne(c, [[-9, -46], [0, -43], [9, -46]], '#a8473c', 4); remplir(c, rond(-2, -40, 3.2), OCRE); couture(c, [[0, -30], [5, -22]]);
  },
  (c) => { // grenouille
    for (const s of [-1, 1]) { patte(c, [[s * 7, -18], [s * 22, -30], [s * 15, -10], [s * 17, -1]], VASE[0], 3.6); for (const d of [-7, -2, 4]) ligne(c, [[s * 17, -1], [s * 17 + d, 1]], VASE[1], 2.2); }
    poil(c, [[-11, -46], [11, -46], [16, -24], [8, -10], [-8, -10], [-16, -24]], VASE, 0, 24, 1.5); remplir(c, rond(-2, -26, 10, 13), '#cbd08c');
    patte(c, [[-12, -40], [-21, -28], [-15, -20]], VASE[0], 2.6); patte(c, [[12, -40], [22, -32], [25, -22]], VASE[0], 2.6);
    ligne(c, [[-12, -44], [0, -40], [12, -44]], '#4b7d94', 5); ligne(c, [[8, -42], [13, -30]], '#4b7d94', 5); ligne(c, [[-8, -42.5], [10, -42.5]], '#8fb7c4', 1.2);
  },
  (c) => { // hérisson
    for (const [x, d] of [[-6, -3], [6, 2]]) { patte(c, [[x, -18], [x + d, -10], [x + d, -1]], SABLE[1]); pied(c, x + d, 0, NOIR); }
    poil(c, [[-2, -54], [16, -52], [27, -32], [20, -12], [2, -10], [-4, -30]], TERRE, 12, 25, 1.4); poil(c, [[-9, -48], [3, -48], [7, -28], [2, -13], [-9, -13], [-13, -28]], SABLE, 3.5, 26);
    patte(c, [[-8, -42], [-18, -34], [-20, -44]], SABLE[1], 2.6); patte(c, [[2, -40], [4, -30], [-7, -25]], SABLE[1], 2.6);
    c.save(); c.translate(28, -50); remplir(c, rond(0, 0, 8.4, 7.8), NOIR); remplir(c, rond(0, 0, 7, 6.4), '#c9503f'); remplir(c, rond(-4.5, 1, 3, 3.4), '#f0dcb0'); ligne(c, [[0, -6], [2, -11]], NOIR, 1.8); c.restore();
  },
  (c) => { // lapin
    poil(c, [[10, -24], [19, -26], [21, -16], [11, -14]], GRIS, 4, 27);
    for (const [x, d] of [[-6, -4], [6, 2]]) { patte(c, [[x, -22], [x + d + 2, -12], [x + d, -1]], GRIS[1]); ligne(c, [[x + d + 2, -1], [x + d - 8, 0]], NOIR, 4.6); ligne(c, [[x + d + 2, -1], [x + d - 8, 0]], GRIS[0], 2.8); }
    poil(c, [[-8, -50], [7, -50], [12, -28], [8, -15], [-8, -15], [-12, -29]], GRIS, 5, 28);
    c.save(); c.translate(3, -26); c.rotate(-0.15); c.fillStyle = '#6f8f9c'; c.fillRect(-5, -5, 10, 10); c.setLineDash([2, 1.6]); c.lineWidth = 1.2; c.strokeStyle = NOIR; c.strokeRect(-5, -5, 10, 10); c.restore();
    patte(c, [[-7, -44], [-17, -38], [-22, -48]], GRIS[1], 2.6); patte(c, [[7, -44], [15, -34], [12, -24]], GRIS[1], 2.6);
  },
  (c) => { // chouette
    for (const x of [-7, 6]) { patte(c, [[x, -20], [x - 1, -10], [x, -2]], OCRE, 2.4); for (const d of [-6, -1, 4]) ligne(c, [[x, -2], [x + d, 0.6]], NOIR, 2); }
    poil(c, [[-12, -56], [12, -56], [22, -34], [12, -14], [-12, -14], [-20, -34]], BRUME, 7, 29); poil(c, [[-9, -46], [5, -46], [9, -30], [0, -18], [-11, -22], [-14, -34]], ['#c5b8c4', '#85788f', '#e4dbe0'], 3.5, 30);
    poil(c, [[14, -50], [26, -34], [24, -16], [15, -26]], BRUME, 6, 31); poil(c, [[-15, -50], [-26, -34], [-25, -18], [-15, -28]], BRUME, 6, 32);
  },
];
const suite = betesSuite({ rond, lisse, remplir, ligne, poil, yeux, patte, pied, pansement, couture, moustaches, NOIR, BLANC, LANGUE, OCRE });
TETES.push(...suite.TETES);
CORPS.push(...suite.CORPS);
/** Tout le personnage, pieds en (0, 0). mouches : deux compagnes fidèles. */
export function dessinerBete(c, i, mouches = true) {
  c.globalAlpha = 0.22; remplir(c, rond(0, 0, 22, 4), NOIR); c.globalAlpha = 1;
  CORPS[i](c); c.save(); c.translate(0, -64); TETES[i](c); c.restore();
  if (mouches && i !== 4 && !(i > 5 && i % 3 === 1)) { mouche(c, 33, -84, 0.6); if (i % 2) mouche(c, -35, -82, 2.6); }
}
export const dessinerTete = (c, i) => TETES[i](c);

/** Tête de renne, tournée à gauche, ~70 de large avec les bois. nez : rouge et lumineux. */
export function dessinerRenne(c, nez = true) {
  for (const [s, x] of [[-1, -6], [1, 10]]) for (const l of [[[x, -14], [x + s * 5, -30], [x + s * 15, -46]], [[x + s * 5, -29], [x - s * 3, -42]], [[x + s * 9, -38], [x + s * 20, -36]]]) { ligne(c, l, NOIR, 5.5); ligne(c, l, '#c79a62', 3); }
  poil(c, [[14, -10], [24, -20], [32, -16], [22, -4]], TERRE, 4, 61);
  poil(c, [[-34, 6], [-20, -2], [-10, -16], [8, -17], [19, -3], [16, 14], [2, 20], [-22, 19]], ['#9a6a45', '#5d3d28', '#c3936a'], 4.5, 62);
  remplir(c, lisse([[-33, 9], [-20, 6], [-8, 12], [-12, 19], [-26, 18]]), '#ecd2a8');
  ligne(c, [[-29, 15], [-20, 17], [-9, 13]], NOIR, 1.6);
  if (nez) { c.globalAlpha = 0.35; remplir(c, rond(-34, 4, 13), '#ff7a70'); c.globalAlpha = 1; }
  remplir(c, rond(-34, 4, 7, 6), nez ? '#e0343c' : NOIR); remplir(c, rond(-36, 2, 2, 1.5), '#ffffff');
  yeux(c, -5, -5, 8.5, { p: [[-0.3, 0.15], [0.1, 0.3]] });
}

// ---------- Bêtes des cartes d'oracle (repère de carte : x de -75 à 75, sol vers 76) ----------
export const CARTES_BETES = {
  chat: (c) => { c.translate(0, 76); c.scale(1.5, 1.5); dessinerBete(c, 1); },
  chouette: (c) => { ligne(c, [[-78, 72], [-10, 68], [78, 72]], NOIR, 11); ligne(c, [[-78, 72], [-10, 68], [78, 72]], '#7a5238', 7); c.translate(0, 66); c.scale(1.4, 1.4); dessinerBete(c, 5); },
  corbeau: (c) => {
    c.translate(8, 5); c.scale(0.92, 0.92);
    const k = ['#3b3a4c', '#1f1e2a', '#62617c']; ligne(c, [[-98, 75], [88, 70]], NOIR, 11); ligne(c, [[-98, 75], [88, 70]], '#7a5238', 7);
    for (const x of [-4, 14]) { patte(c, [[x, 40], [x - 3, 56], [x, 68]], OCRE, 3); for (const d of [-8, -1, 6]) ligne(c, [[x, 67], [x + d, 70]], NOIR, 2.6); }
    poil(c, [[10, 20], [50, 34], [70, 58], [40, 54], [14, 44]], k, 9, 41); poil(c, [[-22, -50], [4, -58], [22, -34], [34, 8], [24, 42], [-6, 46], [-26, 22], [-24, -14]], k, 8, 42); poil(c, [[6, -14], [30, 2], [40, 34], [16, 26]], k, 7, 43);
    for (const [a, l] of [[-1.9, 16], [-1.4, 20], [-1, 15]]) trait(c, -6, -56, a, l, k[1], 2.4);
    const b = lisse([[-22, -46, 1], [-48, -38], [-76, -18, 1], [-50, -24], [-24, -26, 1]]); remplir(c, b, OCRE); c.lineWidth = 2; c.strokeStyle = NOIR; c.stroke(b); ligne(c, [[-24, -36], [-50, -32], [-72, -19]], NOIR, 1.6);
    c.save(); c.translate(-66, -8); c.rotate(-0.2); c.fillStyle = '#f3e4c0'; c.strokeStyle = NOIR; c.lineWidth = 2; c.fillRect(-15, -10, 30, 20); c.strokeRect(-15, -10, 30, 20); ligne(c, [[-15, -10, 1], [0, 2, 1], [15, -10, 1]], NOIR, 1.6); remplir(c, rond(0, 3, 3.6), '#a8473c'); c.restore();
    yeux(c, -12, -44, 13); mouche(c, 48, -46, 0.4);
  },
  papillon: (c) => {
    const k = ['#b99c86', '#6e5647', '#dcc7ae'];
    for (const s of [-1, 1]) {
      poil(c, [[s * 4, -20], [s * 38, -50], [s * 72, -40], [s * 62, 4], [s * 8, 12]], k, 5, 44 + s); poil(c, [[s * 6, 8], [s * 48, 10], [s * 48, 44], [s * 28, 64], [s * 8, 36]], k, 5, 47 + s);
      remplir(c, rond(s * 44, -22, 12, 13), '#7d4a44'); remplir(c, rond(s * 43, -22, 6), OCRE); remplir(c, rond(s * 30, 32, 7, 8), '#7d4a44');
      ligne(c, [[s * 4, -40], [s * 12, -60], [s * 26, -62]], NOIR, 2.2); for (let i = 0; i < 5; i++) ligne(c, [[s * (8 + i * 4), -54 - i * 2], [s * (6 + i * 5), -62 - i * 1.6]], NOIR, 1.4);
    }
    remplir(c, lisse([[64, -44, 1], [72, -24, 1], [58, -30, 1]]), '#2c2450'); couture(c, [[-62, -12], [-50, -2]]);
    poil(c, [[-9, -32], [9, -32], [11, 4], [6, 46], [-6, 46], [-11, 4]], ['#8f7360', '#4e3b30', '#c9ab90'], 6, 50); yeux(c, 0, -34, 11, { p: [[0.3, -0.3], [-0.3, -0.4]] }); ligne(c, [[-5, -18], [0, -15], [6, -18]], NOIR, 1.8);
  },
  araignee: (c) => {
    c.globalAlpha = 0.6; for (let i = 0; i < 8; i++) ligne(c, [[0, -34], [Math.cos(i * 0.785) * 100, -34 + Math.sin(i * 0.785) * 110]], BLANC, 1.3);
    for (const r of [22, 42, 62]) for (let i = 0; i < 8; i++) { const p = (a, q) => [Math.cos(a) * q, -34 + Math.sin(a) * q]; ligne(c, [p(i * 0.785, r), p((i + 0.5) * 0.785, r * 0.84), p((i + 1) * 0.785, r)], BLANC, 1.3); } c.globalAlpha = 1; ligne(c, [[0, -34], [0, 14]], BLANC, 2);
    const k = ['#6a4f6e', '#38283e', '#96799a']; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const g = [[s * 10, 34 + i * 5], [s * (36 + i * 3), 8 + i * 15], [s * (50 - i * 4), 40 + i * 12]]; ligne(c, g, k[1], 3); for (let j = 1; j < 5; j++) trait(c, s * (14 + j * 5), 32 + i * 5 - j * (5 - i * 2.4), -1.57 + s * 0.4, 4, k[1], 1.2); }
    poil(c, [[-24, 34], [-14, 14], [10, 12], [25, 32], [16, 58], [-14, 60]], k, 9, 52); yeux(c, -2, 32, 11.5, { p: [[0.35, 0.2], [-0.4, 0.2]] }); for (const [x, y, r] of [[-15, 17, 4], [13, 16, 4.6]]) { remplir(c, rond(x, y, r), BLANC); c.lineWidth = 1.4; c.strokeStyle = NOIR; c.stroke(rond(x, y, r)); remplir(c, rond(x + 1, y, 1.5), NOIR); }
    ligne(c, [[-10, 48], [0, 52], [11, 47]], NOIR, 1.9); c.fillStyle = BLANC; for (const x of [-5, 4]) { c.beginPath(); c.moveTo(x, 50); c.lineTo(x + 4, 50); c.lineTo(x + 2, 55); c.fill(); }
  },
  crapaud: (c) => {
    remplir(c, rond(0, 74, 68, 10), '#3f5a30'); c.save(); c.translate(0, 76); c.scale(1.5, 1.5);
    for (const s of [-1, 1]) { poil(c, [[s * 14, -22], [s * 32, -24], [s * 38, -8], [s * 24, -1], [s * 12, -4]], VASE, 0, 54 + s, 1.4); for (const d of [-7, -1, 5]) ligne(c, [[s * 22, -2], [s * 22 + d, 1]], VASE[1], 2.6); }
    poil(c, [[-20, -38], [20, -38], [30, -18], [18, -2], [-18, -2], [-30, -18]], VASE, 0, 57, 1.5); remplir(c, rond(-2, -15, 19, 13), '#cbd08c'); for (const [x, y, r] of [[22, -24, 2.6], [25, -15, 1.8], [-24, -20, 2.2], [17, -31, 1.8]]) remplir(c, rond(x, y, r), VASE[2]);
    c.translate(0, -50); c.scale(1.12, 1.12); TETES[2](c);
    const q = new Path2D('M4 -22 L2 -35 L9 -29 L14 -38 L18 -28 L25 -32 L21 -19 Z'); c.fillStyle = OCRE; c.fill(q); c.lineWidth = 1.5; c.strokeStyle = NOIR; c.lineJoin = 'round'; c.stroke(q); c.restore(); mouche(c, -56, -30, 2.6); mouche(c, 58, -36, 0.5);
  },
  serpent: (c) => {
    const q = [[-40, 70], [30, 68], [46, 46], [0, 36], [-40, 20], [-26, -4], [20, -10], [34, -32], [10, -50]]; ligne(c, q, VASE[1], 22); ligne(c, q, VASE[0], 18);
    const r = createRng(60), s = contour(q, 14).slice(0, 8 * 14); for (const [x, y] of s) for (let i = 0; i < 3; i++) trait(c, x + r.range(-7, 7), y + r.range(-7, 7), 1.57 + r.range(-0.5, 0.5), r.range(2.5, 5), r.chance(0.5) ? VASE[1] : VASE[2], 1.1);
    for (let i = 6; i < s.length - 10; i += 12) { c.save(); c.translate(...s[i]); c.rotate(0.6); c.fillStyle = OCRE; c.fillRect(-3.5, -3.5, 7, 7); c.restore(); } pansement(c, 41, 52, 0.5);
    ligne(c, [[-40, -44], [-58, -40], [-66, -46]], '#a8473c', 2.6); ligne(c, [[-58, -40], [-64, -33]], '#a8473c', 2.6);
    poil(c, [[-44, -46], [-22, -62], [4, -68], [22, -54], [12, -38], [-18, -36]], VASE, 0, 61, 1.5); ligne(c, [[-43, -44], [-22, -42], [2, -46]], NOIR, 1.8); for (const x of [-38, -34]) remplir(c, rond(x, -50, 1.2), NOIR); yeux(c, -6, -64, 11.5, { p: [[-0.4, 0.3], [0.3, -0.1]] }); mouche(c, 50, -56, 0.5);
  },
};
