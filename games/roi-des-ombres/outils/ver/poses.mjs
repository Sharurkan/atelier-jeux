// Les mouvements du Jeune dragon : il galope sur ses ailes repliées comme une chauve-souris, se dresse ailes ouvertes et souffle. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, cycle, boucle, mele, patte } from '../bestiaire/mouvement.mjs';
const BA = [60, -100], H = [80, -116], S = Math.sin, C = Math.cos, t = Math.PI * 2, plus = (v, d) => v.map((x, i) => x + (d[i] ?? 0));
const L1 = [50.2, 56.1, 41.8], L2 = [70.6, 53.9, 46.1], P1 = [74, -9, .735], P2 = [28, -9, .83];
// ailes : coude, poignet, trois doigts
const A1 = { sol: [[44, -206, 92], [-30, -22, 96], [126, -236, 112], [156, -164, 106], [126, -94, 96]], haut: [[46, -246, 84], [16, -318, 98], [92, -428, 112], [182, -356, 112], [182, -246, 96]] };
const A2 = { sol: [[18, -214, -84], [-88, -18, -82], [76, -262, -104], [108, -186, -98], [70, -104, -88]], haut: [[20, -246, -80], [-46, -322, -90], [-30, -440, -104], [70, -420, -104], [110, -310, -90]] };
const noms = (x, a) => Object.fromEntries('EWABC'.split('').map((l, i) => [x + l, a[i]]));
/** Les deux images fixes. */
export const os = (B, p) => ({ pose: p, vl: 0, ra: .16 * p, hd: -.16 + .02 * p, cri: .3 + 1.05 * p, ph: 0, ft1: 0, ft2: 0, dep: [-6 * p, 0], bsn: [0, 0], hN: [-64, -248, 0], cN: p ? [-84, -170, 0] : [-92, -176, 0], hP: p ? [-88, -250, 0] : [-84, -254, 0], ...noms('x', p ? A1.haut : A1.sol), ...noms('y', p ? A2.haut : A2.sol), qB: [204, -60, -10], qC: [262, -120, 0], qE: p ? [222, -236, 14] : [206, -214, 14], ...(p
  ? { n1: [60, -76, 42], j1: [110, -42, 46], f1: [82, -9, 48], n2: [24, -78, -34], j2: [66, -40, -38], f2: [26, -9, -42] }
  : { n1: [56, -72, 42], j1: [102, -40, 46], f1: [74, -9, 48], n2: [22, -76, -34], j2: [62, -40, -38], f2: [28, -9, -42] }) });
const autour = (a, s, k) => a.map(([x, y, z]) => [...tourne([x, y], s, k), z]);
/** p : { ra, hd, cri, ph, dx, dy, nx, ny : tête avancée, m1, m2 : poignets posés, déplacés de [x, y], ou ouv : ailes ouvertes tournées de cet angle (positif = vers l'arrière), q : queue levée, p1, p2 : pieds } */
function pose({ ra = 0, hd = -.16, cri = .3, ph = 0, dx = 0, dy = 0, nx = 0, ny = 0, m1 = [0, 0], m2 = [0, 0], ouv, q = 0, p1 = P1, p2 = P2 }) {
  const defait = (v) => [...tourne([v[0] - dx, v[1] - dy], BA, -ra), v[2]], pose_ = (A, m) => { const W = defait(plus(A[1], m)), d = W.map((x, i) => x - A[1][i]); return [plus(A[0], d.map((x) => x * .3)), W, ...[2, 3, 4].map((i) => plus(A[i], [d[0] * .6, d[1] * .45, 0]))]; };
  const a1 = ouv === undefined ? pose_(A1.sol, m1) : autour(A1.haut, [-6, -170], ouv), a2 = ouv === undefined ? pose_(A2.sol, m2) : autour(A2.haut, [-10, -170], ouv);
  const h = [H[0] + dx * .6, H[1] + dy], [n1, j1] = patte(h, p1, L1), [n2, j2] = patte(h, p2, L2), corps = (v) => { const r = tourne(v, [51, -100], ra); return [r[0] + dx * .85, r[1] + dy]; };
  return { uni: { vl: ouv === undefined ? 0 : .3, pose: ouv === undefined ? 0 : 1, ra, hd, cri, ph, ft1: p1[3] ?? 0, ft2: p2[3] ?? 0, dep: [dx, dy], bsn: [dx * .6, dy], cN: [-92 + nx * .55, -176 + ny * .7, 0], hN: [-64 + nx, -248 + ny, 0], hP: [-84 + nx, -254 + ny, 0], ...noms('x', a1), ...noms('y', a2), qB: [204, -60 - q * .2, -10], qC: [262, -120 - q * .7, 0], qE: [206, -214 - q, 14], n1: [...n1, 42], j1: [...j1, 46], f1: [p1[0], p1[1], 48], n2: [...n2, -34], j2: [...j2, -38], f2: [p2[0], p2[1], -42] }, corps, tete: (v) => { const r = corps(v); return [r[0] + nx * .85, r[1] + ny]; }, tour: ra };
}
// galop : les deux ailes tirent presque ensemble, les pattes poussent ensuite
const MAIN = [[-34, 0], [0, 0], [34, 0], [58, -12], [40, -40], [6, -56], [-26, -46], [-44, -18]], PIED = [[96, -11, 1, -.1], [118, -30, 1.4, -.7], [98, -52, 1.45, -.8], [54, -52, 1.05, -.4], [14, -36, .6, 0], [-2, -10, .5, .1], [26, -9, .65, 0], [62, -9, .8, 0]];
export const film = () => ({
  repos: boucle(10, (f) => { const s = S(f * t), c = C(f * t); return pose({ ph: f * t, dy: 3 + 3 * s, ra: .012 * c, nx: 3 * c, ny: 4 * S(f * t - .7), hd: -.16 + .04 * S(f * t - .9), cri: .3 + .12 * s, q: 14 * S(f * t - 1.1) }); }),
  course: boucle(8, (f) => { const s = S(f * t), c = C(f * t); return pose({ ph: f * t, dx: -10, dy: -6 + 14 * S(f * t + .5), ra: .09 * S(f * t - 1.1), hd: -.1 - .06 * s, nx: -10, ny: 12 - 6 * c, cri: .45, q: 22 * S(f * t - 1.6), m1: cycle(MAIN, f), m2: cycle(MAIN, f + .1), p1: cycle(PIED, f), p2: cycle(PIED.map(([x, ...r]) => [x - 34, ...r]), f + .1) }); }),
  // se ramasse, pousse sur ses ailes, se dresse et gonfle le cou, plonge la tête et souffle longtemps, retombe
  attaque: [
    pose({ ph: .6, dy: 15, dx: 8, ra: -.05, nx: 14, ny: 14, hd: -.24, cri: .15, q: -12 }),
    pose({ ph: 1.4, dy: 2, dx: 10, ra: .12, nx: 14, ny: 4, hd: -.24, cri: .4, ouv: .42, q: 10 }),
    pose({ ph: 2.3, dy: -6, dx: 12, ra: .24, nx: 18, ny: -4, hd: -.26, cri: .7, ouv: -.12, q: 24, p2: [22, -9, .8] }),
    pose({ ph: 3.2, dy: 8, dx: -18, ra: .02, nx: -20, ny: 18, hd: -.06, cri: 1.5, ouv: .3, q: 6, p1: [88, -9, .85], p2: [8, -9, .7] }),
    pose({ ph: 4.1, dy: 11, dx: -22, ra: -.02, nx: -24, ny: 24, hd: -.04, cri: 1.6, ouv: .44, q: -4, p1: [88, -9, .85], p2: [8, -9, .7] }),
    pose({ ph: 5, dy: 8, dx: -12, ra: .02, nx: -12, ny: 14, hd: -.1, cri: 1.05, ouv: .62, q: 4, p1: [80, -9, .78], p2: [18, -9, .78] }),
    pose({ ph: 5.8, dy: 9, dx: -2, nx: -2, ny: 6, cri: .35 }),
  ],
});
