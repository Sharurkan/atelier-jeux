// Les mouvements du Chevalier noir : épée plantée, il attend ; il charge lame en avant, la lève et l'abat. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, cycle, boucle, bras, mele, jambes, FOULEE } from '../bestiaire/mouvement.mjs';
const PIVOT = [16, -150], E1 = [4, -236, 52], E2 = [-6, -236, -50];
/** Les deux images fixes. */
export const os = (B, p) => ({ ra: -.15 * p, ph: 0, vent: 0, chv: p, cp: p, pg: p, ft1: 0, ft2: 0, dep: [-22 * p, 0], bas: [0, 0], ...(p
  ? { n1: [26, -78, 46], a1: [74, -20, 38], n2: [-58, -82, -34], a2: [-66, -14, -28], aC: [52, -206, 92], aM: [96, -176, 104], aB: [-.2, 1, 0], bC: [-58, -220, -68], bM: [-104, -226, -26], bD: [-.80, .60, -.04], bH: [-.60, -.80, 0] }
  : { n1: [10, -80, 44], a1: [34, -16, 38], n2: [-28, -84, -32], a2: [-34, -14, -28], aC: [34, -196, 82], aM: [16, -146, 98], aB: [-.9, .2, -.2], bC: [-40, -206, -62], bM: [-86, -196, -18], bD: [.03, 1, 0], bH: [.89, 0, .45] }) });
// bras libre : haut, avant-bras, doigts ; bras à l'épée : haut, avant-bras, lame, plat
const G1 = { garde: [[30, 40, 30], [-18, 50, 16], [-.9, .2, -.2]], arriere: [[48, 30, 40], [44, 30, 12], [-.2, 1, 0]], devant: [[-10, 44, 36], [-54, 8, 6], [0, 1, 0]], leve: [[36, -10, 44], [14, -50, 10], [-.8, .3, 0]] };
const G2 = { garde: [[-34, 30, -12], [-46, 10, 44], [.03, 1, 0], [.89, 0, .45]], pointe: [[-46, 20, -18], [-50, 0, 40], [-.96, .28, 0], [-.28, -.96, 0]], tire: [[-20, 34, -26], [-36, -34, 30], [-.42, -.9, 0], [-.9, .42, 0]], haut: [[-22, -40, -22], [-20, -58, 22], [.12, -.99, 0], [-.99, -.12, 0]], frappe: [[-46, 8, -14], [-62, 18, 26], [-.887, .46, 0], [.46, .887, 0]], bas: [[-30, 36, -14], [-52, 24, 36], [-.72, .69, 0], [-.69, -.72, 0]] };
function pose(p) {
  const { ra = 0, ph = 0, vent = 6, chv = 0, cp = 0, pg = 0, b1 = G1.garde, b2 = G2.garde, plante } = p, { dx, dy, J } = jambes(p, [16, -148], [70, 69], [-43, 15], 16);
  const [aC, aM] = bras(E1, b1[0], b1[1], 58, 56); let [bC, bM] = bras(E2, b2[0], b2[1], 48, 65), bD = b2[2];
  if (plante) { const m = tourne([-86 - dx, -196 - dy], PIVOT, -ra); bM = [...m, -18]; bC = [(bM[0] - 6) / 2 + 6, (bM[1] - 236) / 2 + 10, -62]; bD = [...tourne([.03, 1], [0, 0], -ra), 0]; } // l'épée reste plantée dans le sol
  const corps = (q) => { const r = tourne(q, PIVOT, ra); return [r[0] + dx * .85, r[1] + dy]; };
  return { uni: { ra, ph, vent, chv, cp, pg, ft1: J[1].f, ft2: J[2].f, dep: [dx, dy], bas: [dx, dy], n1: [...J[1].k, 44], a1: [...J[1].c, 38], n2: [...J[2].k, -32], a2: [...J[2].c, -28], aC, aM, aB: b1[2], bC, bM, bD, bH: b2[3] }, corps, tete: corps, tour: ra };
}
const S = Math.sin, t = Math.PI * 2, P = { j1: { au: [34, -16] }, j2: { au: [-34, -14] } };
export const film = () => ({
  repos: boucle(10, (f) => { const s = S(f * t), c = Math.cos(f * t); return pose({ ...P, plante: 1, ph: f * t, vent: 8, dy: 4 + 3 * s, ra: .015 * c, chv: .2 + .15 * c, cp: .2 + .15 * s, pg: .1 * s, b1: mele(G1.garde, G1.arriere, .1 + .1 * s) }); }),
  course: boucle(8, (f) => { const s = S(f * t * 2), c = Math.cos(f * t); return pose({ ph: f * t, vent: 11, ra: -.22 + .03 * s, chv: 1 + .1 * s, cp: 1.7 + .2 * s, pg: 1.2 + .3 * s, j1: cycle(FOULEE, f), j2: cycle(FOULEE, f + .5), leve: 6 * Math.max(0, S(f * t * 2 - 1.2)), b1: mele(G1.arriere, G1.devant, .35 - .35 * c), b2: mele(G2.pointe, G2.bas, .12 + .12 * s) }); }),
  // arrache l'épée, l'arme, bondit lame au ciel, l'abat, la dégage, la replante
  attaque: [
    pose({ ...P, ph: .6, dy: 10, dx: 8, ra: -.04, b1: G1.arriere, b2: G2.bas, chv: .2 }),
    pose({ ...P, ph: 1.4, dy: 14, dx: 16, ra: .1, chv: -.1, b1: G1.devant, b2: G2.tire }),
    pose({ ph: 2.2, vent: 10, ra: .06, chv: .6, cp: .8, pg: .6, b1: mele(G1.devant, G1.leve, .4), b2: mele(G2.tire, G2.haut, .7), j1: [-.2, -.7, -.4], j2: [.95, .1, .1], leve: 2 }),
    pose({ ph: 3, vent: 12, dx: -6, ra: .02, chv: 1.1, cp: 1.3, pg: 1, b1: G1.leve, b2: G2.haut, j1: [-.4, -1.1, -.8], j2: [1.1, .1, .1], leve: 14 }),
    pose({ ph: 3.8, vent: 12, dx: -40, dy: 28, ra: -.32, chv: 1.6, cp: 1.8, pg: 1, b1: G1.arriere, b2: G2.frappe, j1: { au: [64, -26], f: -.5 }, j2: { au: [-82, -14] } }),
    pose({ ph: 4.7, dx: -16, dy: 14, ra: -.12, chv: .7, cp: .9, pg: .3, b1: mele(G1.arriere, G1.garde, .4), b2: mele(G2.frappe, G2.bas, .7), j1: { au: [48, -18], f: -.1 }, j2: { au: [-58, -14] } }),
    pose({ ...P, plante: 1, ph: 5.5, dy: 8, ra: -.02, chv: .2, cp: .3 }),
  ],
});
