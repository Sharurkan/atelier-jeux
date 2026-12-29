// Les mouvements du Rôdeur du vide : il file ventre à terre, lames en arrière, ouvre sa gueule en fleur et fauche. Ses étoiles ne bougent pas avec lui : on voit le vide à travers. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, cycle, boucle, mele, patte } from '../bestiaire/mouvement.mjs';
const BA = [60, -120], H = [80, -130], S = Math.sin, C = Math.cos, t = Math.PI * 2;
const L1 = [52.8, 61.7, 47.3], L2 = [74.9, 55.4, 49.7], P1 = [80, -8, .635], P2 = [22, -8, .7];
/** Les deux images fixes. */
export const os = (B, p) => ({ ra: .1 * p, hd: -.3 + .22 * p, op: p, te: p, ph: 0, ft1: 0, ft2: 0, dep: [-14 * p, 0], bsn: [0, 0], qV: [-1, .35 - .05 * p, .1], ...(p
  ? { hP: [-70, -190, 0], aC: [22, -242, 78], aW: [-22, -318, 96], aK: [-70, -396, 96], aT: [-172, -316, 92], bC: [-52, -226, -66], bW: [-128, -232, -66], bK: [-214, -236, -62], bT: [-226, -96, -62], n1: [66, -84, 42], j1: [122, -52, 46], f1: [98, -8, 48], n2: [20, -90, -36], j2: [62, -48, -40], f2: [28, -8, -42], qB: [206, -110, -10], qC: [226, -300, 0], qE: [118, -330, 16] }
  : { hP: [-66, -186, 0], aC: [26, -222, 74], aW: [-14, -234, 96], aK: [-84, -196, 112], aT: [-58, -12, 108], bC: [-6, -232, -66], bW: [-84, -236, -72], bK: [-166, -204, -76], bT: [-156, -26, -76], n1: [58, -82, 42], j1: [108, -46, 46], f1: [80, -8, 48], n2: [18, -88, -36], j2: [54, -46, -40], f2: [22, -8, -42], qB: [212, -96, -10], qC: [236, -240, 0], qE: [160, -262, 14] }) });
// bras : coude, poignet, puis la lame tournée (0 : pointe au sol, positif : elle se lève vers l'avant)
const F1 = { garde: [[26, -222, 74], [-14, -234, 96]], haut: [[24, -244, 78], [-6, -324, 98]], frappe: [[-44, -218, 78], [-108, -206, 104]], arriere: [[34, -206, 78], [58, -162, 104]] };
const F2 = { garde: [[-6, -232, -66], [-84, -236, -72]], haut: [[-20, -246, -66], [-58, -316, -72]], frappe: [[-64, -214, -64], [-140, -196, -66]], arriere: [[8, -214, -68], [34, -160, -78]] };
const Q = { repos: [[212, -96], [236, -240], [160, -262]], haut: [[206, -110], [226, -300], [118, -330]], file: [[196, -110], [290, -150], [300, -238]], pique: [[204, -120], [214, -290], [66, -322]] };
const FOULEE = [[-14, -8, .5], [22, -8, .7], [62, -8, .85], [102, -11, 1.1, -.2], [134, -30, 1.5, -.8], [116, -58, 1.5, -.9], [56, -62, 1.05, -.4], [2, -34, .55, .1]];
function pose({ ra = 0, hd = -.3, op = 0, te = 0, ph = 0, dx = 0, dy = 0, tx = 0, ty = 0, b1 = F1.garde, l1 = 0, b2 = F2.garde, l2 = 0, q = Q.repos, p1 = P1, p2 = P2 }) {
  const lame = (w, m, b, a) => [m, b].map(([x, y, z]) => [...tourne([w[0] + x, w[1] + y], w, a), w[2] + z]), [aK, aT] = lame(b1[1], [-70, 38, 16], [-44, 222, 12], l1), [bK, bT] = lame(b2[1], [-82, 32, -4], [-72, 210, -4], l2);
  const h = [H[0] + dx * .6, H[1] + dy], [n1, j1] = patte(h, p1, L1), [n2, j2] = patte(h, p2, L2), corps = (v) => { const r = tourne(v, [51, -120], ra); return [r[0] + dx * .85, r[1] + dy]; };
  return { uni: { ra, hd, op, te, ph, ft1: p1[3] ?? 0, ft2: p2[3] ?? 0, dep: [dx, dy], bsn: [dx * .6, dy], hP: [-66 + tx, -186 + ty, 0], aC: b1[0], aW: b1[1], aK, aT, bC: b2[0], bW: b2[1], bK, bT, n1: [...n1, 42], j1: [...j1, 46], f1: [p1[0], p1[1], 48], n2: [...n2, -36], j2: [...j2, -40], f2: [p2[0], p2[1], -42], qB: [...q[0], -10], qC: [...q[1], 0], qE: [...q[2], 14], qV: [-1, .35, .1] }, corps, tete: (v) => { const r = corps(v); return [r[0] + tx * .85, r[1] + ty]; }, tour: ra };
}
export const film = () => ({
  // à l'affût : la tête cherche, la gueule s'entrouvre, le dard se balance
  repos: boucle(10, (f) => { const s = S(f * t), c = C(f * t); return pose({ ph: f * t, dy: 3 + 3 * s, ra: .015 * c, tx: 4 * S(f * t - .8), ty: 3 * c, hd: -.3 + .05 * S(f * t - .8), op: .06 + .06 * s, te: .2 * s, l1: .05 * S(f * t - .5), l2: .07 * c, q: mele(Q.repos, Q.haut, .16 + .16 * S(f * t - 1)) }); }),
  // ventre à terre, lames couchées en arrière
  course: boucle(8, (f) => { const s2 = S(f * t * 2), c = C(f * t); return pose({ ph: f * t, dx: -12, dy: 16 + 6 * s2, ra: -.16 + .03 * s2, hd: -.12, tx: -6, op: .12, te: -.4 + .2 * c, b1: mele(F1.arriere, F1.garde, .08 + .08 * c), l1: -1.12 + .1 * s2, b2: mele(F2.arriere, F2.garde, .1 - .08 * c), l2: -1.05 - .1 * s2, q: mele(Q.file, Q.repos, .12 + .12 * s2), p1: cycle(FOULEE.map((x) => [...x, 0].slice(0, 4)), f), p2: cycle(FOULEE.map((x) => [...x, 0].slice(0, 4)), f + .5) }); }),
  // se tasse, se dresse lames au ciel, la gueule fleurit, il se jette et fauche en croix
  attaque: [
    pose({ ph: .6, dy: 17, dx: 10, ra: -.04, hd: -.4, tx: 8, te: -.3, l1: .3, l2: .2, q: mele(Q.repos, Q.haut, .5) }),
    pose({ ph: 1.4, dy: 6, dx: 14, ra: .1, hd: -.25, op: .45, te: .5, b1: mele(F1.garde, F1.haut, .7), l1: .95, b2: mele(F2.garde, F2.haut, .6), l2: .75, q: Q.haut }),
    pose({ ph: 2.3, dy: -6, dx: 12, ra: .2, hd: -.12, op: 1.1, te: 1.2, b1: F1.haut, l1: 1.5, b2: F2.haut, l2: 1.25, q: Q.pique }),
    pose({ ph: 3.2, dy: 14, dx: -36, ra: -.12, hd: -.08, tx: -6, op: 1.3, te: -.3, b1: F1.frappe, l1: .95, b2: F2.frappe, l2: 1.2, q: Q.haut, p1: [104, -9, .85], p2: [-6, -8, .5] }),
    pose({ ph: 4.1, dy: 18, dx: -40, ra: -.15, hd: -.05, tx: -6, op: 1.05, te: -.5, b1: mele(F1.frappe, F1.garde, .15), l1: -.8, b2: F2.frappe, l2: .62, q: mele(Q.haut, Q.file, .5), p1: [104, -9, .85], p2: [-6, -8, .5] }),
    pose({ ph: 5, dy: 11, dx: -18, ra: -.06, hd: -.2, op: .45, te: 0, b1: mele(F1.frappe, F1.garde, .6), l1: -.45, b2: mele(F2.frappe, F2.garde, .5), l2: .3, q: mele(Q.file, Q.repos, .6), p1: [92, -8, .74], p2: [8, -8, .6] }),
    pose({ ph: 5.8, dy: 5, dx: -4, op: .12, l1: -.06 }),
  ],
});
