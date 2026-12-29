// Les mouvements du Pilleur des bois. x vers l'arrière, y vers le bas (sol à 0), z vers nous ; tout est dans le repère de la bête.
import { tourne, vers, genou, cycle, boucle, bras } from '../bestiaire/mouvement.mjs';
const BA = [22, -82], COU = [-12, -148], L = [46, 43], Z = { 1: [38, 34], 2: [-36, -26] };
const E = { 1: [6, -142, 34], 2: [0, -140, -32] }; // épaules
/** Les deux images fixes. */
export const os = (B, p) => p
  ? { rc: .17, rt: 0, gu: 1, ore: 0, sac: 0, dep: [-18, 0], pF1: [-34, 9], pF2: [-34, 9], pK1: [-46, -54, 36], pC1: [-30, -15, 34], pK2: [34, -46, -32], pC2: [84, -20, -26], pE1: [22, -184, 72], pM1: [0, -240, 70], pL1: [-.8, -.62, .1], pH1: [-.5, .86, 0], pE2: [-46, -116, -56], pM2: [-108, -112, -44], pL2: [-.95, -.05, .1], pH2: [-.2, -1, 0] }
  : { rc: 0, rt: 0, gu: 0, ore: 0, sac: 0, dep: [0, 0], pF1: [-34, 9], pF2: [-34, 9], pK1: [-20, -52, 38], pC1: [2, -15, 34], pK2: [22, -44, -36], pC2: [50, -15, -26], pE1: [22, -106, 66], pM1: [-28, -96, 80], pL1: [-.94, .1, .3], pH1: [.2, -1, 0], pE2: [-26, -98, -58], pM2: [-84, -92, -46], pL2: [-.93, -.2, .1], pH2: [-.2, -1, 0] };
// gestes d'un bras : haut, avant-bras, lame, courbe de la lame
const G1 = { garde: [[.3, .7, .63], [-.95, .2, .27], [-.94, .1, .3], [-.2, -1, 0]], arme: [[.55, .4, .63], [-.85, -.45, .25], [-.82, -.52, .25], [.5, -.85, 0]], arriere: [[.75, .45, .5], [.9, .42, .1], [.93, .05, .3], [.1, -1, 0]], leve: [[.3, -.72, .63], [-.4, -.95, -.05], [-.8, -.62, .1], [-.62, .8, 0]], recul: [[.7, -.35, .62], [.1, -.98, .1], [.25, -.96, .1], [-.96, -.25, 0]], frappe: [[-.62, .2, .6], [-.93, .4, .05], [-.76, .64, .1], [.64, .76, 0]] };
const G2 = { garde: [[-.46, .75, -.46], [-.97, .1, .2], [-.93, -.2, .1], [-.2, -1, 0]], arriere: [[.7, .5, -.5], [.9, .3, -.1], [.95, -.05, -.1], [.1, -1, 0]], pointe: [[-.82, .43, -.43], [-.97, .06, .2], [-.95, -.05, .1], [-.2, -1, 0]], plie: [[.5, .7, -.5], [-.85, -.5, .1], [-.9, -.4, .1], [-.3, -1, 0]] };
const mele = (a, b, k) => a.map((v, i) => v.map((x, j) => x + (b[i][j] - x) * k));
/** p : { rc, rt, gu, ore, sac, dx, dy, b1, b2 : gestes ; j1, j2 : [cuisse, tibia, pied] (angles) ou { au: [x, y] } pour un pied posé ; leve : hauteur au-dessus du sol } */
function pose(p) {
  const { rc = 0, rt = 0, gu = 0, ore = 0, sac = 0, dx = 0 } = p; let dy = p.dy ?? 0; const u = {};
  const hanche = (n) => tourne([20, -78], BA, -rc), J = {};
  for (const n of [1, 2]) if (Array.isArray(p['j' + n])) { const [a, b, f] = p['j' + n], h = hanche(n), k = vers(h, a, L[0]), c = vers(k, b, L[1]); J[n] = { k, c, f: tourne([-34, 9], [0, 0], f) }; }
  if (p.leve !== undefined) dy = -p.leve - Math.max(...Object.values(J).map(({ c, f }) => Math.max(c[1] + 12, c[1] + f[1] + 6)));
  for (const n of [1, 2]) {
    if (J[n]) { J[n].k[0] += dx; J[n].k[1] += dy; J[n].c[0] += dx; J[n].c[1] += dy; } else { const h = hanche(n), c = p['j' + n].au; J[n] = { k: genou([h[0] + dx, h[1] + dy], c, L[0], L[1]), c, f: [-34, 9] }; }
    u['pK' + n] = [...J[n].k, Z[n][0]]; u['pC' + n] = [...J[n].c, Z[n][1]]; u['pF' + n] = J[n].f;
    const g = p['b' + n]; [u['pE' + n], u['pM' + n]] = bras(E[n], g[0], g[1], 53, n === 1 ? 52 : 59); u['pL' + n] = g[2]; u['pH' + n] = g[3];
  }
  // sur l'image : la bête est tournée d'un tiers, ses longueurs en x sont un peu plus courtes
  const corps = (q) => { const r = tourne(q, [19, -82], -rc); return [r[0] + dx * .85, r[1] + dy]; };
  return { uni: { ...u, rc, rt, gu, ore, sac, dep: [dx, dy] }, corps, tete: (q) => corps(tourne(q, [COU[0] * .85, COU[1]], -rt)), tour: -(rc + rt) };
}
const POSE = { j1: { au: [2, -15] }, j2: { au: [50, -15] } }; // pieds au repos
const PAS = [[.95, .25, .2], [.6, -.1, 0], [.15, -.35, 0], [-.3, -.75, -.35], [-.55, -1.15, -.95], [-.05, -1.5, -1.05], [.75, -.95, -.5], [1.1, -.2, .05]];
export function film() {
  const S = Math.sin, t = Math.PI * 2;
  return {
    repos: boucle(10, (f) => { const s = S(f * t), c = Math.cos(f * t); return pose({ ...POSE, dy: 2 + 2.5 * s, rc: .02 * s, rt: .035 * c, ore: 5 * s, sac: .03 * c, gu: .1 + .1 * s, b1: mele(G1.garde, G1.arriere, .08 + .08 * c), b2: mele(G2.garde, G2.pointe, .15 + .15 * s) }); }),
    course: boucle(8, (f) => { const s = S(f * t * 2 + .5); return pose({ rc: .3 + .03 * s, rt: -.2 - .03 * s, gu: .25, ore: -8 + 12 * s, sac: -.05 + .09 * S(f * t * 2 + 1.6), j1: cycle(PAS, f), j2: cycle(PAS, f + .5), b1: mele(G1.arriere, G1.garde, .12 + .12 * s), b2: mele(G2.arriere, G2.garde, .1 - .1 * s), leve: 7 * Math.max(0, S(f * t * 2 - 1.2)) }); }),
    // se tapit lames en arrière, bondit une lame levée, frappe des deux, recule, retombe
    attaque: [
      pose({ ...POSE, dy: 10, dx: 5, rc: .08, rt: -.06, ore: 6, b1: G1.arme, b2: G2.garde, gu: .1 }),
      pose({ ...POSE, dy: 24, dx: 12, rc: .16, rt: -.12, ore: 14, sac: .1, b1: G1.recul, b2: G2.plie, gu: .3 }),
      pose({ rc: .02, rt: .02, gu: .8, ore: 16, sac: .12, b1: mele(G1.recul, G1.leve, .7), b2: G2.plie, j1: [.7, -.6, -.35], j2: [-.6, -.95, -.9], leve: 0 }),
      pose({ rc: .06, rt: 0, gu: 1, ore: 6, sac: .02, b1: G1.leve, b2: G2.pointe, j1: [1.25, -.5, -.2], j2: [.35, -1.35, -.9], leve: 5 }),
      pose({ rc: .36, rt: -.18, gu: 1, ore: -18, sac: -.14, b1: G1.frappe, b2: G2.pointe, j1: [.95, .1, .05], j2: [-.45, -1.0, -.75], leve: 0 }),
      pose({ rc: -.04, rt: .04, gu: .3, ore: 14, sac: .1, b1: mele(G1.frappe, G1.garde, .6), b2: G2.garde, j1: [.75, -.5, -.2], j2: [.1, -1.05, -.55], leve: 6 }),
      pose({ ...POSE, dy: 18, rc: .1, rt: -.08, gu: .1, ore: -10, sac: -.08, b1: G1.garde, b2: G2.garde }),
    ],
  };
}
