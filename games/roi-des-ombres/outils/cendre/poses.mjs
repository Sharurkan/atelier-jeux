// Les mouvements du Démon de cendre : il plane sur ses ailes trouées, se cabre toutes griffes dehors et crache son feu. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, boucle, bras, mele, patte } from '../bestiaire/mouvement.mjs';
const BA = [20, -110], H = [26, -126], E1 = [8, -226, 42], E2 = [-4, -226, -40], S = Math.sin, C = Math.cos, t = Math.PI * 2, Z = [0, 0, 0];
const L1 = [42.8, 56.6, 43], L2 = [54.4, 58.8, 47.6], P1 = [38, -9, .537], P2 = [-14, -9, .681]; // pattes : longueurs, pied posé
/** Les deux images fixes. */
export const os = (B, p) => ({ ra: -.14 * p, hd: -.22 + .16 * p, cri: p, chv: p, w1: .1 + .22 * p, w2: -.16 + .2 * p, wo: 0, qu: 0, ph: 0, ft1: 0, ft2: 0, dep: [-12 * p, 0], bsn: [0, 0], kA: Z, kJ: Z, bD: [0, -6, 0], bB: [-.2, 1, .1], ...(p
  ? { aC: [58, -244, 84], aM: [20, -312, 98], aD: [-34, 22, 0], aB: [-.2, 1, 0], bC: [-36, -182, -64], bM: [-92, -162, -56], n1: [30, -86, 40], j1: [80, -52, 42], f1: [56, -11, 44], n2: [-34, -100, -32], j2: [-6, -50, -36], f2: [-38, -9, -38] }
  : { aC: [38, -178, 66], aM: [2, -126, 82], aD: [-4, 0, 0], aB: [-.6, .8, 0], bC: [-40, -196, -62], bM: [-98, -196, -54], n1: [18, -84, 38], j1: [60, -46, 40], f1: [38, -9, 42], n2: [-18, -94, -32], j2: [16, -46, -36], f2: [-14, -9, -38] }) });
// bras : haut, avant-bras, doigts, dessous de la main
const G1 = { garde: [[30, 48, 24], [-36, 52, 16], [-4, 0, 0], [-.6, .8, 0]], leve: [[50, -18, 42], [-38, -68, 14], [-34, 22, 0], [-.2, 1, 0]], jete: [[-20, 42, 42], [-56, 22, 6], [-6, 8, 0], [-.4, .9, 0]], vol: [[36, 40, 26], [30, 54, 8], [0, 8, 0], [-.7, .6, 0]] };
const G2 = { garde: [[-36, 30, -22], [-58, 0, 8], [0, -6, 0], [-.2, 1, .1]], ouvert: [[-30, -16, -38], [-44, -44, 0], [-14, -4, 0], [-.6, .7, 0]], jete: [[-18, 46, -20], [-36, 44, 0], [-6, 0, 0], [-.6, .8, 0]], vol: [[-10, 48, -20], [-34, 46, 4], [-8, 0, 0], [-.6, .7, 0]] };
/** p : { ra, hd tête, cri, chv, w1, w2, wo ailes, qu queue, ph, dx, dy, b1, b2, p1, p2 : pieds [x, y, penchant, tourné] } */
function pose({ ra = 0, hd = -.22, cri = 0, chv = 0, w = 0, wo = 0, qu = 0, ph = 0, dx = 0, dy = 0, b1 = G1.garde, b2 = G2.garde, p1 = P1, p2 = P2 }) {
  const [aC, aM] = bras(E1, b1[0], b1[1], 61.5, 65.3), [bC, bM] = bras(E2, b2[0], b2[1], 51.8, 58.6), h = [H[0] + dx * .6, H[1] + dy], [n1, j1] = patte(h, p1, L1), [n2, j2] = patte(h, p2, L2);
  const corps = (q) => { const r = tourne(q, [16, -110], ra); return [r[0] + dx * .85, r[1] + dy]; }, m = tourne(aM, BA, ra);
  return { uni: { ra, hd, cri, chv, w1: .1 + w, w2: -.16 + w, wo, qu, ph, ft1: p1[3] ?? 0, ft2: p2[3] ?? 0, dep: [dx, dy], bsn: [dx * .6, dy], aC, aM, aD: b1[2], aB: b1[3], bC, bM, bD: b2[2], bB: b2[3], n1: [...n1, 38], j1: [...j1, 40], f1: [p1[0], p1[1], 42], n2: [...n2, -32], j2: [...j2, -36], f2: [p2[0], p2[1], -38], kA: [m[0] + dx - 2, m[1] + dy + 126, 0], kJ: [n1[0] - 18, n1[1] + 84, 0] }, corps, tete: corps, tour: ra };
}
export const film = () => ({
  // voûté, il souffle ; ses ailes s'ouvrent et se ferment, ses griffes jouent
  repos: boucle(10, (f) => { const s = S(f * t), c = C(f * t); return pose({ ph: f * t, dy: 3 + 3 * s, ra: .02 * c, hd: -.22 + .03 * S(f * t - .7), cri: .12 + .12 * s, w: .09 * S(f * t - .5), wo: .1 * c, qu: 12 * S(f * t - 1), b1: mele(G1.garde, G1.vol, .1 + .1 * s), b2: mele(G2.garde, G2.ouvert, .1 - .1 * c) }); }),
  // il ne court pas : il vole, pattes pendantes, un grand coup d'ailes par tour
  course: boucle(8, (f) => { const s = S(f * t), c = C(f * t), dy = -56 + 13 * c; return pose({ ph: f * t, dx: -10, dy, ra: -.3 + .04 * s, hd: -.05, cri: .3, chv: 1.2 + .4 * s, w: .12 + .6 * s, wo: .22 * c, qu: 26 * S(f * t - 1), b1: mele(G1.vol, G1.garde, .3 + .25 * s), b2: mele(G2.vol, G2.garde, .5 + .3 * s), p1: [84 + 4 * s, dy - 18 + 5 * c, 1.15, -.75], p2: [44 + 4 * c, dy - 8 - 5 * s, .95, -.6] }); }),
  // se ramasse, se cabre ailes ouvertes, aspire, se jette en avant et crache, retombe
  attaque: [
    pose({ ph: .6, dy: 16, dx: 6, ra: -.08, hd: -.36, w: .3, wo: -.1, qu: 12, b2: mele(G2.garde, G2.jete, .5) }),
    pose({ ph: 1.4, dy: 4, dx: 10, ra: .1, hd: -.3, cri: .15, chv: .3, w: -.12, wo: .12, qu: -8, b1: mele(G1.garde, G1.leve, .75), b2: mele(G2.garde, G2.ouvert, .6) }),
    pose({ ph: 2.3, dy: -7, dx: 14, ra: .2, hd: -.12, cri: .7, chv: .4, w: -.34, wo: .25, qu: -18, b1: G1.leve, b2: G2.ouvert, p2: [-24, -9, .6] }),
    pose({ ph: 3.2, dy: 14, dx: -30, ra: -.26, hd: -.1, cri: 1.5, chv: 1.8, w: .42, wo: -.05, qu: 24, b1: G1.jete, b2: G2.jete, p1: [58, -11, .75], p2: [-46, -9, .45] }),
    pose({ ph: 4.1, dy: 17, dx: -34, ra: -.29, hd: -.08, cri: 1.35, chv: 1.4, w: .5, wo: 0, qu: 30, b1: mele(G1.jete, G1.vol, .3), b2: G2.jete, p1: [58, -11, .78], p2: [-46, -9, .45] }),
    pose({ ph: 5, dy: 11, dx: -16, ra: -.13, hd: -.16, cri: .55, chv: .7, w: .24, qu: 12, b1: mele(G1.jete, G1.garde, .6), b2: mele(G2.jete, G2.garde, .5), p1: [48, -10, .62], p2: [-32, -9, .55] }),
    pose({ ph: 5.8, dy: 5, dx: -3, ra: -.02, cri: .15, w: .06 }),
  ],
});
