// Les mouvements de la Plainte gelée : elle flotte, glisse, disparaît puis griffe en hurlant. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, boucle } from '../bestiaire/mouvement.mjs';
const PIVOT = [14, -120], mele = (a, b, k) => a.map((v, i) => v.map((x, j) => x + (b[i][j] - x) * k));
// bras : coude et poignet, sur le buste
const G1 = { garde: [[-20, -158, 58], [-74, -168, 60]], griffe: [[-46, -186, 66], [-108, -190, 56]], arriere: [[34, -166, 62], [78, -136, 66]], leve: [[4, -240, 68], [-24, -292, 66]], bas: [[-46, -172, 62], [-92, -126, 54]], serre: [[-14, -156, 58], [-50, -196, 52]] };
const G2 = { garde: [[-34, -168, -52], [-92, -196, -46]], griffe: [[-46, -226, -54], [-108, -262, -46]], arriere: [[26, -176, -58], [70, -156, -62]], leve: [[-26, -248, -54], [-60, -304, -48]], bas: [[-54, -188, -50], [-108, -152, -44]], serre: [[-32, -164, -48], [-70, -206, -36]] };
const bras = (a, b) => ({ aC: a[0], aW: a[1], bC: b[0], bW: b[1] });
/** Les deux images fixes. */
export const os = (B, p) => ({ ra: -.14 * p, cri: p, chv: p, vent: 0, ph: 0, mn1: p, mn2: p, dep: [-18 * p, 0], bas: [0, 0], ...(p ? bras(G1.griffe, G2.griffe) : bras(G1.garde, G2.garde)) });
/** p : { ra penchée (négatif = vers l'avant), cri, chv, vent, ph, m1, m2, dx, dy, bx, by : bas de la robe, a1, a2 : bras } */
function pose({ ra = 0, cri = 0, chv = 0, vent = 6, ph = 0, m1 = 0, m2 = 0, dx = 0, dy = 0, bx = dx * .4, by = dy, a1 = G1.garde, a2 = G2.garde }) {
  const corps = (q) => { const r = tourne(q, PIVOT, ra); return [r[0] + dx * .85, r[1] + dy]; };
  return { uni: { ra, cri, chv, vent, ph, mn1: m1, mn2: m2, dep: [dx, dy], bas: [bx, by], ...bras(a1, a2) }, corps, tete: corps, tour: ra };
}
export function film() {
  const S = Math.sin, t = Math.PI * 2;
  return {
    repos: boucle(10, (f) => { const s = S(f * t), c = Math.cos(f * t); return pose({ ph: f * t, vent: 7, dy: -9 - 6 * s, by: -7 - 5 * S(f * t - .7), dx: 2 * c, ra: .025 * c, cri: .15 + .15 * s, chv: .1 * c, a1: mele(G1.garde, G1.serre, .3 + .3 * s), a2: mele(G2.garde, G2.serre, .3 + .3 * c), m1: .3 * c, m2: .3 * s }); }),
    // elle file penchée en avant, bras et robe à la traîne
    course: boucle(8, (f) => { const s = S(f * t); return pose({ ph: f * t, vent: 11, dy: -14 - 5 * s, dx: -26, bx: 14, by: -14 - 5 * S(f * t - .8), ra: -.24 + .025 * s, cri: .4 + .15 * s, chv: .7 + .15 * s, a1: mele(G1.arriere, G1.garde, .1 + .08 * s), a2: mele(G2.arriere, G2.garde, .1 - .08 * s) }); }),
    // se referme et s'efface, reparaît griffes levées, hurle, griffe en croix, repart en arrière, se repose
    attaque: [
      pose({ ph: .6, dy: -4, dx: 8, ra: .1, chv: -.2, a1: G1.serre, a2: G2.serre }),
      pose({ ph: 1.4, vent: 9, dy: -20, dx: 14, ra: .16, cri: .2, chv: -.5, a1: mele(G1.serre, G1.garde, -.4), a2: mele(G2.serre, G2.garde, -.4) }),
      pose({ ph: 2.2, vent: 10, dy: -26, dx: 4, ra: .14, cri: .7, chv: .3, m1: 1.5, m2: 1.5, a1: mele(G1.leve, G1.griffe, .15), a2: mele(G2.leve, G2.griffe, .3) }),
      pose({ ph: 3.0, vent: 12, dy: -24, dx: -6, bx: 6, ra: .06, cri: 1.25, chv: 1, m1: 2, m2: 2, a1: G1.leve, a2: G2.leve }),
      pose({ ph: 3.9, vent: 12, dy: -6, dx: -36, bx: 4, ra: -.32, cri: 1.35, chv: 1.4, m1: -1, m2: -1, a1: G1.bas, a2: G2.bas }),
      pose({ ph: 4.8, vent: 10, dy: -14, dx: 6, bx: -10, ra: .05, cri: .5, chv: .4, m1: .5, m2: .5, a1: mele(G1.bas, G1.garde, .6), a2: mele(G2.bas, G2.garde, .6) }),
      pose({ ph: 5.6, dy: -5, dx: 3, ra: .03, cri: .2, a1: mele(G1.garde, G1.serre, .4), a2: mele(G2.garde, G2.serre, .4) }),
    ],
  };
}
