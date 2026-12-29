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
export const os = (B, pose) => ({ rc: B.rotc * pose, rt: B.rott[pose], rq: .16 * pose, rb: 0, dep: [0, 0], ...Object.fromEntries(Object.entries(PATTES).flatMap(([k, q]) => [...q.P[pose].map((p, i) => [`p${k}${i + 1}`, p]), [`p${k}F`, unite(q.F[pose])]])) });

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
  for (const k of 'ABDG') { pts[k].forEach((q, i) => { uni[`p${k}${i + 1}`] = q; }); const t = Array.isArray(p[k]) ? Math.max(-1.35, Math.min(.35, p[k][2] * .85 - .1)) : 0; uni[`p${k}F`] = unite([-Math.cos(t), .11 - Math.sin(t)]); }
  const corps = (q) => plus(tourne(q, H, -rc), [dx, dy]);
  return { uni, corps, tete: (q) => corps(tourne(q, N, -rt)), tour: +(-rc - rt).toFixed(3) };
}
const POSES = Object.fromEntries(Object.entries(PATTES).map(([k, q]) => [k, { au: q.P[0][2] }])); // les quatre pieds au repos

// Galop : huit temps par patte. Les arrières poussent quand les avant s'étirent.
const AVANT = [[.2, .75, .75], [-.15, .3, .35], [-.5, .05, .1], [-.85, -.45, -.4], [-.9, -.75, -1.5], [-.75, .25, -1.3], [-.15, .95, -.1], [.35, 1.05, .95]];
const ARRIERE = [[1, -.15, .8], [.75, -.5, .35], [.3, -.85, 0], [-.1, -1, -.35], [-.5, -1.1, -.75], [-.35, -1.4, -1.25], [.35, -1.45, -.7], [.9, -.8, .35]];
const temps = (T, f) => { const n = T.length, u = ((f % 1) + 1) % 1 * n, i = Math.floor(u), k = u - i, p = [T[(i + n - 1) % n], T[i], T[(i + 1) % n], T[(i + 2) % n]]; return [0, 1, 2].map((j) => { const [a, b, c, d] = p.map((q) => q[j]); return b + k * .5 * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); }); };
const galop = (f) => { const s = Math.sin((f - .06) * Math.PI * 2), rc = -.05 - .09 * s; return pose({ rc, rt: -rc * .75 - .02, rq: .12 + .16 * Math.cos(f * Math.PI * 2), jaw: .05, rb: 5 + 13 * Math.cos((f + .04) * Math.PI * 2), D: temps(ARRIERE, f), G: temps(ARRIERE, f - .11), A: temps(AVANT, f + .5), B: temps(AVANT, f + .39), leve: 10 * Math.max(0, Math.sin(f * Math.PI * 4 - 2.2)) }); };

export function film() {
  const r = (i, n) => Array.from({ length: n }, (_, k) => i(k / n));
  return {
    // il gronde : le corps monte et descend, les pieds ne bougent pas
    repos: r((f) => { const s = Math.sin(f * Math.PI * 2), c = Math.cos(f * Math.PI * 2); return pose({ ...POSES, dy: 3 + 4 * s, rc: .012 * s, rt: .035 * c, rq: .13 * c, jaw: .1 + .07 * s }); }, 10),
    course: r(galop, 8),
    // se ramasse, pousse, s'étire gueule ouverte, mord, se replie, retombe
    attaque: [
      pose({ ...POSES, dy: 20, dx: 8, rc: .03, rt: .05, rq: .1, jaw: 0 }),
      pose({ ...POSES, dy: 40, dx: 20, rc: .05, rt: .06, rq: .3, rb: 9, jaw: -.05 }),
      pose({ rc: -.34, rt: .16, rq: -.1, jaw: .1, A: [.15, 1.25, .2], B: [.35, 1.35, .6], D: [-.5, -1, -.6], G: [-.35, -1.05, -.5], leve: 0 }),
      pose({ rc: -.2, rt: .02, rq: -.2, rb: -9, jaw: -.3, A: [.75, 1.3, 1.2], B: [.95, 1.4, 1.4], D: [-.8, -1.25, -1.2], G: [-.65, -1.3, -1.1], leve: 14 }),
      pose({ rc: -.05, rt: -.1, rq: -.1, jaw: .36, A: [.5, 1.05, .8], B: [.75, 1.2, 1.1], D: [-.3, -1.2, -.9], G: [-.1, -1.2, -.7], leve: 14 }),
      pose({ rc: .05, rt: -.05, rq: .2, rb: 13, jaw: 0, A: [-.3, .5, -.4], B: [-.1, .7, -.1], D: [.6, -.8, .2], G: [.8, -.6, .4], leve: 10 }),
      pose({ ...POSES, dy: 26, rc: .06, rt: 0, rq: .25, jaw: .05 }),
    ],
  };
}
