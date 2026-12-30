// Les poses des loups. Le loup regarde à gauche, y vers le bas. Angles : 0 = vers le sol, positif = vers l'avant.
// Une patte : [os du haut, os du milieu, os du pied], en angles absolus dans le corps (avant) ou dans l'image (arrière).
const H = [510, 215], N = [186, 150]; // hanche (le corps bascule autour) et nuque
const tourne = ([x, y], [a, b], t) => { const c = Math.cos(t), s = Math.sin(t), u = x - a, v = y - b; return [a + c * u - s * v, b + s * u + c * v]; };
const plus = (a, b) => [a[0] + b[0], a[1] + b[1]], dir = (t, l = 1) => [-Math.sin(t) * l, Math.cos(t) * l], angle = (a, b) => Math.atan2(a[0] - b[0], b[1] - a[1]), long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// attache, puis les trois points au repos et en attaque (les deux images fixes)
const PATTES = {
  A: { S: [286, 196], P: [[[336, 262], [270, 336], [246, 364]], [[268, 252], [184, 300], [150, 312]]], F: [[-1, .12], [-1, .1]] },
  B: { S: [246, 216], P: [[[238, 280], [166, 326], [120, 346]], [[206, 238], [128, 268], [94, 272]]], F: [[-1, .12], [-1, .12]] },
  D: { S: [506, 206], P: [[[520, 276], [584, 290], [596, 352]], [[540, 282], [612, 300], [640, 356]]], F: [[-1, .1], [-1, .1]] },
  G: { S: [476, 214], P: [[[424, 272], [466, 304], [436, 352]], [[470, 284], [534, 322], [548, 366]]], F: [[-1, .1], [-1, .1]] },
};
for (const q of Object.values(PATTES)) { const [a, b, c] = q.P[0]; q.l = [long(q.S, a), long(a, b), long(b, c)]; q.t = [angle(q.S, a), angle(a, b), angle(b, c)]; }
const unite = ([x, y]) => { const n = Math.hypot(x, y); return [x / n, y / n]; };
/** Les deux images fixes : 0 repos, 1 attaque. */
/** Pose fixe d'un loup qui a sa propre tenue : 0 repos, 1 attaque. */
export const posture = (B, p) => pose({ ...B.tenue[p], ...(p ? {} : pieds(B)) });
export const os = (B, p) => (B.tenue ? posture(B, p).uni : fixe(B, p));
const pieds = (B) => Object.fromEntries('ABDG'.split('').map((k) => [k, { au: plus(PATTES[k].P[0][2], [B.appuis?.[k] ?? 0, 0]) }])); // les pieds au repos, écartés ou non
const fixe = (B, pose) => ({ rc: B.rotc * pose, rt: B.rott[pose], rq: .16 * pose, rb: 0, dep: [0, 0], ...Object.fromEntries(Object.entries(PATTES).flatMap(([k, q]) => [...q.P[pose].map((p, i) => [`p${k}${i + 1}`, p]), [`p${k}F`, unite(q.F[pose])]])) });

const SOL = 360; // hauteur du pied posé
/** p : { rc bascule, rt tête, rq queue, rb dos rond (positif) ou creux, dx, dy, jaw, A, B, D, G : trois angles, ou { au: [x, y] } pour un pied posé au sol ; leve : hauteur au-dessus du sol } */
function pose(p) {
  const { rc = 0, rt = 0, rq = 0, rb = 0, dx = 0, jaw = .12 } = p; let dy = p.dy ?? 0;
  const monde = (k, q) => (k === 'A' || k === 'B' ? tourne(q, H, -rc) : q), dedans = (k, q) => (k === 'A' || k === 'B' ? tourne(q, H, rc) : q);
  const pts = {}, libre = (k, [a, b, c]) => { const { S, l } = PATTES[k], e = plus(S, dir(a, l[0])), f = plus(e, dir(b, l[1])); return [e, f, plus(f, dir(c, l[2]))]; };
  for (const k of 'ABDG') if (Array.isArray(p[k])) pts[k] = libre(k, p[k]);
  if (p.leve !== undefined) dy = SOL - p.leve - Math.max(...Object.entries(pts).map(([k, q]) => monde(k, q[2])[1])); // le pied le plus bas touche le sol
  for (const k of 'ABDG') if (!pts[k]) { // pied posé : le pied garde son angle, les deux autres os se placent
    const { S, l, t } = PATTES[k], M = dedans(k, [p[k].au[0] - dx, p[k].au[1] - dy]), w = plus(M, dir(t[2] + (p[k].t ?? 0), -l[2])), d = Math.min(long(S, w), (l[0] + l[1]) * .995), c = Math.acos(Math.max(-1, Math.min(1, (l[0] ** 2 + d * d - l[1] ** 2) / (2 * l[0] * d)))), a = angle(S, w), sens = Math.sign(a - t[0]) || 1;
    const e = plus(S, dir(a - c * sens, l[0])); pts[k] = [e, w, M];
  }
  const uni = { rc, rt, rq, rb, jaw, dep: [dx, dy] };
  for (const k of 'ABDG') { pts[k].forEach((q, i) => { uni[`p${k}${i + 1}`] = q; }); const t = p.T ? p.T[k] : Array.isArray(p[k]) ? Math.max(-1.35, Math.min(.35, p[k][2] * .85 - .1)) : 0; uni[`p${k}F`] = unite([-Math.cos(t), .11 - Math.sin(t)]); }
  const corps = (q) => plus(tourne(q, H, -rc), [dx, dy]);
  return { pts, uni, corps, tete: (q) => corps(tourne(q, N, -rt)), tour: +(-rc - rt).toFixed(3) };
}
const POSES = Object.fromEntries(Object.entries(PATTES).map(([k, q]) => [k, { au: q.P[0][2] }])); // les quatre pieds au repos

// Galop : huit temps par patte. Les arrières poussent quand les avant s'étirent.
const AVANT = [[.2, .75, .75], [-.15, .3, .35], [-.5, .05, .1], [-.85, -.45, -.4], [-.9, -.75, -1.5], [-.75, .25, -1.3], [-.15, .95, -.1], [.35, 1.05, .95]];
const ARRIERE = [[1, -.15, .8], [.75, -.5, .35], [.3, -.85, 0], [-.1, -1, -.35], [-.5, -1.1, -.75], [-.35, -1.4, -1.25], [.35, -1.45, -.7], [.9, -.8, .35]];
const temps = (T, f) => { const n = T.length, u = ((f % 1) + 1) % 1 * n, i = Math.floor(u), k = u - i, p = [T[(i + n - 1) % n], T[i], T[(i + 1) % n], T[(i + 2) % n]]; return [0, 1, 2].map((j) => { const [a, b, c, d] = p.map((q) => q[j]); return b + k * .5 * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); }); };
const galop = (f) => { const s = Math.sin((f - .06) * Math.PI * 2), rc = -.05 - .09 * s; return pose({ rc, rt: -rc * .75 - .02, rq: .12 + .16 * Math.cos(f * Math.PI * 2), jaw: .05, rb: 5 + 13 * Math.cos((f + .04) * Math.PI * 2), D: temps(ARRIERE, f), G: temps(ARRIERE, f - .11), A: temps(AVANT, f + .5), B: temps(AVANT, f + .39), leve: 10 * Math.max(0, Math.sin(f * Math.PI * 4 - 2.2)) }); };

// Un mouvement continu : quelques poses clés, chacune à son moment, et une courbe lisse entre elles.
// moment : celui du coup dans le jeu, de -1 (il se ramasse) à 0 (les dégâts tombent) puis 0,92 (il est revenu).
const cle = (p) => { // toute pose, pieds posés ou non, ramenée à des angles
  const q = pose(p), n = { rc: 0, rt: 0, rq: 0, rb: 0, dx: 0, jaw: .12, leve: 0, ...p };
  const v = [n.rc, n.rt, n.rq, n.rb, n.dx, n.jaw, n.leve ?? 0];
  for (const k of 'ABDG') { const { S } = PATTES[k], [a, b, c] = q.pts[k]; v.push(angle(S, a), angle(a, b), angle(b, c), Array.isArray(p[k]) ? Math.max(-1.35, Math.min(.35, p[k][2] * .85 - .1)) : 0); }
  return v;
};
function continu(cles, n) {
  const T = cles.map((c) => c[0]), V = cles.map((c) => cle(c[1])), N = V.length;
  const pente = (i, j) => (i === 0 || i === N - 1 ? 0 : (V[i + 1][j] - V[i - 1][j]) / (T[i + 1] - T[i - 1]));
  return Array.from({ length: n }, (_, m) => {
    const t = -1 + (m + .5) * 1.92 / n; let i = 0; while (i < N - 2 && t > T[i + 1]) i++;
    const d = T[i + 1] - T[i], k = (t - T[i]) / d, a = k * k * (3 - 2 * k), b = k * (1 - k) ** 2 * d, c = k * k * (k - 1) * d;
    const v = V[i].map((x, j) => x + (V[i + 1][j] - x) * a + pente(i, j) * b + pente(i + 1, j) * c), P = { T: {} };
    ['A', 'B', 'D', 'G'].forEach((q, j) => { const o = 7 + j * 4; P[q] = [v[o], v[o + 1], v[o + 2]]; P.T[q] = v[o + 3]; });
    return pose({ ...P, rc: v[0], rt: v[1], rq: v[2], rb: v[3], dx: v[4], jaw: v[5], leve: Math.max(0, v[6]) });
  });
}
/** Le bond : il se ramasse sur l'arrière, se détend, s'étire le dos creux, mord, retombe sur l'avant et ramène l'arrière sous lui. */
const bond = (garde) => [
  [-1, garde],
  [-.76, { ...garde, dy: (garde.dy ?? 0) + 30, dx: 34, rc: .1, rt: .06, rq: .42, rb: 15, jaw: .1 }],
  [-.44, { dx: 6, rc: -.36, rt: .2, rq: .1, rb: 2, jaw: .06, A: [-.1, 1.15, -.1], B: [.3, 1.5, .5], D: [-.35, -.95, -.45], G: [-.1, -.95, -.3], leve: 0 }],
  [-.26, { dx: -8, rc: -.3, rt: .12, rq: -.3, rb: -15, jaw: -.12, A: [.6, 1.5, 1], B: [1, 1.7, 1.5], D: [-.85, -1.3, -1.25], G: [-.6, -1.25, -1.05], leve: 12 }],
  [-.05, { dx: -16, rc: -.13, rt: -.02, rq: -.28, rb: -17, jaw: -.42, A: [1.05, 1.35, 1.25], B: [1.2, 1.4, 1.4], D: [-.85, -1.5, -1.4], G: [-.45, -1.5, -1.15], leve: 18 }],
  [.1, { dx: -14, rc: .02, rt: -.2, rq: -.05, rb: -2, jaw: .34, A: [.75, .95, .7], B: [1, 1.1, 1], D: [-.3, -1.5, -.9], G: [.05, -1.4, -.55], leve: 16 }],
  [.32, { dx: -4, rc: .15, rt: -.14, rq: .3, rb: 18, jaw: .16, A: [.3, .5, .2], B: [.55, .75, .5], D: [.45, -1.15, .1], G: [.75, -.95, .35], leve: 5 }],
  [.54, { dx: 8, rc: .14, rt: -.04, rq: .5, rb: 21, jaw: .1, A: [-.2, .6, .15], B: [.05, .75, .3], D: [.8, -.55, .4], G: [1, -.45, .55], leve: 0 }],
  [.74, { ...garde, dy: (garde.dy ?? 0) + 20, dx: 6, rc: .05, rt: .03, rq: .24, rb: 9, jaw: .08 }],
  [.92, garde],
];
/** Vieux Croc : il se dresse de tout son poids, puis s'abat, et le sol le fait plier. */
const ecrase = (garde) => [
  [-1, garde],
  [-.78, { ...garde, dy: (garde.dy ?? 0) + 22, dx: 22, rc: .06, rt: .1, rq: .3, rb: 13, jaw: .1 }],
  [-.43, { dx: 14, rc: -.4, rt: .34, rq: .05, rb: 6, jaw: 0, A: [.5, 1.6, .4], B: [.2, 1.4, .1], D: [.05, -.85, -.1], G: [.4, -.7, .1], leve: 0 }],
  [-.22, { dx: 0, rc: -.55, rt: .4, rq: -.15, rb: -4, jaw: -.3, A: [1.1, 1.1, .8], B: [1.35, 1.5, 1.2], D: [-.2, -.75, -.25], G: [.1, -.75, -.1], leve: 0 }],
  [-.04, { dx: -16, rc: -.2, rt: .1, rq: -.25, rb: -10, jaw: -.38, A: [.85, .7, .4], B: [1.1, 1, .8], D: [-.6, -1.15, -.75], G: [-.35, -1.1, -.55], leve: 6 }],
  [.1, { dx: -14, rc: .1, rt: -.16, rq: .1, rb: 6, jaw: .3, A: [.35, .3, .1], B: [.6, .55, .3], D: [-.1, -1.2, -.5], G: [.2, -1.05, -.2], leve: 0 }],
  [.3, { ...garde, dy: (garde.dy ?? 0) + 34, dx: -4, rc: .12, rt: -.08, rq: .5, rb: 18, jaw: .16 }],
  [.6, { ...garde, dy: (garde.dy ?? 0) + 14, dx: 2, rc: .03, rt: .05, rq: .3, rb: 12, jaw: .1 }],
  [.92, garde],
];

export function film(B) {
  const r = (i, n) => Array.from({ length: n }, (_, k) => i(k / n));
  const garde = { ...(B?.tenue?.[0] ?? {}), ...(B ? pieds(B) : POSES) }, g = (k) => garde[k] ?? 0;
  return {
    // il gronde : le corps monte et descend, les pieds ne bougent pas
    repos: r((f) => { const s = Math.sin(f * Math.PI * 2), c = Math.cos(f * Math.PI * 2); return pose({ ...garde, dy: g('dy') + 3 + 4 * s, rc: g('rc') + .012 * s, rt: g('rt') + .035 * c, rq: g('rq') + .13 * c, jaw: .1 + .07 * s }); }, 10),
    course: r(galop, 8),
    attaque: continu((B?.lourd ? ecrase : bond)(garde), 14),
  };
}
