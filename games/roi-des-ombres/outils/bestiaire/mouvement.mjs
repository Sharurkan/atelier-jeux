// Outils communs aux poses des monstres sculptés (poses.mjs de chaque dossier). Regard vers -x, y vers le bas, angles en radians, positif = vers l'avant (0 = vers le sol).
export const tourne = ([x, y], [a, b], t) => { const c = Math.cos(t), s = Math.sin(t), u = x - a, v = y - b; return [a + c * u - s * v, b + s * u + c * v]; };
export const vers = ([x, y], t, l) => [x - Math.sin(t) * l, y + Math.cos(t) * l];
/** Genou d'une jambe dont on connaît la hanche et la cheville ; il plie vers l'avant. */
export function genou(h, c, l1, l2) {
  const dx = c[0] - h[0], dy = c[1] - h[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - .1);
  return vers(h, Math.atan2(-dx, dy) + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), l1);
}
/** Lit un cycle de n temps (listes de nombres) à la fraction f, en courbe douce. */
export const cycle = (T, f) => { const n = T.length, u = ((f % 1) + 1) % 1 * n, i = Math.floor(u), k = u - i, p = [T[(i + n - 1) % n], T[i], T[(i + 1) % n], T[(i + 2) % n]]; return T[0].map((_, j) => { const [a, b, c, d] = p.map((q) => q[j]); return b + k * .5 * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); }); };
export const boucle = (n, f) => Array.from({ length: n }, (_, i) => f(i / n, i));
const unite = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
/** Bras : départ, deux directions, deux longueurs → coude et main. */
export const bras = (e, d1, d2, l1, l2) => { const a = unite(d1), b = unite(d2), c = e.map((x, i) => x + a[i] * l1); return [c, c.map((x, i) => x + b[i] * l2)]; };
