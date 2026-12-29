// Les mouvements du Gobelin du tunnel. Regard à gauche, y vers le bas, angles en degrés. Cuisse et bras : positif = vers l'avant. Buste : négatif = penché en avant.
const rad = Math.PI / 180, SOL = 300;
const X = { 1: 116, 2: 168 }; // jambe du fond, jambe de devant
const os2 = (x) => ({ h: [x + 14, 214], g: [x + 8, 244], c: [x + 12, 278] }); // hanche, genou, cheville
const tour = ([x, y], [a, b], t) => { const c = Math.cos(t * rad), s = Math.sin(t * rad); return [a + (x - a) * c - (y - b) * s, b + (x - a) * s + (y - b) * c]; };
/** p : { corps, tete, mach, bras, main, bras2, arme, oreille : angles ; dx, dy : bassin ; j1, j2 : [cuisse, tibia, pied (angle à l'écran)], sinon le pied reste posé ; leve : hauteur au-dessus du sol } */
function pose(B, p) {
  const { dx = 0 } = p; let dy = p.dy ?? 0; const r = {};
  for (const n of [1, 2]) {
    const { h, g, c } = os2(X[n]), J = p['j' + n];
    if (J) { r['cuisse' + n] = J[0]; r['tibia' + n] = J[1]; r['pied' + n] = J[2] - J[0] - J[1]; continue; }
    const l1 = Math.hypot(g[0] - h[0], g[1] - h[1]), l2 = Math.hypot(c[0] - g[0], c[1] - g[1]), H = [h[0] + dx, h[1] + dy], d = Math.min(Math.hypot(c[0] - H[0], c[1] - H[1]), l1 + l2 - .1);
    const av = (a, b) => Math.atan2(a[0] - b[0], b[1] - a[1]) / rad, k = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) / rad, a = av(H, c) + k, G = [H[0] - Math.sin(a * rad) * l1, H[1] + Math.cos(a * rad) * l1];
    r['cuisse' + n] = a - av(h, g); r['tibia' + n] = av(G, c) - av(g, c) - r['cuisse' + n]; r['pied' + n] = -r['cuisse' + n] - r['tibia' + n];
  }
  if (p.leve !== undefined) { // le point le plus bas des pieds touche le sol
    let bas = 0; for (const n of [1, 2]) { const { h, g, c } = os2(X[n]); for (const q of [[X[n] - 24, 300], [X[n] + 24, 300]]) bas = Math.max(bas, tour(tour(tour(q, c, r['pied' + n]), g, r['tibia' + n]), h, r['cuisse' + n])[1]); }
    dy = SOL - p.leve - bas;
  }
  for (const k of ['corps', 'tete', 'mach', 'bras', 'main', 'bras2', 'arme', 'oreille']) r[k] = p[k] ?? 0;
  return Object.fromEntries(Object.entries(B.os).map(([k, o]) => [k, { p: o.p, c: o.c, r: [r[k] ?? 0], d: [k === 'racine' ? [dx, dy] : [0, 0]] }]));
}
// course : une jambe, huit temps [cuisse, tibia, pied]
const PAS = [[38, -8, 12], [22, -20, 0], [0, -14, 0], [-26, -10, -22], [-38, -30, -58], [-14, -78, -66], [30, -82, -28], [48, -36, 6]];
export function film(B) {
  const P = (p) => pose(B, p), tous = (n, f) => Array.from({ length: n }, (_, i) => P(f(i / n, i)));
  return {
    repos: tous(10, (f) => { const s = Math.sin(f * Math.PI * 2), c = Math.cos(f * Math.PI * 2); return { dy: 2.5 + 2.5 * s, corps: 1.6 * s, tete: -2 * c, mach: 3 + 4 * s, bras: 3 + 4 * c, main: 5 * s, bras2: 4 * c, arme: 6 * s, oreille: 6 * c }; }),
    course: tous(8, (f, i) => { const s = Math.sin(f * Math.PI * 4 + .6), c = Math.cos(f * Math.PI * 2); return { j2: PAS[i], j1: PAS[(i + 4) % 8], corps: -13 + 2 * s, tete: 9 - 2 * s, mach: -6 + 4 * s, bras: -8 - 40 * c, main: 14 - 10 * c, bras2: 8 + 6 * s, arme: -12 + 9 * s, oreille: -10 + 12 * s, leve: [2, 0, 0, 3, 9, 0, 0, 3][i] * .7 + (i % 4 === 0 ? 4 : 0) }; }),
    // lève la massue derrière la tête, bondit, l'écrase devant lui, recule, retombe
    attaque: [
      { dy: 8, corps: 6, tete: -4, bras: -16, bras2: 52, arme: -22, oreille: -6 },
      { dy: 24, dx: 4, corps: 11, tete: -6, mach: -14, bras: -38, bras2: 88, arme: -46, oreille: -16 },
      { leve: 0, j2: [-30, -14, -52], j1: [-8, -40, -40], corps: -5, tete: 4, mach: -20, bras: -30, bras2: 96, arme: -50, oreille: 16 },
      { leve: 4, j2: [46, -74, -18], j1: [66, -86, -10], corps: 2, tete: 0, mach: -26, bras: 34, bras2: 92, arme: -66, oreille: 10 },
      { leve: 0, j2: [40, -30, 4], j1: [-14, -30, -34], corps: -24, tete: 12, mach: -22, bras: -34, main: -10, bras2: 0, arme: -76, oreille: 22 },
      { leve: 6, j2: [14, -34, -14], j1: [36, -52, -10], corps: 3, tete: -4, mach: -8, bras: 24, bras2: 18, arme: -48, oreille: -18 },
      { dy: 18, corps: -6, tete: 4, bras: 8, bras2: 14, arme: -14, oreille: 12 },
    ].map(P),
  };
}
