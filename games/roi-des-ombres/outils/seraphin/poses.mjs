// Les mouvements du Séraphin : il flotte, six ailes battantes, arme sa lance et fond sur sa cible. x vers l'arrière, y vers le bas (sol à 0), z vers nous.
import { tourne, boucle } from '../bestiaire/mouvement.mjs';
const PIVOT = [16, -150], S = Math.sin, C = Math.cos, t = Math.PI * 2;
// une pose complète : jambes (genou, cheville), bras libre (coude, main, doigts), bras à la lance (coude, main, pointe)
const POSES = {
  repos: { n1: [-14, -96, 44], a1: [14, -40, 38], n2: [4, -78, -30], a2: [30, -22, -26], aC: [40, -196, 84], aM: [14, -156, 112], aB: [-.7, .5, .3], bC: [-44, -204, -58], bM: [-88, -206, -14], bD: [-.72, .69, 0] },
  frappe: { n1: [2, -98, 44], a1: [44, -46, 38], n2: [6, -84, -32], a2: [54, -34, -28], aC: [50, -210, 92], aM: [92, -190, 104], aB: [-.2, 1, 0], bC: [-58, -224, -60], bM: [-112, -226, -14], bD: [-.95, .3, 0] },
  arme: { n1: [-24, -100, 44], a1: [0, -46, 38], n2: [2, -80, -30], a2: [34, -30, -26], aC: [-2, -204, 98], aM: [-50, -214, 88], aB: [-.8, -.3, .1], bC: [36, -212, -78], bM: [-10, -236, -64], bD: [-.98, .16, 0] },
  vol: { n1: [6, -92, 42], a1: [56, -54, 36], n2: [18, -82, -30], a2: [70, -44, -26], aC: [42, -200, 90], aM: [70, -158, 98], aB: [0, 1, .1], bC: [-50, -214, -60], bM: [-96, -220, -16], bD: [-.9, .43, 0] },
};
const mele = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, a[n].map((x, i) => x + (b[n][i] - x) * k)]));
const uni = ({ ra = 0, ph = 0, vent = 0, cp = 0, pg = 0, al = 0, dx = 0, dy = 0, m }) => ({ ra, ph, vent, chv: 0, cp, pg, al, ft1: -.75, ft2: -.95, dep: [dx, dy], bas: [dx, dy], ...m,
  n1: [m.n1[0] + dx, m.n1[1] + dy, m.n1[2]], a1: [m.a1[0] + dx, m.a1[1] + dy, m.a1[2]], n2: [m.n2[0] + dx, m.n2[1] + dy, m.n2[2]], a2: [m.a2[0] + dx, m.a2[1] + dy, m.a2[2]], bH: [-m.bD[1], m.bD[0], 0] });
/** Les deux images fixes. */
export const os = (B, p) => uni(p ? { ra: -.15, cp: 1, pg: 1, al: -.7, dx: -22, m: POSES.frappe } : { m: POSES.repos });
function pose(p) {
  const { ra = 0, dx = 0, dy = 0, m } = p, corps = (q) => { const r = tourne(q, PIVOT, ra); return [r[0] + dx * .85, r[1] + dy]; };
  const n = Math.hypot(...m.bD), f = m.bM.map((x, i) => x + m.bD[i] / n * 280), r = tourne(f, PIVOT, ra);
  return { uni: uni(p), corps, tete: corps, tour: ra, bouche: [.868 * (r[0] + dx) + .497 * f[2], r[1] + dy] };
}
export const film = () => ({
  repos: boucle(10, (f) => pose({ ph: f * t, vent: 5, al: S(f * t), dy: -5 - 5 * S(f * t - .9), ra: .012 * C(f * t), cp: .15 + .15 * S(f * t - .6), pg: .12 * C(f * t), m: mele(POSES.repos, POSES.arme, .05 + .05 * S(f * t)) })),
  course: boucle(8, (f) => pose({ ph: f * t, vent: 9, al: 1.5 * S(f * t), dx: -10, dy: -8 - 8 * S(f * t - 1), ra: -.2 + .02 * S(f * t), cp: 1.4 + .2 * S(f * t), pg: 1 + .2 * C(f * t), m: POSES.vol })),
  // ramène la lance, ailes hautes, fond d'un seul battement, perce, se redresse
  attaque: [
    pose({ ph: .6, vent: 6, al: .6, dx: 6, dy: -4, ra: .03, m: mele(POSES.repos, POSES.arme, .5) }),
    pose({ ph: 1.4, vent: 7, al: 1.2, dx: 14, dy: -10, ra: .08, m: POSES.arme }),
    pose({ ph: 2.2, vent: 9, al: 1.4, dx: 16, dy: -14, ra: .1, cp: .3, m: POSES.arme }),
    pose({ ph: 3, vent: 10, al: .1, dx: -14, dy: -8, ra: -.08, cp: 1, pg: .8, m: mele(POSES.arme, POSES.frappe, .6) }),
    pose({ ph: 3.8, vent: 11, al: -1.3, dx: -40, dy: 0, ra: -.17, cp: 1.7, pg: 1.2, m: POSES.frappe }),
    pose({ ph: 4.7, vent: 8, al: -.7, dx: -22, dy: -2, ra: -.1, cp: 1, pg: .7, m: mele(POSES.frappe, POSES.repos, .4) }),
    pose({ ph: 5.5, vent: 6, al: -.2, dx: -6, dy: -4, ra: -.02, cp: .4, pg: .2, m: mele(POSES.frappe, POSES.repos, .85) }),
  ],
});
