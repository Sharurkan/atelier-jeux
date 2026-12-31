// Le corps du héros, articulé : un maillage posé sur l'illustration, tiré par des os (bassin, buste, tête, jambes, épaule, coude).
// Les images d'un geste sont calculées une fois, à la demande, puis réutilisées : en jeu, il ne reste qu'une image à dessiner.
const ECH = 0.45; // taille des images calculées, par rapport à l'illustration
const X0 = -170, Y0 = -70, L = Math.ceil(930 * ECH), H = Math.ceil(1100 * ECH);
export const CADRE = [X0, Y0, L / ECH, H / ECH];
const PAS = 14; // maille

// Bout de la lame dans l'image, par tenue
export const POINTES = [[331, 714], [316, 727], [212, 848], [289, 867], [394, 767], [266, 895], [1, 973], [1, 973]];
// Articulations du bras armé et cou, dans l'image. devant : ce qui recouvre l'épaule.
const EPAULIERE = 'M463 149 L440 157 L420 179 L405 208 L397 246 L402 264 L415 275 L434 268 L449 271 L452 282 L451 298 L469 299 L473 315 L500 313 L527 320 L529 306 L521 300 L530 292 L525 280 L515 262 L526 250 L531 222 L537 195 L532 170 L528 195 L522 208 L513 212 L515 180 L508 150 L492 117 L499 150 L500 174 L490 183 L485 176 L478 187 L470 172 L467 151Z';
// Pour chaque bras : épaule S, coude E, main M. pres : le bras droit, qui tient l'épée. loin : le gauche.
const os = (S, E, M, S2, E2, M2, cou, devant) => ({ pres: { S, E, M }, loin: { S: S2, E: E2, M: M2 }, cou, devant });
const plaque = (dx, dy, k) => EPAULIERE.replace(/(-?\d+) (-?\d+)/g, (_, x, y) => `${Math.round(dx + (x - 465) * k - (y - 235) * k * 0.07)} ${Math.round(dy + (y - 235) * k + (x - 465) * k * 0.07)}`);
const OS = [
  os([496, 350], [496, 491], [431, 585], [350, 347], [320, 478], [302, 622], [395, 265]),
  os([486, 325], [505, 481], [428, 574], [338, 332], [300, 458], [290, 616], [390, 240]),
  os([508, 268], [512, 436], [428, 543], [336, 270], [302, 432], [290, 591], [400, 192]),
  os([514, 256], [516, 421], [509, 565], [322, 285], [296, 415], [287, 583], [398, 172], plaque(502, 247, 0.94)),
  os([507, 250], [517, 415], [510, 561], [322, 256], [294, 408], [286, 579], [395, 162]),
  os([514, 246], [518, 410], [511, 557], [320, 250], [292, 402], [285, 575], [395, 155], plaque(503, 233, 1.06)),
  os([478, 262], [500, 385], [486, 538], [338, 262], [360, 385], [346, 538], [385, 178], EPAULIERE),
  os([478, 262], [500, 385], [486, 538], [338, 262], [360, 385], [346, 538], [375, 165], EPAULIERE),
];
// Inclinaison des deux os au repos, vers l'avant. Les angles des poses sont absolus : 0 = bras pendant, 1,57 = à l'horizontale devant.
const penche = (A, B) => Math.atan2(A[0] - B[0], B[1] - A[1]);
for (const o of OS) for (const b of [o.pres, o.loin]) { b.t1 = penche(b.S, b.E); b.t2 = penche(b.E, b.M); b.l1 = Math.hypot(b.E[0] - b.S[0], b.E[1] - b.S[1]); b.l2 = Math.hypot(b.M[0] - b.E[0], b.M[1] - b.E[1]); }
/** Comment il tient son arme : à deux mains quand il débute et avec les très grandes lames, une dague par main pour l'Assassin. */
export const PRISE = ['deux', 'deux', 'une', 'une', 'dagues', 'une', 'deux', 'deux'];
// L'arme choisie passe avant celle de la tenue : prise, longueur de la main à la pointe, écart entre les deux mains.
let tenu = null;
/** À dire avant de calculer une pose. null : l'arme peinte avec la tenue. */
export const tient = (a) => { tenu = a; };
/** Sa façon de tenir. Les débutants serrent toujours une petite lame à deux mains. */
export const prise = (n) => (!tenu ? (n > 5 ? 'lourd' : PRISE[n]) : tenu.prise === 'une' && n < 2 ? 'deux' : tenu.prise);
const vers = ([mx, my], [px, py]) => { const k = tenu.long / Math.hypot(px - mx, py - my); return [mx + (px - mx) * k, my + (py - my) * k]; };
/** Bout de la lame dans l'illustration au repos. */
export const pointe = (n) => (tenu ? vers(OS[n].pres.M, POINTES[n]) : POINTES[n]);
const pointe2 = (M) => { const q = [M[0] - 116, M[1] + 206]; return tenu ? vers(M, q) : q; };

// Une pose : bx, by bassin ; bu buste ; tw torsion (largeur du buste) ; te tête ; ep, co épaule et coude ; la lame (angle total) ;
// e2, c2, l2 : les mêmes pour le bras gauche ; dm : la main gauche rejoint la poignée (0..1) ;
// pg, pd avancée des pieds gauche et droit de l'image ; tg, td leur levée ; ge genoux ; ca retard de la cape ; pl balayage à plat (la lame passe en profondeur, vue en raccourci). Angles positifs : vers l'avant et le haut.
const CLES = ['bx', 'by', 'bu', 'tw', 'te', 'ep', 'co', 'la', 'pg', 'pd', 'tg', 'td', 'ge', 'ca', 'pl', 'e2', 'c2', 'l2', 'dm'];
const P = (o) => ({ bx: 0, by: 0, bu: 0, tw: 1, te: 0, ep: 0, co: 0, la: 0, pg: 0, pd: 0, tg: 0, td: 0, ge: 0, ca: 0, pl: 0, e2: 0, c2: 0, l2: 0, dm: 0, ...o });
const REPOS = OS.map(({ pres: a, loin: b }) => P({ ep: a.t1, co: a.t2 - a.t1, e2: b.t1, c2: b.t2 - b.t1 }));
// Débutant : en combat, il garde sa petite lame à deux mains devant lui
export const GARDE = P({ bx: 6, by: 20, bu: -0.05, te: 0.04, ep: 1.3, co: 0.35, la: 2.1, e2: 0.6, c2: 0.8, dm: 1, pg: -44, pd: 26, ge: 20 });
const debut = (n) => (n < 2 && prise(n) !== 'dagues' ? GARDE : REPOS[n]);
// armé, frappe, suite
const GESTES = [
  [P({ bx: 34, by: 14, bu: 0.15, tw: 0.88, te: -0.08, ep: 2.87, co: 0.57, la: 3.5, pg: -34, tg: 26, pd: 34, ge: 18, ca: -18 }), // de haut en bas
    P({ bx: -58, by: 50, bu: -0.3, tw: 1.06, te: 0.16, ep: 1.05, co: 0.2, la: 0.45, pg: -140, pd: 74, td: 14, ge: 48, ca: 70 }),
    P({ bx: -54, by: 60, bu: -0.36, tw: 1.04, te: 0.2, ep: 0.75, co: 0.25, la: 0.25, pg: -140, pd: 74, td: 14, ge: 54, ca: 40 })],
  [P({ bx: 40, by: 26, bu: 0.1, tw: 0.8, te: -0.06, ep: 0.05, co: 2.3, la: 3.7, pl: 0.7, pg: -26, tg: 14, pd: 46, ge: 28, ca: -16 }), // de taille, à l'horizontale : jamais vers le sol
    P({ bx: -66, by: 38, bu: -0.2, tw: 1.1, te: 0.12, ep: 1.5, co: 0.17, la: 0.95, pl: 0.7, pg: -148, pd: 78, td: 18, ge: 42, ca: 80 }),
    P({ bx: -60, by: 36, bu: -0.22, tw: 1.12, te: 0.14, ep: 1.35, co: 0.2, la: 0.7, pl: 0.7, pg: -146, pd: 76, td: 18, ge: 42, ca: 46 })],
  [P({ bx: 46, by: 34, bu: 0.13, tw: 0.84, te: -0.08, ep: -0.85, co: 2, la: 0.95, pg: -20, tg: 10, pd: 60, ge: 34, ca: -14 }), // d'estoc
    P({ bx: -88, by: 60, bu: -0.36, tw: 1.08, te: 0.24, ep: 1.6, co: 0.12, la: 0.95, pg: -178, pd: 96, td: 26, ge: 56, ca: 86 }),
    P({ bx: -78, by: 58, bu: -0.32, tw: 1.06, te: 0.22, ep: 1.48, co: 0.18, la: 0.85, pg: -174, pd: 92, td: 24, ge: 54, ca: 50 })],
];
// Le bras gauche, selon la prise. Une main : il fait balancier. Deux mains : il suit la poignée. Dagues : il frappe juste après le droit.
const avec = (f) => GESTES.map((g, c) => g.map((p, m) => ({ ...p, ...f(c, m, p) })));
const GAUCHE = [{ e2: 0.15, c2: 0.6 }, { e2: -0.4, c2: 0.55 }, { e2: -0.3, c2: 0.55 }];
const DAGUES = [
  [{ e2: -0.2, c2: 0.9, l2: 0.5 }, { e2: 2.5, c2: 0.8, l2: 3.1 }, { ep: 0.2, co: 1, la: 0.5, e2: 1.15, c2: 0.15, l2: 0.6, bu: -0.3 }],
  [{ e2: -0.3, c2: 1, l2: 0.4 }, { e2: -0.7, c2: 2, l2: 1.1 }, { ep: 0.1, co: 1.3, la: 0.9, e2: 1.6, c2: 0.1, l2: 1.05, bu: -0.3 }],
  [{ e2: -0.6, c2: 1.9, l2: 1.1 }, { e2: 1.3, c2: 0.15, l2: 0.75 }, { e2: 1.2, c2: 0.2, l2: 0.7 }], // les deux ensemble
];
const COUPS = {
  une: avec((c, m) => GAUCHE[m]),
  dagues: avec((c, m) => DAGUES[c][m]),
  deux: avec(() => ({ e2: 0.9, c2: 0.5, dm: 1 })),
};
// Les très grandes lames pèsent : plus d'élan, et il finit plus bas
COUPS.lourd = COUPS.deux.map((g) => g.map((p, m) => ({ ...p, bu: p.bu * (m ? 1.15 : 1.5), by: p.by + (m ? 14 : 4), ge: p.ge + 10, ca: p.ca * 1.2 })));
// Petite lame à deux mains : les mains restent loin devant, sinon le bras gauche disparaît derrière le buste et on croit qu'il n'en a qu'une
[[0, 2, { ep: 1.2, co: 0.2, la: 0.7 }], [1, 0, { ep: 1.05, co: 1 }], [2, 0, { ep: 0.95, co: 0.8, la: 1.5 }]].forEach(([c, m, p]) => Object.assign(COUPS.deux[c][m], p));
const doux = (q) => q * q * (3 - 2 * q);
const entre = (a, b, q, r = {}) => { for (const c of CLES) r[c] = a[c] + (b[c] - a[c]) * q; return r; };
/** Pose à l'instant k (0..1) du coup. L'impact des règles tombe à 0,38. */
export function poseCoup(combo, k, n = 0) {
  const [arme, frappe, suite] = COUPS[prise(n)][combo % 3], repos = debut(n);
  if (k <= 0 || k >= 1) return repos;
  if (k < 0.22) return entre(repos, arme, 1 - (1 - k / 0.22) ** 2);
  if (k < 0.28) return arme;
  if (k < 0.38) return entre(arme, frappe, ((k - 0.28) / 0.1) ** 1.6);
  if (k < 0.56) return entre(frappe, suite, 1 - (1 - (k - 0.38) / 0.18) ** 2);
  return entre(suite, repos, doux((k - 0.56) / 0.44));
}
/** Pose de course, q : place dans la foulée (0..1). */
function poseCourse(q, n) {
  const a = q * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), serre = prise(n), deux = serre !== 'dagues' && n < 2; // petite lame à deux mains : elle reste devant lui
  return P({ bx: -14, by: 16 + 12 * Math.cos(a * 2), bu: -0.24, tw: 1 + 0.05 * s, te: 0.14, ep: deux ? 1.25 - 0.1 * s : -0.15 - 0.3 * s, co: deux ? 0.4 : 1.1, la: (deux ? 1.9 : 0.75) - 0.12 * s, pg: -26 - 112 * s, pd: 26 + 112 * s, tg: 74 * Math.max(0, c), td: 74 * Math.max(0, -c), ge: 34, ca: 78 + 16 * s, e2: -0.1 + 0.55 * s, c2: 1, l2: serre === 'dagues' ? 0.7 : 0, dm: serre === 'deux' || serre === 'lourd' ? 1 : 0 });
}

const pas = (a, b, v) => { const q = (v - a) / (b - a); return q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q); };
const tour = (x, y, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]; };
// Ligne entre les deux jambes, à chaque hauteur : [y, x]. En pantalon, coupure nette ; sous un manteau, le tissu se partage en douceur.
const ENTRE = [[[600, 408], [660, 412], [700, 417], [740, 429], [780, 442], [940, 446], [1022, 448]], [[600, 404], [700, 421], [780, 443], [900, 454], [1022, 462]], [[600, 392], [820, 400], [860, 432], [900, 425], [940, 402], [1022, 402]]];
function milieuJambes(y, n) { const l = ENTRE[n === 0 ? 0 : n < 3 ? 1 : 2]; if (y <= l[0][0]) return l[0][1]; let i = 1; while (i < l.length - 1 && l[i][0] < y) i++; const [a, b] = l[i - 1], [c, d] = l[i]; return b + (d - b) * Math.min(1, (y - a) / (c - a)); }
const haut = (y) => 1 - pas(270, 520, y);
const FOURCHE = [656, 640, 612]; // en pantalon, sous cette hauteur, chaque jambe est une pièce à part
const BAS = [48, 34, 0, 0, 0, 0, 0, 0]; // l'entrejambe est plus bas sur les deux premières tenues
/** Où va un point du corps. */
function corps(x, y, p, n, jambe = -1) {
  const { cou } = OS[n];
  const cape = n > 4 && y < 700 ? pas(252, 200, x) * (y > 470 && n > 5 ? pas(212, 196, x) : 1) : 0;
  let u = Math.max(haut(y), cape * 0.8), X = 400 + (x - 400) * (1 + (p.tw - 1) * u), Y = y;
  const tete = pas(cou[1] + 14, cou[1] - 22, y) * pas(462, 440, x);
  if (tete) { const [a, b] = tour(X, Y, cou[0], cou[1], p.te); X += (a - X) * tete; Y += (b - Y) * tete; }
  [X, Y] = tour(X, Y, 400, 500, p.bu * u);
  const b = 1 - pas(560, 960, y) * (1 - cape), v = pas(490 + BAS[n] * 2, 860, y) * (1 - cape), m = milieuJambes(y, n), w = n < 3 ? 40 - 34 * pas(560 + BAS[n], 650 + BAS[n], y) : 40 - 26 * pas(800, 900, y), d = jambe < 0 ? pas(m - w, m + w, x) : jambe;
  X += p.bx * b + (p.pg * (1 - d) + p.pd * d) * v;
  Y += p.by * b - (p.tg * (1 - d) + p.td * d) * pas(620, 900, y) * (1 - cape);
  const g = Math.exp(-(((y - 715) / 105) ** 2)) * (1 - cape);
  X -= p.ge * g * (1 - 0.45 * d); // les genoux partent vers l'avant
  if (cape) { const e = cape * ((252 - x) / 252) ** 1.2; Y -= p.ca * e * 1.5; X += p.ca * e * 0.35; }
  if (n > 2 && y > 560 && x > 470) X += p.ca * 0.7 * pas(470, 580, x) * pas(560, 800, y); // le pan arrière traîne
  return [X, Y];
}
/** Les deux os d'un bras dans cette pose : épaule s, tour du bras a, coude e, tour de l'avant-bras b, étirement k. */
function brasPres(p, n) {
  const o = OS[n].pres, u = p.bu * haut(o.S[1]), s = corps(o.S[0], o.S[1], p, n), a = p.ep - o.t1 + u;
  return { o, s, a, e: tour(o.E[0] - o.S[0] + s[0], o.E[1] - o.S[1] + s[1], s[0], s[1], a), b: p.ep + p.co - o.t2 + u, k: 1 };
}
const bout = ({ o, e, b, k }) => tour((o.M[0] - o.E[0]) * k + e[0], (o.M[1] - o.E[1]) * k + e[1], e[0], e[1], b);
function brasLoin(p, n) {
  const o = OS[n].loin, u = p.bu * haut(o.S[1]), s = corps(o.S[0], o.S[1], p, n), a = p.e2 - o.t1 + u;
  const l = { o, s, a, e: tour(o.E[0] - o.S[0] + s[0], o.E[1] - o.S[1] + s[1], s[0], s[1], a), b: p.e2 + p.c2 - o.t2 + u, k: 1 };
  if (p.dm < 0.01) return l;
  // deux mains : la gauche va chercher la poignée, le coude se place tout seul. Poignée proche : le bras est vu un peu en raccourci (k < 1)
  const m = main(p, n), libre = bout(l), r = (tenu ? tenu.ecart : n > 5 ? 46 : 25) / Math.hypot(m.X, m.Y), x = libre[0] + (m.x - m.X * r - libre[0]) * p.dm, y = libre[1] + (m.y - m.Y * r - libre[1]) * p.dm;
  const dx = x - s[0], dy = y - s[1], d = Math.max(Math.hypot(dx, dy), Math.abs(o.l1 - o.l2) + 6), k = Math.min(1.3, Math.max(0.85, d / ((o.l1 + o.l2) * 0.9))), A = o.l1 * k, B = o.l2 * k;
  const c = Math.acos(Math.max(-1, Math.min(1, (A * A + d * d - B * B) / (2 * A * d)))), t = Math.atan2(dy, dx);
  const e = [s[0] + Math.cos(t - c) * A, s[1] + Math.sin(t - c) * A]; // un coude ne plie que dans un sens : main basse, il est en arrière, caché par le buste ; main haute, il est devant
  const vers = (P0, P1, Q0, Q1) => Math.atan2(Q1[1] - Q0[1], Q1[0] - Q0[0]) - Math.atan2(P1[1] - P0[1], P1[0] - P0[0]);
  return { o, s, a: vers(o.S, o.E, s, e), e, b: vers(o.E, o.M, e, [x, y]), k };
}
const lame = (m, angle, plat, [mx, my], [px, py]) => {
  const x = px - mx, y = py - my, X = x * Math.cos(angle) - y * Math.sin(angle), Y = (x * Math.sin(angle) + y * Math.cos(angle)) * (1 - plat);
  return { x: m[0], y: m[1], X, Y, axe: Math.atan2(Y, X), repos: Math.atan2(y, x), long: Math.hypot(X, Y) / Math.hypot(x, y) }; // X, Y : de la main à la pointe
};
/** Main droite : position, tour de la main, et l'épée qu'elle tient. */
export function main(p, n) {
  const q = brasPres(p, n);
  return { ...lame(bout(q), p.la + p.bu * 0.5, p.pl, q.o.M, pointe(n)), avant: q.b };
}
/** Main gauche, et sa dague s'il en a une. */
export function mainGauche(p, n) {
  const q = brasLoin(p, n), M = q.o.M;
  return { ...lame(bout(q), p.l2 + p.bu * 0.5, 0, M, pointe2(M)), avant: q.b };
}
/** Un point du corps et l'angle du buste à sa hauteur : pour le regard. */
export const attache = (p, n, [x, y]) => { const [a, b] = corps(x, y, p, n); return [a, b, p.bu * haut(y)]; };

// ---------- Calcul d'une image ----------
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const lit = (img, forme) => {
  const w = Math.round(706 * ECH), h = Math.round(1022 * ECH), c = toile(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.scale(ECH, ECH);
  if (forme) g.clip(new Path2D(forme));
  g.drawImage(img, 0, 0, 706, 1022);
  return { w, h, d: g.getImageData(0, 0, w, h).data };
};
/** Détache les deux jambes d'un pantalon, sinon la maille étire le vide entre elles. */
function separe(src, n) {
  const { w, h, d } = src, j = [0, 1].map(() => ({ w, h, d: new Uint8ClampedArray(d.length) }));
  for (let y = Math.round(FOURCHE[n] * ECH); y < h; y++) { const m = milieuJambes(y / ECH, n) * ECH; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, q = j[x > m ? 0 : 1].d; for (let c = 0; c < 4; c++) { q[i + c] = d[i + c]; if (y > FOURCHE[n] * ECH + 2) d[i + c] = 0; } } }
  src.jambes = j;
  return src;
}
/** Pose un triangle de l'image source sur l'image calculée (couleurs multipliées par l'opacité). */
function triangle(out, src, a, b, c) { // sommets : [x, y, u, v]
  const D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (Math.abs(D) < 0.01) return;
  const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))), x1 = Math.min(L - 1, Math.floor(Math.max(a[0], b[0], c[0])));
  const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))), y1 = Math.min(H - 1, Math.floor(Math.max(a[1], b[1], c[1])));
  const { w, h, d } = src;
  const e = -0.0005;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const s = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D, t = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D;
    if (s < e || t < e || s + t > 1 - e) continue;
    const u = a[2] + (b[2] - a[2]) * s + (c[2] - a[2]) * t, v = a[3] + (b[3] - a[3]) * s + (c[3] - a[3]) * t;
    const U = Math.min(w - 2, Math.max(0, u | 0)), V = Math.min(h - 2, Math.max(0, v | 0)), fu = Math.min(1, Math.max(0, u - U)), fv = Math.min(1, Math.max(0, v - V));
    const i = (V * w + U) * 4, j = i + w * 4;
    const p = (1 - fu) * (1 - fv) * d[i + 3], q = fu * (1 - fv) * d[i + 7], r = (1 - fu) * fv * d[j + 3], z = fu * fv * d[j + 7], al = p + q + r + z;
    if (al < 1) continue;
    const o = (y * L + x) * 4, k = 1 - al / 255;
    out[o] = (p * d[i] + q * d[i + 4] + r * d[j] + z * d[j + 4]) / 255 + out[o] * k;
    out[o + 1] = (p * d[i + 1] + q * d[i + 5] + r * d[j + 1] + z * d[j + 5]) / 255 + out[o + 1] * k;
    out[o + 2] = (p * d[i + 2] + q * d[i + 6] + r * d[j + 2] + z * d[j + 6]) / 255 + out[o + 2] * k;
    out[o + 3] = al + out[o + 3] * k;
  }
}
function couche(out, src, ou) {
  const nx = Math.ceil(706 / PAS), ny = Math.ceil(1022 / PAS), S = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = i * PAS, y = j * PAS, [X, Y] = ou(x, y); S.push([(X - X0) * ECH, (Y - Y0) * ECH, x * ECH - 0.5, y * ECH - 0.5]); }
  const pleine = src.pleine ??= Array.from({ length: nx * ny }, (_, q) => { const i = q % nx, j = (q / nx) | 0; for (let y = Math.floor(j * PAS * ECH) - 1; y <= (j + 1) * PAS * ECH + 1; y++) for (let x = Math.floor(i * PAS * ECH) - 1; x <= (i + 1) * PAS * ECH + 1; x++) if (x >= 0 && y >= 0 && x < src.w && y < src.h && src.d[(y * src.w + x) * 4 + 3] > 3) return true; return false; });
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!pleine[j * nx + i]) continue;
    const q = j * (nx + 1) + i;
    triangle(out, src, S[q], S[q + 1], S[q + nx + 1]); triangle(out, src, S[q + 1], S[q + nx + 2], S[q + nx + 1]);
  }
}
const f1 = new Float32Array(L * H), f2 = new Float32Array(L * H);
function floute(a, b, r) { // moyenne glissante, lignes puis colonnes
  const k = 1 / (2 * r + 1);
  for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x < L; x++) { if (x + r < L) s += a[y * L + x + r]; if (x - r - 1 >= 0) s -= a[y * L + x - r - 1]; if (x >= 0) b[y * L + x] = s * k; } }
  for (let x = 0; x < L; x++) { let s = 0; for (let y = -r; y < H; y++) { if (y + r < H) s += b[(y + r) * L + x]; if (y - r - 1 >= 0) s -= b[(y - r - 1) * L + x]; if (y >= 0) a[y * L + x] = s * k; } }
}
const tampon = new Float32Array(L * H * 4);
function calcule(n, sources, p, cerne) {
  tampon.fill(0);
  const [tronc, membre, loin, devant] = sources, ici = (x, y) => corps(x, y, p, n);
  const bras = (src, { o: { S, E, l1 }, s, a, e, b, k }, gros) => {
    const lx = E[0] - S[0], ly = E[1] - S[1], ux = -ly / l1, uy = lx / l1;
    couche(tampon, src, (x0, y0) => {
      const t = (x0 - S[0]) * ux + (y0 - S[1]) * uy, g = (gros - 1) * (1 - 0.65 * pas(E[1] - 20, E[1] + 90, y0)), x = x0 + ux * t * g, y = y0 + uy * t * g;
      const q = pas(-26, 26, ((x - E[0]) * lx + (y - E[1]) * ly) / l1);
      const A = tour((x - S[0]) * k + s[0], (y - S[1]) * k + s[1], s[0], s[1], a), B = tour((x - E[0]) * k + e[0], (y - E[1]) * k + e[1], e[0], e[1], b);
      const r = [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q];
      if (src !== loin || a >= 0 || a < -1.6) return r; // sous -1,6, c'est un bras levé
      const z = 1 - pas(0, 90, ((x - S[0]) * lx + (y - S[1]) * ly) / l1), c = ici(x, y); // bras en arrière : le haut de la manche reste cousu à l'épaule
      return [r[0] + (c[0] - r[0]) * z, r[1] + (c[1] - r[1]) * z];
    });
  };
  const bg = brasLoin(p, n), dessus = n > 4 && bout(bg)[1] > bg.s[1] + 50; // le bras gauche est derrière le corps ; baissé, il passe devant la cape
  // sa manche, à demi cachée sur l'illustration, retrouve sa largeur quand il bouge
  const gauche = () => bras(loin, bg, 1 + (n > 2 && n < 6 ? 0.22 : 0) * Math.min(1, Math.abs(bg.a) + Math.abs(bg.b - bg.a) * 0.5));
  if (!dessus) gauche();
  if (tronc.jambes) tronc.jambes.forEach((j, i) => couche(tampon, j, (x, y) => corps(x, y, p, n, 1 - i))); // la droite, puis la gauche devant
  couche(tampon, tronc, ici);
  if (dessus) gauche();
  bras(membre, brasPres(p, n), 1);
  if (devant) couche(tampon, devant, ici);
  if (cerne) { // contour de lumière, derrière
    for (let i = 0; i < L * H; i++) f1[i] = tampon[i * 4 + 3];
    floute(f1, f2, 3);
    for (let i = 0; i < L * H; i++) { const k = 1 - tampon[i * 4 + 3] / 255, v = Math.min(255, f1[i] * 2.1) * k; if (v < 1) continue; const q = v / 255; for (let c = 0; c < 3; c++) tampon[i * 4 + c] += cerne[c] * q; tampon[i * 4 + 3] += v; }
  }
  const c = toile(L, H), g = c.getContext('2d'), im = g.createImageData(L, H);
  for (let i = 0; i < L * H * 4; i += 4) { const al = tampon[i + 3]; if (al < 1) continue; const k = 255 / al; im.data[i] = tampon[i] * k; im.data[i + 1] = tampon[i + 1] * k; im.data[i + 2] = tampon[i + 2] * k; im.data[i + 3] = al; }
  g.putImageData(im, 0, 0);
  return c;
}

// ---------- Réserve ----------
const TEMPS = [0.05, 0.11, 0.18, 0.26, 0.31, 0.345, 0.39, 0.43, 0.48, 0.6, 0.72, 0.84]; // plus serré pendant la frappe
const FOULEE = 8;
const reserves = []; // deux personnages au plus : le héros et son rival
const couleur = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function reserve(n, tronc, membre, loin, cerne) {
  let r = reserves.find((q) => q.tronc === tronc);
  const cle = `${prise(n)}${tenu?.ecart ?? ''}`; // une autre prise : ses gestes sont à refaire
  if (r) { if (r.cle !== cle) { r.cle = cle; r.images.clear(); } return r; }
  if (reserves.length > 1) reserves.shift();
  r = { n, tronc, cle, images: new Map(), cerne: cerne && couleur(cerne), sources: [n < 3 ? separe(lit(tronc), n) : lit(tronc), lit(membre), lit(loin), OS[n].devant && lit(tronc, OS[n].devant)] };
  reserves.push(r);
  return r;
}
/** Son film est là : les gestes calculés en attendant ne servent plus. */
export const oublie = (n, heros) => { const i = reserves.findIndex((r) => r.n === n && !!r.cerne === heros); if (i >= 0) reserves.splice(i, 1); };
const image = (r, cle, p) => { let c = r.images.get(cle); if (!c) r.images.set(cle, c = calcule(r.n, r.sources, p, r.cerne)); return c; };

/** Débutant en combat : la garde à deux mains remplace l'illustration au repos. */
export const garde = (n, tronc, membre, loin, cerne) => ({ img: image(reserve(n, tronc, membre, loin, cerne), 'garde', GARDE), p: GARDE });
/** Il tend la main gauche devant lui, l'arme basse : « Lève-toi ». */
export function appel(n, tronc, membre, loin, cerne) {
  const p = P({ ...debut(n), bx: 4, by: 12, bu: -0.07, te: 0.05, ep: -0.1, co: 0.35, la: 0.5, e2: 1.72, c2: 0.12, l2: 0.6, dm: 0, pg: -46, pd: 40, ge: 14, ca: 26 });
  return { img: image(reserve(n, tronc, membre, loin, cerne), 'appel', p), p };
}
/** Image et pose du coup à l'instant k, ou null au tout début et à la toute fin (l'illustration au repos suffit). */
export function coupArticule(n, tronc, membre, loin, cerne, combo, k) {
  if (n > 1 && (k < 0.03 || k > 0.92)) return null;
  if (k < 0.03 || k > 0.92) return garde(n, tronc, membre, loin, cerne);
  let i = 0;
  while (i < TEMPS.length - 1 && Math.abs(TEMPS[i + 1] - k) < Math.abs(TEMPS[i] - k)) i++;
  const p = poseCoup(combo, TEMPS[i], n);
  return { img: image(reserve(n, tronc, membre, loin, cerne), `${combo % 3}/${i}`, p), p };
}
export function courseArticulee(n, tronc, membre, loin, cerne, t) {
  const i = Math.floor(t * 11.5) % FOULEE, p = poseCourse(i / FOULEE, n);
  return { img: image(reserve(n, tronc, membre, loin, cerne), `c${i}`, p), p };
}
/** Prépare une image d'avance (à appeler quand le héros est tranquille). */
let attente = 0;
export function prepare(n, tronc, membre, loin, cerne) {
  if (++attente % 5) return false; // une image de temps en temps : le jeu ne saccade pas
  const r = reserve(n, tronc, membre, loin, cerne);
  for (let c = 0; c < 3; c++) for (let i = 0; i < TEMPS.length; i++) if (!r.images.has(`${c}/${i}`)) { image(r, `${c}/${i}`, poseCoup(c, TEMPS[i], n)); return true; }
  for (let i = 0; i < FOULEE; i++) if (!r.images.has(`c${i}`)) { image(r, `c${i}`, poseCourse(i / FOULEE, n)); return true; }
  return false;
}
