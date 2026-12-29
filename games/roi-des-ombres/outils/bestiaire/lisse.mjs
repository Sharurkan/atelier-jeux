// contour : [x, y] arrondi, [x, y, 1] coin net
export function lisse(P, ferme = true) {
  const n = P.length, O = [], at = (i) => ferme ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (ferme ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2); O.push([b[0], b[1]]);
    const cb = b.length > 2, cd = d.length > 2; if (cb && cd) continue;
    let t1 = cb ? [0, 0] : [(d[0] - a[0]) / 2, (d[1] - a[1]) / 2], t2 = cd ? [0, 0] : [(e[0] - b[0]) / 2, (e[1] - b[1]) / 2];
    if (cb) t1 = [0, 1].map((k) => (d[k] - b[k]) * 1.5 - t2[k] * .5); if (cd) t2 = [0, 1].map((k) => (d[k] - b[k]) * 1.5 - t1[k] * .5);
    for (const s of [.25, .5, .75]) { const h = [2 * s ** 3 - 3 * s * s + 1, s ** 3 - 2 * s * s + s, -2 * s ** 3 + 3 * s * s, s ** 3 - s * s]; O.push([0, 1].map((k) => h[0] * b[k] + h[1] * t1[k] + h[2] * d[k] + h[3] * t2[k])); }
  }
  if (!ferme) O.push([P[n - 1][0], P[n - 1][1]]); return O;
}
