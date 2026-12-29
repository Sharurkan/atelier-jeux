// Les mouvements du Dragon du néant : il arrive en vol, se pose, ramène le cou, puis plonge la tête et souffle. Repère : x vers l'avant (le regard), y vers le haut (sol à 0), z vers nous.
import { boucle, mele } from '../bestiaire/mouvement.mjs';
const S = Math.sin, C = Math.cos, t = Math.PI * 2, PB = [-1, 2.4];
const tourne = ([x, y], [a, b], k) => { const c = C(k), s = S(k); return [a + c * (x - a) - s * (y - b), b + s * (x - a) + c * (y - b)]; };
// tête, puis les quatre points du cou
const COU = { haut: [[2.13, 5.8, .55], [1.86, 3.95, 0], [1.2, 4.85, 0], [.8, 5.75, 0], [1.75, 6.16, .05]], tendu: [[2.98, 5.02, .6], [1.8, 3.7, 0], [1.62, 4.5, 0], [1.5, 5.1, 0], [2.62, 5.3, 0]], recul: [[1.62, 6.2, .55], [1.78, 4, 0], [.95, 4.9, 0], [.42, 5.95, 0], [1.24, 6.55, .05]], plonge: [[3.5, 4.2, .6], [1.95, 3.6, 0], [2.05, 4.3, 0], [2.2, 4.8, 0], [3.12, 4.5, 0]] };
// pattes : attache au corps, coude ou genou, cheville, pied
const PATTES = [[[.46, 2.45, .82], [.34, 1.68, 1], [.52, .86, 1.05], [.78, .34, 1.1]], [[-1, 2.15, .68], [-.86, 1.66, .95], [-1.5, 1.12, .95], [-1.34, .34, 1]], [[1.45, 2.4, -.55], [1.74, 1.65, -.75], [1.7, 1, -.8], [2.1, .48, -.8]], [[-.6, 2.2, -.6], [-.2, 1.6, -.8], [-.4, 1.1, -.85], [0, .56, -.85]]];
const cou = (c) => ({ tE: c[0], kA: c[1], kB: c[2], kC: c[3], kD: c[4] }), l = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Une patte dont le haut suit le corps et dont le pied est déplacé de [x, y], la cheville tournée de m. */
function jambe([a, b, c, d], haut, [x, y, m = 0]) {
  const D = [d[0] + x, d[1] + y], r = tourne(c, d, m), K = [r[0] + x, r[1] + y], l1 = l(a, b), l2 = l(b, c), dx = K[0] - haut[0], dy = K[1] - haut[1], q = Math.hypot(dx, dy), e = Math.min(q, l1 + l2 - .002);
  const u = Math.max(-1, Math.min(1, (l1 * l1 + e * e - l2 * l2) / (2 * l1 * e))), cote = Math.sign((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])), g = Math.atan2(dy, dx) + cote * Math.acos(u);
  return [[haut[0] + C(g) * l1, haut[1] + S(g) * l1, b[2]], [...K, c[2]], [...D, d[2]]];
}
/** p : { ra corps penché (positif = se cabre), hr tête, jaw gueule, c cou, an, af ailes tournées, xn, xf ailes battues (0 levées, 1.1 baissées), dx, dy, qx, qy queue, ph, vent, p : décalage des quatre pieds ; pend : griffes pendantes } */
export function pose({ ra = 0, hr = 0, jaw = .35, c = COU.haut, an = 0, af = 0, xn = 0, xf = xn, dx = 0, dy = 0, qx = 0, qy = 0, ph = 0, vent = .06, pend = 0, p = [] }) {
  const mo = (q) => { const r = tourne(q, PB, ra); return [r[0] + dx, r[1] + dy, q[2]]; }, uni = { jaw, ra, hr, an, af, xn, xf, vent, ph, pend, dep: [dx, dy], qs: [qx, qy], ...cou(c) };
  PATTES.forEach((L, i) => { const J = jambe(L, mo(L[0]), p[i] ?? [0, 0]); 'BCD'.split('').forEach((n, j) => { uni[`p${i + 1}${n}`] = J[j]; }); });
  // un point du dessin de la tête (en unités du monde, depuis son centre) ou du corps, dans le monde
  return { uni, tete: ([x, y, z = .3]) => { const r = tourne([x, y], [0, 0], hr); return mo([c[0][0] + r[0], c[0][1] + r[1], c[0][2] + z]); }, corps: mo, tour: -.1 + .5 * (hr + ra) };
}
/** Les deux images fixes. */
export const os = (q) => { const u = pose({ vent: 0, ...(q ? { jaw: 1.08, hr: .16, c: COU.tendu, an: -.16, af: .2 } : {}) }).uni; PATTES.forEach((L, i) => ['B', 'C', 'D'].forEach((n, j) => { u[`p${i + 1}${n}`] = L[j + 1]; })); return u; };
export function film() {
  const vol = (dx, dy, s) => [[-.5 + dx + .06 * s, dy + .5, -.85], [-.95 + dx - .06 * s, dy + .3, -.95], [-.7 + dx - .06 * s, dy + .45, -.85], [-.9 + dx + .06 * s, dy + .28, -.9]];
  return {
    // il respire : le cou monte et descend, les ailes frémissent, la queue se balance
    repos: boucle(10, (f) => { const s = S(f * t), c = C(f * t); return pose({ ph: f * t, dy: -.04 - .05 * s, ra: .008 * c, hr: .03 * S(f * t - .8), jaw: .35 + .07 * s, c: mele(COU.haut, COU.recul, .13 + .13 * S(f * t - .4)), xn: .07 - .07 * S(f * t - .3), an: .02 * c, qx: .1 * c, qy: .16 * S(f * t - 1) }); }),
    // en vol : les ailes montent, puis s'abattent vers nous
    course: boucle(8, (f) => { const s = S(f * t), c = C(f * t), dx = .1, dy = 1.5 - .2 * c; return pose({ ph: f * t, vent: .12, dx, dy, ra: .1 + .04 * s, hr: -.12, jaw: .5, c: mele(COU.haut, COU.tendu, .55 + .1 * s), xn: .5 - .64 * c, an: .1 * s, af: -.1 * s, qx: -.1, qy: .3 * S(f * t - 1), pend: 1, p: vol(dx, dy, s) }); }),
    // se ramasse, se dresse, prend son souffle, plonge et crache longtemps, referme la gueule
    attaque: [
      pose({ ph: .6, dx: -.12, dy: -.3, ra: -.03, c: mele(COU.haut, COU.recul, .5), jaw: .25, xn: .4, qy: -.15 }),
      pose({ ph: 1.4, dx: -.3, dy: -.02, ra: .07, hr: .06, c: mele(COU.haut, COU.recul, .9), jaw: .45, xn: .05, an: .1, af: -.06, qy: .1, p: [[.05, .22, .2]] }),
      pose({ ph: 2.3, vent: .1, dx: -.36, dy: .06, ra: .15, hr: .12, c: COU.recul, jaw: .7, xn: -.12, an: .14, af: -.1, qy: .3, p: [[.2, .62, .5], [0, 0], [.1, .3, .3]] }),
      pose({ ph: 3.2, vent: .14, dx: .28, dy: -.16, ra: -.05, hr: .1, c: mele(COU.tendu, COU.plonge, .35), jaw: 1.16, xn: .4, an: -.12, af: .14, qy: -.1, p: [[.22, 0, -.1]] }),
      pose({ ph: 4.1, vent: .14, dx: .34, dy: -.2, ra: -.07, hr: .06, c: mele(COU.tendu, COU.plonge, .7), jaw: 1.2, xn: .6, an: -.16, af: .18, qy: -.25, p: [[.22, 0, -.1]] }),
      pose({ ph: 5, vent: .1, dx: .16, dy: -.12, ra: -.03, hr: .06, c: mele(COU.haut, COU.tendu, .75), jaw: .85, xn: .35, an: -.06, af: .08, qy: -.1, p: [[.1, 0, -.05]] }),
      pose({ ph: 5.8, dx: .03, dy: -.06, c: mele(COU.haut, COU.tendu, .18), jaw: .4, xn: .12 }),
    ],
  };
}
