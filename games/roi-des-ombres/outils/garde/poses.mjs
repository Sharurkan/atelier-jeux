// Les mouvements du Garde creux : armure vide, hache en main. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, cycle, boucle, bras, mele, jambes, FOULEE } from '../bestiaire/mouvement.mjs';
const PIVOT = [10, -120], E1 = [4, -208, 62], E2 = [-6, -208, -58];
/** Les deux images fixes. */
export const os = (B, p) => ({ ra: -.13 * p, ph: 0, vent: 0, chv: p, cp: p, pg: 0, ft1: 0, ft2: 0, tt: p, dep: [-14 * p, 0], bsn: [0, 0], ...(p
  ? { n1: [34, -66, 54], a1: [80, -20, 42], n2: [-62, -72, -38], a2: [-64, -15, -30], aC: [40, -238, 108], aM: [6, -288, 98], aD: [-.40, -.91, -.05], aB: [-.6, .8, -.2], aH: [-.91, .40, 0], bC: [-52, -184, -78], bM: [-108, -176, -60] }
  : { n1: [22, -68, 54], a1: [56, -17, 42], n2: [-42, -76, -38], a2: [-40, -15, -30], aC: [38, -154, 98], aM: [-14, -112, 102], aD: [-.84, .46, -.12], aB: [.1, 1, -.3], aH: [-.4, -.9, .1], bC: [-34, -164, -76], bM: [-84, -166, -62] }) });
// bras à la hache : haut, avant-bras, manche, doigts, tranchant
const G1 = { garde: [[34, 54, 36], [-52, 42, 4], [-.84, .46, -.12], [.1, 1, -.3], [-.4, -.9, .1]], arriere: [[48, 36, 38], [36, 48, 10], [.93, -.05, .12], [.6, -.8, 0], [-.05, -1, 0]], charge: [[52, -8, 45], [2, -62, 0], [.62, -.78, 0], [-.9, .1, 0], [-.78, -.62, 0]], haut: [[24, -46, 46], [-34, -52, -8], [-.18, -.98, 0], [-.7, .7, 0], [-.98, .18, 0]], frappe: [[-36, 34, 44], [-62, 16, -4], [-.97, -.24, 0], [.2, .97, 0], [-.24, .97, 0]], traine: [[0, 58, 40], [-54, 30, 4], [-.99, .06, -.05], [.1, 1, -.1], [.06, .99, 0]] };
const G2 = { garde: [[-28, 44, -18], [-50, -2, 14]], griffe: [[-46, 24, -20], [-56, 8, 18]], arriere: [[36, 38, -22], [36, 34, -8]], leve: [[-42, -8, -26], [-46, -28, 14]] };
function pose(p) {
  const { ra = 0, ph = 0, vent = 6, chv = 0, cp = 0, pg = 0, tt = 0, b1 = G1.garde, b2 = G2.garde } = p, { dx, dy, J } = jambes(p, [22, -112], [55, 61], [-51, 12], 14);
  const [aC, aM] = bras(E1, b1[0], b1[1], 73, 66), [bC, bM] = bras(E2, b2[0], b2[1], 55, 54);
  const corps = (q) => { const r = tourne(q, PIVOT, ra); return [r[0] + dx * .85, r[1] + dy]; };
  return { uni: { ra, ph, vent, chv, cp, pg, tt, ft1: J[1].f, ft2: J[2].f, dep: [dx, dy], bsn: [dx, dy], n1: [...J[1].k, 54], a1: [...J[1].c, 42], n2: [...J[2].k, -38], a2: [...J[2].c, -30], aC, aM, aD: b1[2], aB: b1[3], aH: b1[4], bC, bM }, corps, tete: corps, tour: ra };
}
const S = Math.sin, t = Math.PI * 2, P = { j1: { au: [56, -17] }, j2: { au: [-40, -15] } };
export const film = () => ({
  repos: boucle(10, (f) => { const s = S(f * t), c = Math.cos(f * t); return pose({ ...P, ph: f * t, dy: 4 + 3 * s, ra: .02 * c, tt: .4 * s, chv: .15 * c, cp: .1 * c, b1: mele(G1.garde, G1.traine, .08 + .08 * s), b2: mele(G2.garde, G2.griffe, .3 + .3 * c) }); }),
  course: boucle(8, (f) => { const s = S(f * t * 2); return pose({ ph: f * t, vent: 9, ra: -.24 + .03 * s, chv: .7 + .1 * s, cp: 1.5 + .2 * s, pg: .8 + .3 * s, tt: 1, j1: cycle(FOULEE, f), j2: cycle(FOULEE, f + .5), leve: 6 * Math.max(0, S(f * t * 2 - 1.2)), b1: mele(G1.arriere, G1.garde, .06 + .06 * s), b2: mele(G2.griffe, G2.arriere, .3 + .3 * Math.cos(f * t)) }); }),
  // recule la hache, l'arme, s'élance hache levée, l'abat, la relève, se replace
  attaque: [
    pose({ ...P, ph: .6, dy: 10, dx: 10, ra: .04, b1: mele(G1.arriere, G1.garde, .15), b2: G2.griffe }),
    pose({ ...P, ph: 1.4, dy: 14, dx: 18, ra: .12, chv: -.2, b1: G1.charge, b2: G2.leve }),
    pose({ ph: 2.2, vent: 9, ra: .02, chv: .5, cp: .9, pg: .5, tt: 1, b1: mele(G1.charge, G1.haut, .7), b2: G2.griffe, j1: [-.25, -.8, -.4], j2: [.95, .1, .1], leve: 0 }),
    pose({ ph: 3, vent: 10, dx: -6, ra: -.06, chv: 1, cp: 1.3, pg: .8, tt: 1.5, b1: G1.haut, b2: G2.arriere, j1: [-.45, -1.05, -.8], j2: [1.05, .15, .1], leve: 8 }),
    pose({ ph: 3.8, vent: 10, dx: -34, dy: 26, ra: -.34, chv: 1.5, cp: 1.7, pg: .6, tt: 0, b1: G1.frappe, b2: G2.arriere, j1: { au: [62, -24], f: -.45 }, j2: { au: [-84, -15] } }),
    pose({ ph: 4.7, dx: -14, dy: 14, ra: -.14, chv: .5, cp: .8, b1: G1.traine, b2: mele(G2.arriere, G2.garde, .6), j1: { au: [58, -18], f: -.1 }, j2: { au: [-62, -15] } }),
    pose({ ...P, ph: 5.5, dy: 9, ra: -.03, cp: .2, b1: mele(G1.traine, G1.garde, .7) }),
  ],
});
