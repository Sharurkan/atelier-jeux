// Géométrie des emprises, partagée par emprises.mjs et verifier-ligne.mjs. Rectangle : { x, z, w, d, ang }
export const coins = (b) => { const c = Math.cos(b.ang), s = Math.sin(b.ang); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, q]) => [b.x + (c * a * b.w - s * q * b.d) / 2, b.z + (s * a * b.w + c * q * b.d) / 2]); };
export const aire = (P) => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return s / 2; };
// partie de P à l'intérieur du polygone convexe Q (même sens de rotation que coins())
export function coupe(P, Q) {
  let o = P;
  for (let i = 0; i < Q.length && o.length; i++) {
    const a = Q[i], b = Q[(i + 1) % Q.length], f = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), n = [];
    for (let j = 0; j < o.length; j++) { const p = o[j], q = o[(j + 1) % o.length], u = f(p), v = f(q); if (u >= 0) n.push(p); if (u >= 0 !== v >= 0) { const t = u / (u - v); n.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    o = n;
  }
  return o;
}
// profondeur du croisement de deux rectangles : le plus petit recul qui les sépare (0 s'ils ne se touchent pas)
export function croisement(a, b) {
  const R = (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2;
  if (Math.abs(a.x - b.x) > R || Math.abs(a.z - b.z) > R) return 0;
  let m = 1e9;
  for (const p of [a, b]) for (const [x, z, r] of [[Math.cos(p.ang), Math.sin(p.ang), p.w / 2], [-Math.sin(p.ang), Math.cos(p.ang), p.d / 2]]) {
    const o = p === a ? b : a, c = Math.cos(o.ang), s = Math.sin(o.ang), e = (Math.abs(x * c + z * s) * o.w + Math.abs(-x * s + z * c) * o.d) / 2, v = r + e - Math.abs((o.x - p.x) * x + (o.z - p.z) * z);
    if (v <= 0) return 0;
    m = Math.min(m, v);
  }
  return m;
}
export class Cases {
  constructor(c = 30) { this.c = c; this.m = new Map(); }
  mettre(b, v) { const R = Math.hypot(b.w, b.d) / 2, c = this.c; for (let i = Math.floor((b.x - R) / c); i <= Math.floor((b.x + R) / c); i++) for (let j = Math.floor((b.z - R) / c); j <= Math.floor((b.z + R) / c); j++) { const k = i * 100003 + j; let l = this.m.get(k); if (!l) this.m.set(k, (l = [])); l.push(v); } }
  voisins(b, m = 0) { const R = Math.hypot(b.w, b.d) / 2 + m, c = this.c, S = new Set(); for (let i = Math.floor((b.x - R) / c); i <= Math.floor((b.x + R) / c); i++) for (let j = Math.floor((b.z - R) / c); j <= Math.floor((b.z + R) / c); j++) for (const v of this.m.get(i * 100003 + j) || []) S.add(v); return S; }
}
// chaussées d'abords.json dans le repère d'une ligne : un rectangle par tronçon droit (sans les ponts)
export function chaussees(A, L) {
  const O = L.origin, { fe, fn } = L.rot, KX = Math.cos((O.lat * Math.PI) / 180) * 111320, R = [];
  const W = (lat, lon) => { const E = (lon - O.lon) * KX - (O.e || 0), n = (lat - O.lat) * 110540 - (O.n || 0); return [E * fn - n * fe, -(E * fe + n * fn)]; };
  for (const g of Object.values(A)) for (const [, w, f, , , p] of g.rues || []) {
    if (f & 1) continue;
    const [la, lo] = g.o, kx = Math.cos((la * Math.PI) / 180) * 111320, P = [];
    for (let i = 0; i < p.length; i += 2) P.push(W(la + p[i + 1] / 10 / 110540, lo + p[i] / 10 / kx));
    for (let i = 1; i < P.length; i++) { const [a, c] = [P[i - 1], P[i]], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > 0.3) R.push({ x: (a[0] + c[0]) / 2, z: (a[1] + c[1]) / 2, w: l, d: w / 10, ang: Math.atan2(c[1] - a[1], c[0] - a[0]) }); }
  }
  return R;
}
// rectangle du jardin derrière la maison i (B : bâtiments, out : batiments.bin) ; w = largeur, d = profondeur, n = direction
export function jardin(B, out, i) {
  const p = out[i * 8 + 4] / 5, o = i * 8, b = { x: B[o + 1], z: B[o + 2], w: B[o + 3], d: B[o + 4], ang: B[o + 5] }, a = (out[i * 8 + 2] / 256) * 6.28319, c = Math.cos(b.ang), s = Math.sin(b.ang), u = -(Math.sin(a) * c + Math.cos(a) * s), v = -(-Math.sin(a) * s + Math.cos(a) * c), enW = Math.abs(u) > Math.abs(v), k = Math.sign(enW ? u : v);
  const n = enW ? [c * k, s * k] : [-s * k, c * k], D = enW ? b.w : b.d, m = (D + p) / 2;
  return { i, p, n, x: b.x + n[0] * m, z: b.z + n[1] * m, w: enW ? b.d : b.w, d: p, ang: Math.atan2(n[1], n[0]) - Math.PI / 2, bout: b.x * n[0] + b.z * n[1] + D / 2 };
}
