// Les mouvements du Golem de scorie : un volcan qui marche. Son cratère gronde au repos, crache à chaque pas, et entre en éruption quand il abat son poing. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, boucle, mele } from '../bestiaire/mouvement.mjs';
const BA = [20, -100], S = Math.sin, C = Math.cos, t = Math.PI * 2, plus = (a, d) => a.map(([x, y, z], i) => [x + d[0] * [.35, .7, 1][i], y + d[1] * [.35, .7, 1][i], z]);
// coude, poignet, main ; le bras proche en position réelle (sol) ou sur le corps (levé), la main de lave sur le corps
const A = { sol: [[30, -160, 120], [12, -100, 130], [-12, -52, 132]], leve: [[6, -244, 126], [-42, -292, 126], [-88, -316, 122]], mi: [[26, -206, 128], [-10, -250, 136], [-52, -280, 134]], haut: [[-6, -254, 128], [-54, -304, 128], [-98, -346, 122]], frappe: [[-34, -146, 122], [-82, -86, 130], [-122, -36, 130]], reste: [[-10, -152, 121], [-44, -92, 130], [-76, -42, 131]] };
const L = { bas: [[-32, -178, -104], [-96, -142, -98], [-128, -122, -92]], tendu: [[-46, -184, -104], [-122, -172, -92], [-158, -166, -84]], replie: [[-26, -170, -108], [-78, -128, -104], [-104, -98, -98]], ouvert: [[-38, -214, -108], [-96, -244, -104], [-124, -268, -98]] };
const uns = (a, b) => ({ aC: a[0], aW: a[1], aZ: a[2], bC: b[0], bW: b[1], bZ: b[2] }), Z = [0, 0, 0], ecart = (a, b) => a.map((x, i) => x - b[i]);
/** Les deux images fixes. */
export const os = (B, p) => ({ ra: .08 * p, cri: .45 + .75 * p, eru: .45 + .75 * p, ph: 0, dep: [0, 0], d1: Z, d2: Z, kT: Z, kA: Z, kB: Z, aB: p ? [-.62, .78, 0] : [-.5, .86, 0], aP: p ? [66, 24, 28] : [74, -40, 28], ...uns(p ? A.leve : A.sol, p ? L.tendu : L.bas) });
/** p : { ra penché (positif = se redresse), cri, eru, ph, dx, dy, j1, j2 : pieds, sol : bras proche en vrai, ou leve : sur le corps, b2 : main de lave, g : griffes, e : éclat du poignet } */
function pose({ ra = 0, cri = .45, eru = .45, ph = 0, dx = 0, dy = 0, j1 = Z, j2 = Z, sol = A.sol, leve, b2 = L.bas, g = [-.5, .86, 0], e = [74, -40, 28] }) {
  const defait = (q) => [...tourne([q[0] - dx, q[1] - dy], BA, -ra), q[2]], a = leve ?? sol.map(defait);
  const corps = (q) => { const r = tourne(q, [16, -100], ra); return [r[0] + dx * .85, r[1] + dy]; }, vrai = (q) => { const [x, y] = tourne(q, BA, ra); return [x + dx, y + dy, q[2]]; };
  return { uni: { ra, cri, eru, ph, dep: [dx, dy], d1: j1, d2: j2, aB: g, aP: e, kT: [dx, dy, 0], kA: ecart(vrai(a[1]), A.sol[1]), kB: ecart(vrai(b2[1]), L.bas[1]), ...uns(a, b2) }, corps, tete: corps, tour: ra };
}
export function film() {
  const pas = (f, a, h) => { const u = ((f % 1) + 1) % 1; return u < .55 ? [-a + 2 * a * u / .55, 0, 0] : [a * C((u - .55) / .45 * Math.PI), -h * S((u - .55) / .45 * Math.PI), 0]; };
  return {
    // le cratère respire : la lave monte et retombe
    repos: boucle(10, (f) => { const s = S(f * t), c = C(f * t); return pose({ ph: f * t, dy: 3 + 3 * s, ra: .015 * c, cri: .5 + .2 * s, eru: .45 + .45 * S(f * t - .8), b2: plus(L.bas, [5 * c, 7 * S(f * t - .6)]) }); }),
    // lourd, il se dandine ; une gerbe à chaque pas
    course: boucle(8, (f) => { const c = C(f * t * 2), s = S(f * t); return pose({ ph: f * t, dy: 4 - 6 * c, dx: -8, ra: -.07 + .035 * S(f * t * 2), cri: .6 + .2 * c, eru: .7 + .6 * c, j1: pas(f, 28, 24), j2: pas(f + .5, 28, 24), sol: plus(A.sol, [-6 + 34 * C(f * t + Math.PI), -14 - 10 * s]), b2: plus(L.bas, [26 * C(f * t), 6 - 14 * s]) }); }),
    // se tasse et couve, lève le poing, le volcan explose, il l'abat, reste appuyé, se redresse
    attaque: [
      pose({ ph: .5, dy: 13, dx: 5, ra: -.05, cri: .2, eru: -.6, sol: plus(A.sol, [14, 0]), b2: L.replie }),
      pose({ ph: 1.3, dy: 7, dx: 8, ra: .07, cri: .7, eru: .5, leve: A.mi, g: [-.3, -.6, 0], b2: mele(L.replie, L.ouvert, .5) }),
      pose({ ph: 2.2, dy: -3, dx: 10, ra: .13, cri: 1.1, eru: 2.2, leve: mele(A.mi, A.haut, .8), g: [-.6, .2, 0], e: [66, 24, 28], b2: L.ouvert }),
      pose({ ph: 3.1, dy: -7, dx: 8, ra: .17, cri: 1.45, eru: 4.2, leve: A.haut, g: [-.8, .5, 0], e: [66, 24, 28], b2: L.ouvert, j1: [-12, 0, 0] }),
      pose({ ph: 4, dy: 20, dx: -26, ra: -.2, cri: 1.5, eru: 3.6, sol: A.frappe, g: [-.95, .25, 0], e: [60, -50, 28], b2: mele(L.tendu, L.ouvert, .25), j1: [-20, 0, 0], j2: [20, 0, 0] }),
      pose({ ph: 5, dy: 12, dx: -14, ra: -.1, cri: .8, eru: 1, sol: A.reste, g: [-.85, .45, 0], e: [68, -46, 28], b2: mele(L.bas, L.tendu, .4), j1: [-12, 0, 0], j2: [10, 0, 0] }),
      pose({ ph: 5.8, dy: 6, ra: -.02, cri: .5, eru: .5, sol: plus(A.sol, [-10, 0]) }),
    ],
  };
}
