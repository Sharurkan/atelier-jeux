// Trouve le bâton rose dans une image de la vidéo : la main (x, y) et l'angle vers la pointe. Coordonnées de l'image de 640.
/** d : points RVB, W : côté. avant : { x, y, a } de l'image d'avant. Renvoie { x, y, a, n, l } ou null si le bâton est caché. */
export const rose = (r, g, b) => Math.min(r, b) - g; // plus de 60 : le bâton
export function baton(d, W, avant) {
  const P = [];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3, q = rose(d[i], d[i + 1], d[i + 2]); if (q > 55 && d[i] > 140) P.push([x, y, q]); }
  if (P.length < 40) return null;
  // La droite qui passe par le plus de points roses : les copies floues à côté ne comptent pas.
  let mieux = null, h = 1; const hasard = (n) => { h = (h * 16807) % 2147483647; return h % n; };
  for (let k = 0; k < 500; k++) {
    const p = P[hasard(P.length)], q = P[hasard(P.length)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 25) continue;
    const ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l; let s = 0;
    for (const m of P) if (Math.abs((m[0] - p[0]) * uy - (m[1] - p[1]) * ux) < 4) s += m[2];
    if (!mieux || s > mieux.s) mieux = { s, p, ux, uy };
  }
  if (!mieux) return null;
  const L = P.filter((m) => Math.abs((m[0] - mieux.p[0]) * mieux.uy - (m[1] - mieux.p[1]) * mieux.ux) < 4.5);
  let w = 0, mx = 0, my = 0; for (const [x, y, q] of L) { w += q; mx += x * q; my += y * q; } mx /= w; my /= w;
  let xx = 0, xy = 0, yy = 0; for (const [x, y, q] of L) { xx += q * (x - mx) ** 2; xy += q * (x - mx) * (y - my); yy += q * (y - my) ** 2; }
  const a0 = Math.atan2(2 * xy, xx - yy) / 2, ux = Math.cos(a0), uy = Math.sin(a0), T = L.map(([x, y]) => (x - mx) * ux + (y - my) * uy).sort((a, b) => a - b);
  const t0 = T[Math.floor(T.length * 0.005)], t1 = T[Math.floor(T.length * 0.995)], bouts = [[mx + ux * t0, my + uy * t0, a0], [mx + ux * t1, my + uy * t1, a0 + Math.PI]];
  // La main est au bout entouré de noir ; l'autre bout est dans le vide.
  const noir = ([x, y]) => { let s = 0; for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const X = Math.round(x + i), Y = Math.round(y + j); if (X < 0 || Y < 0 || X >= W || Y >= W) continue; const k = (Y * W + X) * 3; if (d[k] + d[k + 1] + d[k + 2] < 200) s++; } return s; };
  const note = (b) => noir(b) - (avant ? Math.hypot(b[0] - avant.x, b[1] - avant.y) * 5 : 0);
  const [x, y, a] = note(bouts[0]) >= note(bouts[1]) ? bouts[0] : bouts[1];
  return { x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, a: Math.atan2(Math.sin(a), Math.cos(a)), n: L.length, l: t1 - t0 };
}
