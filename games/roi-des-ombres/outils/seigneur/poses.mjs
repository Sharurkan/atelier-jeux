// Les mouvements du Seigneur du brasier : il marche au pas, ailes de feu battantes, lève son marteau où le feu s'amasse et lance la boule en l'abattant. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, cycle, boucle, bras, mele, patte } from '../bestiaire/mouvement.mjs';
const BA = [20, -120], H = [28, -124], E1 = [8, -240, 74], E2 = [-4, -240, -72], S = Math.sin, C = Math.cos, t = Math.PI * 2, Z = [0, 0, 0];
const L1 = [42, 55.2, 38], L2 = [54, 56.9, 45.4], P1 = [48, -13, .617], P2 = [-8, -12, .723];
/** Les deux images fixes. */
export const os = (B, p) => ({ ra: -.1 * p, hd: -.1 + .12 * p, cri: p, chv: p, al: p, fla: 0, ph: 0, qu: 0, pg: 0, ft1: 0, ft2: 0, dep: [-10 * p, 0], bsn: [0, 0], kA: Z, kB: Z, kJ: Z, kF: Z, ...(p
  ? { aC: [68, -196, 106], aM: [34, -138, 128], bC: [-34, -300, -98], bM: [-78, -332, -80], bZ: [-92, -336, -78], bD: [-.8, -.6, .02], n1: [46, -84, 52], j1: [92, -48, 56], f1: [68, -14, 58], n2: [-34, -94, -44], j2: [-2, -48, -50], f2: [-34, -12, -52] }
  : { aC: [52, -180, 102], aM: [8, -128, 116], bC: [-54, -206, -92], bM: [-90, -186, -74], bZ: [-98, -176, -72], bD: [-.16, .98, .05], n1: [30, -82, 50], j1: [70, -44, 54], f1: [48, -13, 56], n2: [-14, -90, -44], j2: [22, -46, -50], f2: [-8, -12, -52] }) });
// bras libre : haut, avant-bras ; bras au marteau : haut, avant-bras, manche (vers la masse)
const G1 = { garde: [[44, 60, 28], [-44, 52, 14]], arriere: [[60, 30, 34], [20, 58, 22]], devant: [[4, 62, 36], [-62, 10, 4]], leve: [[40, -30, 48], [-20, -62, 6]] };
const G2 = { garde: [[-50, 34, -20], [-38, 24, 18], [-.16, .98, .05]], porte: [[-40, 44, -20], [-50, 6, 14], [-.74, .67, .02]], tire: [[-10, 52, -34], [-46, -18, 10], [-.55, -.83, 0]], haut: [[-20, -58, -26], [-16, -54, 16], [.16, -.99, 0]], tendu: [[-60, -6, -16], [-56, 4, 16], [-.98, .06, 0]], sol: [[-54, 34, -16], [-50, 22, 16], [-.95, .3, 0]] };
const FOULEE = [[-46, -12, .4, .1], [-20, -13, .6, 0], [12, -13, .72, 0], [44, -15, .95, -.1], [66, -32, 1.35, -.7], [48, -52, 1.45, -.8], [2, -50, 1, -.4], [-36, -30, .5, 0]];
function pose({ ra = 0, hd = -.1, cri = 0, chv = 0, al = 0, fla = .1, ph = 0, qu = 0, pg = 0, dx = 0, dy = 0, b1 = G1.garde, b2 = G2.garde, p1 = P1, p2 = P2, feu }) {
  const [aC, aM] = bras(E1, b1[0], b1[1], 79, 69), [bC, bM] = bras(E2, b2[0], b2[1], 65, 47), v = bM.map((x, i) => x - bC[i]), l = Math.hypot(...v), bZ = bM.map((x, i) => x + v[i] / l * 12), n = Math.hypot(...b2[2]), bD = b2[2].map((x) => x / n);
  const h = [H[0] + dx * .6, H[1] + dy], [n1, j1] = patte(h, p1, L1), [n2, j2] = patte(h, p2, L2), corps = (q) => { const r = tourne(q, [16, -120], ra); return [r[0] + dx * .85, r[1] + dy]; };
  const vrai = (q) => { const r = tourne(q, BA, ra), x = r[0] + dx; return [.847 * x + .531 * q[2], r[1] + dy]; }; // point du corps vu à l'écran
  return { uni: { ra, hd, cri, chv, al, fla, ph, qu, pg, ft1: p1[3] ?? 0, ft2: p2[3] ?? 0, dep: [dx, dy], bsn: [dx * .6, dy], aC, aM, bC, bM, bZ, bD, n1: [...n1, 50], j1: [...j1, 54], f1: [p1[0], p1[1], 56], n2: [...n2, -44], j2: [...j2, -50], f2: [p2[0], p2[1], -52], kA: [aM[0] - 8, aM[1] + 128, 0], kB: [bM[0] + 90, bM[1] + 186, 0], kJ: [n1[0] - 30, n1[1] + 82, 0], kF: [n2[0] + 14, n2[1] + 90, 0] }, corps, tete: corps, tour: ra, bouche: feu ?? vrai(bZ.map((x, i) => x + bD[i] * 124)) };
}
export function film() {
  const lance = { ph: 3.2, dy: 12, dx: -28, ra: -.2, hd: .02, cri: 1.5, chv: 1.8, al: -2.2, fla: .16, qu: 20, pg: 8, b1: G1.arriere, b2: G2.tendu, p1: [70, -14, .72], p2: [-42, -12, .55] }, feu = pose(lance).bouche;
  return {
    repos: boucle(10, (f) => { const s = S(f * t), c = C(f * t); return pose({ ph: f * t, dy: 3 + 3 * s, ra: .015 * c, hd: -.1 + .025 * S(f * t - .6), cri: .15 + .15 * s, chv: .2 * c, al: .9 * S(f * t - .5), qu: 12 * S(f * t - 1), pg: 2 * c, b1: mele(G1.garde, G1.arriere, .08 + .08 * s) }); }),
    course: boucle(8, (f) => { const s = S(f * t), c2 = C(f * t * 2); return pose({ ph: f * t, dx: -8, dy: 5 - 6 * c2, ra: -.13 + .025 * S(f * t * 2), hd: 0, cri: .4, chv: 1.4 + .3 * c2, al: 2.4 * S(f * t + .6), fla: .13, qu: 18 * S(f * t - 1), pg: 8 + 5 * s, p1: cycle(FOULEE, f), p2: cycle(FOULEE, f + .5), b1: mele(G1.arriere, G1.devant, .5 + .4 * C(f * t)), b2: mele(G2.garde, G2.porte, .75 + .2 * s) }); }),
    // arme, lève le marteau, le feu s'y amasse, il l'abat et lance la boule, l'appuie au sol, se redresse
    attaque: [
      pose({ ph: .6, dy: 13, dx: 6, ra: -.05, hd: -.2, al: -1, qu: 10, b1: mele(G1.garde, G1.devant, .4), b2: G2.porte }),
      pose({ ph: 1.4, dy: 6, dx: 10, ra: .08, hd: -.15, cri: .4, chv: .3, al: 1.2, qu: -6, b1: G1.devant, b2: mele(G2.tire, G2.haut, .35) }),
      pose({ ph: 2.3, dy: -6, dx: 12, ra: .15, hd: -.02, cri: 1.1, chv: .8, al: 3, fla: .16, qu: -14, b1: mele(G1.devant, G1.garde, .4), b2: G2.haut, p2: [-20, -12, .65] }),
      pose(lance),
      pose({ ...lance, ph: 4.1, dy: 19, dx: -32, ra: -.25, cri: 1.3, al: -2.8, b2: G2.sol, feu }),
      pose({ ph: 5, dy: 11, dx: -14, ra: -.11, hd: -.05, cri: .5, chv: .8, al: -1, qu: 8, pg: 4, b1: mele(G1.arriere, G1.garde, .5), b2: mele(G2.sol, G2.garde, .5), p1: [58, -13, .67], p2: [-26, -12, .63], feu }),
      pose({ ph: 5.8, dy: 5, dx: -3, ra: -.02, cri: .15, al: -.2, feu }),
    ],
  };
}
