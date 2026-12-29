// Les mouvements du Roi creux : il flotte, le feu de l'âme danse dans sa main, ses sept épées tournent autour de lui et s'abattent toutes ensemble. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, boucle, bras, mele } from '../bestiaire/mouvement.mjs';
const BA = [20, -130], S = Math.sin, C = Math.cos, t = Math.PI * 2, plus = (a, b) => a.map((x, i) => x + b[i]);
/** Les deux images fixes. */
export const os = (B, p) => ({ ra: -.07 * p, hd: -.1 + .08 * p, op: .12 + .88 * p, fe: p, ph: 0, cap: 16 * p, tr: 0, ond: 0, hA: 0, hS: .46 + .03 * p, hR: 18 * p, hF: 0, dep: [-10 * p, 0], bsn: [0, 0], hC: [16 - 16 * p, -318 + 2 * p], ...(p
  ? { O: [-112, -222, 16], aC: [60, -300, 108], aW: [16, -366, 116], aG: [-46, 30, 0], aB: [-.3, 1, 0], bC: [-50, -316, -88], bW: [-108, -366, -82], bG: [-30, 26, 0], eC: [-14, -176, 84], eO: [34, 24, 32], fC: [-66, -194, -62], fO: [-6, 28, -42] }
  : { O: [-74, -200, 26], aC: [52, -234, 100], aW: [26, -172, 116], aG: [-14, 0, 0], aB: [-.5, .8, 0], bC: [-54, -264, -92], bW: [-112, -274, -80], bG: [0, 4, 0], eC: [0, -172, 78], eO: [28, 16, 26], fC: [-50, -188, -60], fO: [-6, 20, -34] }) });
// grands bras : direction du haut, de l'avant-bras, de la main (ajoutée), paume
const G1 = { garde: [[42, 46, 40], [-26, 62, 16], [-14, 0, 0], [-.5, .8, 0]], haut: [[50, -20, 48], [-44, -66, 8], [-46, 30, 0], [-.3, 1, 0]], abat: [[-40, 14, 48], [-66, 26, 4], [-10, 20, 0], [.2, 1, 0]], arriere: [[56, 34, 32], [44, 50, 8], [10, 10, 0], [-.4, .9, 0]] };
const G2 = { garde: [[-52, 16, -34], [-58, -10, 12], [0, 4, 0], [-.2, 1, .1]], haut: [[-48, -36, -30], [-58, -50, 6], [-30, 26, 0], [-.2, 1, .1]], abat: [[-52, 4, -30], [-60, 24, 6], [-6, 24, 0], [.2, 1, .1]], arriere: [[-24, 44, -38], [-34, 48, 6], [-10, 8, 0], [-.4, 1, .1]] };
/** p : { ra penché (négatif = vers l'avant), hd, op, fe, ph, cap, tr, ond, hA, hS, hR : auréole, dx, dy, bx, by : robe, hx, hy : auréole en plus du corps, o : feu déplacé, a1, a2 : bras } */
function pose({ ra = 0, hd = -.1, op = .12, fe = 0, ph = 0, cap = 0, tr = 0, ond = 7, hA = 0, hS = .46, hR = 0, dx = 0, dy = 0, bx = dx * .6, by = dy, hx = 0, hy = 0, o = [0, 0, 0], a1 = G1.garde, a2 = G2.garde }) {
  const [aC, aW] = bras([10, -280, 60], a1[0], a1[1], 74, 71), [bC, bW] = bras([-2, -280, -58], a2[0], a2[1], 65, 62), corps = (v) => { const r = tourne(v, [17, -130], ra); return [r[0] + dx * .85, r[1] + dy]; }, h = tourne([16, -318], BA, ra);
  return { uni: { ra, hd, op, fe, ph, cap, tr, ond, hA, hS, hR, hF: 3.5, dep: [dx, dy], bsn: [bx, by], hC: [h[0] + dx + hx, h[1] + dy + hy], O: plus([-74, -200, 26], o), aC, aW, aG: a1[2], aB: a1[3], bC, bW, bG: a2[2], eC: plus([0, -172, 78], o.map((x) => x * .3)), eO: [28 + 6 * fe, 16 + 8 * fe, 26 + 6 * fe], fC: plus([-50, -188, -60], o.map((x) => x * .4)), fO: [-6, 20 + 8 * fe, -34 - 8 * fe], }, corps, tete: corps, tour: ra + (hd + .1) };
}
export const film = () => ({
  // il flotte ; les épées respirent, la mâchoire tremble, une main bat la mesure
  repos: boucle(10, (f) => { const s = S(f * t), c = C(f * t); return pose({ ph: f * t, dy: -11 - 6 * s, by: -9 - 5 * S(f * t - .7), dx: 2 * c, ra: .018 * c, hd: -.1 + .04 * S(f * t - .8), op: .16 + .12 * s, fe: .15 + .15 * s, cap: 6 * S(f * t - 1), tr: 5 * S(f * t - 1.2), hA: .05 * S(f * t - .5), hy: 3 * c, o: [2 * c, -3 - 4 * S(f * t - .4), 0], a1: mele(G1.garde, G1.arriere, .14 + .14 * c), a2: mele(G2.garde, G2.haut, .1 + .1 * s) }); }),
  // il file penché, robe et cape à la traîne, les épées couchées derrière lui
  course: boucle(8, (f) => { const s = S(f * t), c = C(f * t); return pose({ ph: f * t, dy: -20 - 5 * s, dx: -24, by: -18 - 5 * S(f * t - .7), ra: -.2 + .02 * s, hd: .02, op: .4 + .12 * s, fe: .4 + .15 * c, cap: 38 + 8 * s, tr: 46 + 6 * S(f * t - 1), ond: 9, hA: .5 + .05 * s, hS: .36, hx: 14, a1: mele(G1.arriere, G1.garde, .1 + .08 * s), a2: mele(G2.arriere, G2.garde, .12 - .08 * c), o: [-8, -6 + 3 * c, 0] }); }),
  // se referme sur le feu, lève les bras, les épées s'écartent et tournent, puis toutes s'abattent devant lui
  attaque: [
    pose({ ph: .6, dy: -5, dx: 6, ra: .07, hd: .04, op: .1, fe: .3, tr: -6, hS: .4, hR: -8, hA: .08, o: [14, 2, 0], a1: mele(G1.garde, G1.abat, .3), a2: mele(G2.garde, G2.arriere, .4) }),
    pose({ ph: 1.4, dy: -16, dx: 12, ra: .12, hd: -.02, op: .45, fe: .8, cap: 8, tr: 6, hS: .5, hR: 8, hA: .3, o: [4, -8, 0], a1: mele(G1.garde, G1.haut, .6), a2: mele(G2.garde, G2.haut, .6) }),
    pose({ ph: 2.3, dy: -26, dx: 12, ra: .15, hd: -.1, op: .95, fe: 1.3, cap: 18, tr: 12, hS: .52, hR: 26, hA: .55, o: [-16, -22, 0], a1: G1.haut, a2: G2.haut }),
    pose({ ph: 3.2, dy: -24, dx: -8, ra: .02, hd: -.04, op: 1.15, fe: 1.5, cap: 28, tr: 20, ond: 9, hS: .34, hR: 30, hA: -.5, hx: -16, o: [-30, -24, 0], a1: mele(G1.haut, G1.abat, .25), a2: mele(G2.haut, G2.abat, .25) }),
    pose({ ph: 4.1, dy: -8, dx: -34, by: -12, ra: -.22, hd: .06, op: 1.2, fe: 1.1, cap: 40, tr: 34, ond: 10, hS: .2, hR: 34, hA: -2.12, hx: -46, hy: 74, o: [-26, -8, 0], a1: G1.abat, a2: G2.abat }),
    pose({ ph: 5, dy: -10, dx: -18, ra: -.1, hd: 0, op: .6, fe: .6, cap: 20, tr: 16, hS: .34, hR: 12, hA: -1, hx: -20, hy: 18, o: [-10, -4, 0], a1: mele(G1.abat, G1.garde, .5), a2: mele(G2.abat, G2.garde, .5) }),
    pose({ ph: 5.8, dy: -9, dx: -3, ra: -.02, op: .2, fe: .25, cap: 5, tr: 4, hS: .44, hR: 2, hA: -.14 }),
  ],
});
