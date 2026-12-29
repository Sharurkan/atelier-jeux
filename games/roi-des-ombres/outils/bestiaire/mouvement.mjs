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
/** Mélange deux gestes (listes de points ou de directions). */
export const mele = (a, b, k) => a.map((v, i) => v.map((x, j) => x + (b[i][j] - x) * k));
/** Course à deux jambes : cuisse, tibia, pied (angles), un temps sur huit. */
export const FOULEE = [[.95, .25, .2], [.6, -.1, 0], [.15, -.35, 0], [-.3, -.75, -.35], [-.55, -1.15, -.95], [-.05, -1.5, -1.05], [.75, -.95, -.5], [1.1, -.2, .05]];
/** Deux jambes. p : { dx, dy, j1, j2 : [cuisse, tibia, pied] ou { au: [x, y], f } pour un pied posé, leve : hauteur au-dessus du sol }. H hanche, L longueurs, bout : pointe du pied, semelle : cheville → sol. Rend dx, dy et, par jambe, genou, cheville, pied. */
export function jambes(p, H, L, bout, semelle) {
  const { dx = 0 } = p, J = {}; let dy = p.dy ?? 0;
  for (const n of [1, 2]) { const j = p['j' + n]; if (Array.isArray(j)) { const k = vers(H, j[0], L[0]); J[n] = { k, c: vers(k, j[1], L[1]), f: j[2] }; } }
  if (p.leve !== undefined) dy = -p.leve - Math.max(...Object.values(J).map(({ c, f }) => c[1] + Math.max(semelle, tourne(bout, [0, 0], f)[1])));
  for (const n of [1, 2]) if (J[n]) { for (const q of [J[n].k, J[n].c]) { q[0] += dx; q[1] += dy; } } else { const { au, f = 0 } = p['j' + n]; J[n] = { k: genou([H[0] + dx, H[1] + dy], au, L[0], L[1]), c: au, f }; }
  return { dx, dy, J };
}
/** Patte à trois os (bouc, taureau) : hanche, pied [x, y, penchant du canon], longueurs → genou et jarret. */
export function patte(h, [x, y, m], L) { const j = [x + Math.sin(m) * L[2], y - Math.cos(m) * L[2]]; return [genou(h, j, L[0], L[1]), j]; }
