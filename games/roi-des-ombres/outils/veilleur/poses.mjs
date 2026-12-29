// Les mouvements du Veilleur blême : il flotte, ses yeux clignent, sa lanterne balance ; il disparaît puis surgit, tous les yeux ouverts. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, boucle, mele } from '../bestiaire/mouvement.mjs';
const PIVOT = [20, -110], LAN = [-164, -236, -44];
const G1 = { garde: [[-6, -152, 72], [-58, -140, 70]], griffe: [[-44, -182, 78], [-110, -184, 66]], serre: [[-8, -158, 74], [-52, -178, 62]], leve: [[6, -250, 88], [-26, -304, 84]], bas: [[-48, -172, 76], [-98, -132, 62]], arriere: [[34, -164, 78], [66, -120, 82]] };
/** Les deux images fixes. */
export const os = (B, p) => ({ ra: -.12 * p, ouv: p, fe: 0, cl: 0, chv: p, vent: 0, ph: 0, mn1: p, dep: [-12 * p, 0], bas: [0, 0], yx: [-8 * p, 0], cv: [-22 * p, -26 * p, 14 * p], cf: p ? [-60, -26, -50] : [-86, -6, -46], lan: p ? [-186, -262, -30] : LAN, ...(p
  ? { aC: G1.griffe[0], aW: G1.griffe[1], bC: [-56, -196, -58], bW: [-112, -216, -32] } : { aC: G1.garde[0], aW: G1.garde[1], bC: [-44, -176, -60], bW: [-90, -190, -42] }) });
/** p : cr = crosse déplacée, pi = son pied, ba = balancement de la lanterne */
function pose({ ra = 0, ouv = 0, fe = 0, cl = .1, chv = 0, vent = 6, ph = 0, mn = 0, dx = 0, dy = 0, bx = dx * .4, by = dy, cr = [0, 0], pi = cr, ba = 0, a = G1.garde }) {
  const corps = (q) => { const r = tourne(q, PIVOT, ra); return [r[0] + dx * .85, r[1] + dy]; };
  return { uni: { ra, ouv, fe, cl, chv, vent, ph, mn1: mn, dep: [dx, dy], bas: [bx, by], yx: [(dx + bx) * .45, (dy + by) / 2], cv: [cr[0], cr[1], 0], cf: [-86 + pi[0], -6 + pi[1], -46], lan: [LAN[0] + cr[0] + ba, LAN[1] + cr[1] - Math.abs(ba) * .15, -44], aC: a[0], aW: a[1], bC: [-44 + cr[0] * .5, -176 + cr[1] * .5, -60], bW: [-90 + cr[0], -190 + cr[1], -42] }, corps, tete: corps, tour: ra };
}
const S = Math.sin, t = Math.PI * 2;
export const film = () => ({
  repos: boucle(10, (f) => { const s = S(f * t), c = Math.cos(f * t), dy = -5 - 5 * s; return pose({ ph: f * t, dy, by: -4 - 4 * S(f * t - .7), ra: .02 * c, cl: .22, ouv: .2, chv: .2 * c, cr: [0, -dy * .6], ba: 9 * c, a: mele(G1.garde, G1.serre, .35 + .35 * s) }); }),
  course: boucle(8, (f) => { const s = S(f * t); return pose({ ph: f * t, vent: 10, dy: -12 - 5 * s, by: -12 - 5 * S(f * t - .8), dx: -20, bx: 14, ra: -.2 + .02 * s, ouv: .4, chv: .8 + .15 * s, cr: [-4, -16 - 3 * s], pi: [34, -30], ba: 14 + 8 * S(f * t - 1), a: mele(G1.arriere, G1.garde, .15 + .1 * s) }); }),
  // ferme tous ses yeux et s'efface, surgit crosse levée, tous les yeux ouverts, frappe et griffe, recule, se repose
  attaque: [
    pose({ ph: .6, dy: 6, dx: 6, ra: .03, fe: .6, chv: -.3, ba: 6, a: G1.serre }),
    pose({ ph: 1.4, dy: 10, dx: 12, ra: .08, fe: 1, chv: -.6, cr: [8, -6], ba: 10, a: G1.serre }),
    pose({ ph: 2.2, vent: 9, dy: -16, dx: 6, ra: .06, ouv: .8, chv: .5, mn: .5, cr: [2, -34], ba: -8, a: mele(G1.serre, G1.leve, .7) }),
    pose({ ph: 3, vent: 12, dy: -26, dx: 2, bx: 6, ra: .1, ouv: 1.35, chv: 1.3, mn: 1, cr: [6, -52], ba: -16, a: G1.leve }),
    pose({ ph: 3.9, vent: 12, dy: -2, dx: -30, bx: 4, ra: -.27, ouv: 1.2, chv: 1.5, mn: -1, cr: [-26, 6], pi: [44, -16], ba: -26, a: G1.bas }),
    pose({ ph: 4.8, vent: 9, dy: -8, dx: -4, bx: -6, ra: -.04, ouv: .5, chv: .5, cr: [-6, 0], pi: [8, -6], ba: 20, a: mele(G1.bas, G1.garde, .6) }),
    pose({ ph: 5.6, dy: -3, ra: .02, ouv: .1, ba: -10, a: mele(G1.garde, G1.serre, .3) }),
  ],
});
