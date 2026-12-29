// Les mouvements des araignées. x vers l'arrière, y vers le bas, z vers nous.
import { tourne, boucle } from '../bestiaire/mouvement.mjs';
const PIVOT = [100, 30], fixe = Object.fromEntries(boucle(8, (_, i) => ['p' + i, [0, 0, 0]]));
/** Les deux images fixes. */
export const os = (B, p) => ({ ra: .42 * p, la: 0, mc: p, le1: B.par.reine ? 0 : p, le2: p, bu: p, dep: [0, 0], ...fixe });
/** p : { ra cabré, la abdomen, mc crochets, le pattes avant levées, bu bras de la Reine, dx, dy, pattes : 8 décalages } */
function pose(B, p) {
  const { ra = 0, la = 0, mc = 0, le = 0, bu = 0, dx = 0, dy = 0, pattes = {} } = p;
  const corps = (q) => { const r = tourne(q, PIVOT, ra); return [r[0] + dx * .85, r[1] + dy]; };
  return { uni: { ra, la, mc, le1: B.par.reine ? 0 : le, le2: le, bu, dep: [dx, dy], ...fixe, ...pattes }, corps, tete: corps, tour: ra };
}
export function film(B) {
  const P = (p) => pose(B, p), S = Math.sin, t = Math.PI * 2;
  // une patte sur deux est posée et pousse vers l'arrière pendant que l'autre se lève et revient devant
  const pas = (f, i) => { const u = (((f + (i % 2) * .5 + (i > 3 ? .5 : 0) + (i % 4) * .04) % 1) + 1) % 1, a = B.par.reine ? 34 : 42; return u < .5 ? [-a + 4 * a * u, 0, 0] : [a * Math.cos((u - .5) * t), -46 * S((u - .5) * t), 0]; };
  const tape = (f) => ({ p0: [-8 * S(f * Math.PI) ** 2, -22 * Math.max(0, S(f * t * 2)) * (f < .5 ? 1 : 0), 0], p4: [0, -18 * Math.max(0, S(f * t * 2)) * (f >= .5 ? 1 : 0), 0] });
  return {
    repos: boucle(10, (f) => { const s = S(f * t), c = Math.cos(f * t); return P({ dy: 3 + 5 * s, ra: .02 * c, la: .035 * S(f * t + .8), mc: .18 + .18 * S(f * t * 2), bu: .12 + .12 * c, pattes: tape(f) }); }),
    course: boucle(8, (f) => P({ dy: 2 + 6 * S(f * t * 2), dx: -6, ra: -.03 + .025 * S(f * t * 2 + 1), la: .05 * S(f * t * 2 + 2), mc: .25 + .2 * S(f * t * 2), bu: .35 + .15 * S(f * t), pattes: Object.fromEntries(boucle(8, (_, i) => ['p' + i, pas(f, i)])) })),
    // se tasse, se cabre pattes levées, crache son fil, se jette en avant, recule, se repose
    attaque: [
      P({ dy: 20, dx: 6, ra: -.05, la: -.04, mc: 0, bu: -.15 }),
      P({ dy: 6, dx: 12, ra: .2, la: .03, mc: .4, le: .4, bu: .1 }),
      P({ dy: -6, dx: 6, ra: .43, la: .08, mc: 1, le: 1, bu: .8 }),
      P({ dy: -10, dx: -4, ra: .5, la: -.1, mc: 1.15, le: 1.08, bu: 1.1 }),
      P({ dy: 12, dx: -34, ra: -.06, la: -.14, mc: -.1, le: 0, bu: 1, pattes: { p0: [-40, 0, 10], p4: [-34, 0, 0], p1: [-14, 0, 0] } }),
      P({ dy: -4, dx: 4, ra: .1, la: .1, mc: .3, le: .15, bu: .5, pattes: { p0: [-14, -20, 0], p2: [8, -14, 0] } }),
      P({ dy: 14, ra: 0, la: .03, mc: .15, bu: .1 }),
    ],
  };
}
