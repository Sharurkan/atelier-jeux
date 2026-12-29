// Les mouvements du Colosse de givre : il pèse lourd. Il marche sur ses poings, lève ses deux bras et les abat. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, boucle } from '../bestiaire/mouvement.mjs';
const BA = [20, -100], mele = (a, b, k) => a.map((v, i) => v.map((x, j) => x + (b[i][j] - x) * k)), plus = (a, d) => a.map(([x, y, z], i) => [x + d[0] * [.35, .7, 1][i], y + d[1] * [.35, .7, 1][i], z]);
// bras, poignet, poing : le bras proche en position réelle, celui du fond sur le corps
const A = { sol: [[14, -176, 118], [18, -104, 132], [6, -34, 136]], solA: [[22, -176, 120], [28, -104, 134], [16, -34, 138]] };
const L = { epaule: [[4, -244, 122], [2, -244, 128], [0, -244, 130]], haut: [[2, -296, 116], [-16, -364, 112], [-48, -424, 104]], mi: [[26, -240, 122], [10, -286, 132], [-34, -326, 130]] }; // levés, sur le corps
const B2 = { bas: [[-42, -186, -104], [-84, -134, -102], [-116, -84, -98]], haut: [[-34, -282, -96], [-62, -340, -88], [-104, -394, -80]], mi: [[-60, -226, -102], [-112, -250, -98], [-150, -286, -90]] };
/** Les deux images fixes. */
export const os = (B, p) => ({ ra: .1 * p, cri: p, dep: [0, 0], d1: [0, 0, 0], d2: [0, 0, 0], ...uns(p ? A.solA : A.sol, p ? B2.haut : B2.bas) });
const uns = (a, b) => ({ aC: a[0], aW: a[1], aZ: a[2], bC: b[0], bW: b[1], bZ: b[2] });
/** p : { ra penché (positif = se redresse), cri, dx, dy, j1, j2 : pieds, sol : bras proche posé, ou leve : bras proche sur le corps, b2 : bras du fond, ou frappe : son poing au sol } */
function pose({ ra = 0, cri = 0, dx = 0, dy = 0, j1 = [0, 0, 0], j2 = [0, 0, 0], sol = A.sol, leve, b2 = B2.bas, frappe }) {
  const mord = (q) => { const [x, y] = tourne(q, BA, ra); return [x + dx, y + dy, q[2]]; }, defait = (q) => [...tourne([q[0] - dx, q[1] - dy], BA, -ra), q[2]];
  const a = leve ? leve.map(mord) : [mele([mord([14, -176, 118])], [sol[0]], .5)[0], sol[1], sol[2]];
  const b = frappe ? frappe.map(defait) : b2;
  const corps = (q) => { const r = tourne(q, [16, -100], ra); return [r[0] + dx * .85, r[1] + dy]; };
  return { uni: { ra, cri, dep: [dx, dy], d1: j1, d2: j2, ...uns(a, b) }, corps, tete: corps, tour: ra };
}
export function film() {
  const S = Math.sin, t = Math.PI * 2;
  const pas = (f, a, h) => { const u = ((f % 1) + 1) % 1; return u < .55 ? [-a + 2 * a * u / .55, 0, 0] : [a * Math.cos((u - .55) / .45 * Math.PI), -h * S((u - .55) / .45 * Math.PI), 0]; };
  return {
    repos: boucle(10, (f) => { const s = S(f * t), c = Math.cos(f * t); return pose({ dy: 3 + 4 * s, ra: .018 * c, cri: .15 + .15 * s, b2: plus(B2.bas, [4 * c, 5 * S(f * t - .6)]) }); }),
    course: boucle(8, (f) => { const c = Math.cos(f * t * 2), p = pas(f + .5, 34, 30); return pose({ dy: 5 - 7 * c, dx: -8, ra: -.07 + .03 * S(f * t * 2), cri: .25, j1: pas(f, 30, 24), j2: pas(f + .5, 30, 24), sol: plus(A.sol, [p[0] - 16, p[1]]), b2: plus(B2.bas, [30 * Math.cos(f * t), -10 - 12 * S(f * t)]) }); }),
    // se tasse, lève les deux bras, rugit, les abat au sol, reste dessus, se redresse
    attaque: [
      pose({ dy: 14, dx: 4, ra: -.06, b2: plus(B2.bas, [20, 10]), sol: plus(A.sol, [8, 0]) }),
      pose({ dy: 6, dx: 6, ra: .06, cri: .4, leve: L.mi, b2: B2.mi }),
      pose({ dy: -4, dx: 10, ra: .16, cri: 1, leve: mele(L.mi, L.haut, .85), b2: mele(B2.mi, B2.haut, .85) }),
      pose({ dy: -8, dx: 8, ra: .2, cri: 1.5, leve: L.haut, b2: B2.haut, j1: [-12, 0, 0] }),
      pose({ dy: 24, dx: -26, ra: -.24, cri: 1.6, j1: [-20, 0, 0], j2: [22, 0, 0], sol: [[-52, -150, 122], [-104, -86, 128], [-146, -32, 124]], frappe: [[-108, -150, -100], [-152, -92, -98], [-192, -40, -92]] }),
      pose({ dy: 14, dx: -14, ra: -.12, cri: .6, j1: [-12, 0, 0], j2: [10, 0, 0], sol: [[-22, -164, 120], [-58, -92, 130], [-90, -34, 130]], frappe: [[-84, -160, -102], [-126, -104, -100], [-162, -50, -95]] }),
      pose({ dy: 8, ra: -.03, cri: .15, sol: plus(A.sol, [-10, 0]), b2: plus(B2.bas, [-8, 6]) }),
    ],
  };
}
