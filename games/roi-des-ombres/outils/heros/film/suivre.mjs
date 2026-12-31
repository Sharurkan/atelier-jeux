// Suit le bâton rose dans une vidéo : la main (x, y) et l'angle vers la pointe, image par image. Coordonnées de l'image de 640.
export const rose = (r, g, b) => (r > b * 0.98 ? Math.min(r, b) - g : 0); // plus de 55 : le bâton. Le violet des tenues a plus de bleu que de rouge.
export const cyan = (r, g, b) => (b > g * 0.85 ? Math.min(g, b) - r : 0); // le second bâton, dans la main gauche
export const bleu = (r, g, b) => (g >= r - 4 && b > g ? b - r - 8 : 0); // le même en pleine course : la vidéo l'assombrit
const ecartA = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** Les places possibles de la main : les droites les plus roses, par les deux bouts. L : longueur du bâton, de la main à la pointe. */
function places(d, W, L, teinte, talon) {
  const clair = teinte === rose ? 0 : 2, clarte = teinte === bleu ? 95 : 140;
  let P = [];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3, q = teinte(d[i], d[i + 1], d[i + 2]); if (q > 55 && d[i + clair] > clarte) P.push([x, y, q]); }
  const R = []; let h = 1; const hasard = (n) => { h = (h * 16807) % 2147483647; return h % n; };
  for (let tour = 0; tour < 3 && P.length > 60; tour++) {
    let m = null;
    for (let k = 0; k < 400; k++) {
      const p = P[hasard(P.length)], q = P[hasard(P.length)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 25) continue;
      const ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l; let n = 0; for (const c of P) if (Math.abs((c[0] - p[0]) * uy - (c[1] - p[1]) * ux) < 4) n += c[2];
      if (!m || n > m.n) m = { n, p, ux, uy };
    }
    if (!m) break;
    const V = P.filter((c) => Math.abs((c[0] - m.p[0]) * m.uy - (c[1] - m.p[1]) * m.ux) < 4.5); let w = 0, mx = 0, my = 0, xx = 0, xy = 0, yy = 0;
    for (const [x, y, q] of V) { w += q; mx += x * q; my += y * q; } mx /= w; my /= w; for (const [x, y, q] of V) { xx += q * (x - mx) ** 2; xy += q * (x - mx) * (y - my); yy += q * (y - my) ** 2; }
    const a0 = Math.atan2(2 * xy, xx - yy) / 2, T = V.map(([x, y]) => (x - mx) * Math.cos(a0) + (y - my) * Math.sin(a0)).sort((a, b) => a - b), t0 = T[Math.floor(T.length * 0.005)], t1 = T[Math.floor(T.length * 0.995)], l = t1 - t0;
    for (const [t, tip, a] of [[t0, t1, a0], [t1, t0, a0 + Math.PI]]) { // la main est à 20 points du talon, ou à L de la pointe quand le talon est caché
      const X = Math.cos(a), Y = Math.sin(a), bx = mx + Math.cos(a0) * t, by = my + Math.sin(a0) * t, px = mx + Math.cos(a0) * tip, py = my + Math.sin(a0) * tip, prix = tour * 25 + Math.max(0, 60 - l) * 0.5;
      R.push({ x: bx + X * talon, y: by + Y * talon, a, vu: Math.min(1, Math.max(0.35, (l - 20) / L)), prix, l }); if (l < L + 8 && px > 6 && py > 6 && px < W - 6 && py < W - 6) R.push({ x: px - X * L, y: py - Y * L, a, vu: 1, prix: prix + 8, l });
    }
    P = P.filter((c) => Math.abs((c[0] - m.p[0]) * m.uy - (c[1] - m.p[1]) * m.ux) >= 7);
  }
  return R;
}
/** images : points RVB. debut et fin (ou null) : [x, y, angle] connus par les poses. Le chemin le plus doux entre les deux ; une image sans bâton prend le milieu de ses voisines. */
export function suivre(images, W, L, debut, fin, teinte = rose, talon = 20) {
  const G = images.map((d) => places(d, W, L, teinte, talon)), pas = (a, b) => Math.min(260, Math.hypot(a.x - b.x, a.y - b.y) + ecartA(a.a, b.a) * 45);
  if (debut) G[0] = [{ x: debut[0], y: debut[1], a: debut[2], vu: 1, prix: 0 }]; if (fin) G[G.length - 1] = [{ x: fin[0], y: fin[1], a: fin[2], vu: 1, prix: 0 }];
  let avant = null; const bons = G.map((g, i) => i).filter((i) => G[i].length);
  for (const i of bons) { for (const c of G[i]) { c.cout = c.prix; c.de = null; if (avant) { let m = Infinity; for (const p of avant) { const v = p.cout + pas(p, c); if (v < m) { m = v; c.de = p; } } c.cout += m; } } avant = G[i]; }
  const Q = new Array(images.length).fill(null); let c = avant.reduce((a, b) => (b.cout < a.cout ? b : a)); for (const i of [...bons].reverse()) { Q[i] = c; c = c.de ?? c; }
  // Un saut isolé est une erreur de lecture : le milieu des voisines
  const R = Q.map((q, i) => { let a = i - 1, b = i + 1; while (a >= 0 && !Q[a]) a--; while (b < Q.length && !Q[b]) b++; const A = Q[a], B = Q[b]; if (!A || !B) return q ?? A ?? B; const u = (i - a) / (b - a), m = { x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u, a: A.a + Math.atan2(Math.sin(B.a - A.a), Math.cos(B.a - A.a)) * u, vu: 1, devine: true }; return !q || (pas(q, A) > 90 && pas(q, B) > 90 && pas(A, B) < 90) ? m : q; });
  return R.map((q) => ({ ...q, a: Math.atan2(Math.sin(q.a), Math.cos(q.a)) }));
}
