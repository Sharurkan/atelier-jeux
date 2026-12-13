// Voitures et vélos génériques (aucune marque) : silhouettes en couleurs de sommets, longues selon x, roues au sol.
import { THREE } from '@kit/three.js';

// Assemble des facettes colorées (triangles séparés)
function atelier() {
  const P = []; const C = []; const col = new THREE.Color();
  const tri = (a, b, c, h) => { col.set(h); for (const p of [a, b, c]) { P.push(p[0], p[1], p[2]); C.push(col.r, col.g, col.b); } };
  const quad = (a, b, c, d, h) => { tri(a, b, c, h); tri(a, c, d, h); };
  // volume : profil (x, y) symétrique, demi-largeur z selon le point ; couleur par arête
  const volume = (pts, coul, flanc) => {
    const n = pts.length;
    const horaire = pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * p[1], 0) < 0;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; const [p, q] = horaire ? [a, b] : [b, a]; quad([p[0], p[1], -p[2]], [p[0], p[1], p[2]], [q[0], q[1], q[2]], [q[0], q[1], -q[2]], coul); }
    const T = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []);
    for (const t of T) { let [a, b, c] = t.map((i) => pts[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b]; tri([a[0], a[1], a[2]], [b[0], b[1], b[2]], [c[0], c[1], c[2]], flanc); tri([a[0], a[1], -a[2]], [c[0], c[1], -c[2]], [b[0], b[1], -b[2]], flanc); }
  };
  const boite = (w, h, d, x, y, z, c) => {
    const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2]; const p = (i, j, k) => [X[i], Y[j], Z[k]];
    quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), c); quad(p(1, 0, 0), p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), c);
    quad(p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), c); quad(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0), c); quad(p(0, 1, 1), p(1, 1, 1), p(1, 1, 0), p(0, 1, 0), c);
  };
  const roue = (x, z, r, e, seg = 9) => { // pneu et jante, vue de l'extérieur
    const s = Math.sign(z);
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2; const A = [x + Math.cos(a) * r, r + Math.sin(a) * r], B = [x + Math.cos(b) * r, r + Math.sin(b) * r];
      const m = (p, k) => [x + (p[0] - x) * k, r + (p[1] - r) * k, z + s * 0.01];
      const o = [x, r, z + s * 0.01];
      if (s > 0) { tri([x, r, z], [...A, z], [...B, z], '#17181a'); tri(o, m(A, 0.62), m(B, 0.62), '#9a9ea2'); } else { tri([x, r, z], [...B, z], [...A, z], '#17181a'); tri(o, m(B, 0.62), m(A, 0.62), '#9a9ea2'); }
      quad([...A, z - s * e], [...B, z - s * e], [...B, z], [...A, z], '#17181a');
    }
  };
  const fin = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
  return { tri, quad, volume, boite, roue, fin };
}
const BLANC = '#ffffff'; const VITRE = '#141a20'; const NOIR = '#1b1c1e';

// [longueur, profil de caisse, profil de vitrage (bas, haut), toit]
const TYPES = {
  citadine: { l: 3.9, w: 0.86, caisse: [[-1.93, 0.35], [-1.95, 0.8], [-1.85, 0.98], [0.75, 0.97], [1.75, 0.8], [1.93, 0.62], [1.93, 0.32]], v: [[-1.8, 0.95], [-1.45, 1.45], [0.1, 1.48], [0.85, 0.94]], r: 0.31, e: 1.22 },
  berline: { l: 4.5, w: 0.9, caisse: [[-2.22, 0.35], [-2.25, 0.85], [-2.1, 0.96], [0.85, 0.94], [2.05, 0.78], [2.23, 0.6], [2.23, 0.3]], v: [[-1.75, 0.94], [-0.95, 1.4], [0.25, 1.42], [1.05, 0.92]], r: 0.33, e: 1.38 },
  break: { l: 4.6, w: 0.92, caisse: [[-2.27, 0.38], [-2.3, 0.9], [-2.22, 1.06], [0.8, 1.04], [2.1, 0.9], [2.28, 0.7], [2.28, 0.34]], v: [[-2.18, 1.03], [-1.9, 1.6], [0.15, 1.63], [0.95, 1.02]], r: 0.35, e: 1.4 },
  utilitaire: { l: 5.1, w: 0.98, caisse: [[-2.5, 0.4], [-2.52, 1.95], [-2.4, 2.05], [0.95, 2.05], [1.75, 1.25], [2.45, 1.05], [2.52, 0.4]], v: null, r: 0.34, e: 1.6 },
};
export const MODELES = Object.keys(TYPES);
export function voiture(nom) {
  const T = TYPES[nom]; const A = atelier(); const w = T.w;
  A.volume(T.caisse.map(([x, y]) => [x, y, y > 0.9 && T.v ? w - 0.05 : w]), BLANC, BLANC);
  if (T.v) {
    const V = T.v.map(([x, y], i) => [x, y, i === 1 || i === 2 ? w - 0.24 : w - 0.07]);
    A.volume(V, VITRE, VITRE);
    const [, b, c] = V; const z = b[2] + 0.03;
    A.volume([[b[0] - 0.04, b[1] - 0.02, z], [b[0] + 0.1, b[1] + 0.05, z - 0.05], [c[0] - 0.1, c[1] + 0.05, z - 0.05], [c[0] + 0.05, c[1] - 0.02, z]], BLANC, BLANC); // pavillon
    const m = (V[0][0] + V[3][0]) / 2 - 0.15; // montant central
    for (const s of [1, -1]) A.quad([m - 0.05, V[0][1], s * (w - 0.06)], [m + 0.05, V[0][1], s * (w - 0.06)], [m + 0.05, b[1], s * (w - 0.225)], [m - 0.05, b[1], s * (w - 0.225)], BLANC);
  } else for (const s of [1, -1]) { A.boite(0.85, 0.55, 0.02, 0.75, 1.6, s * (w + 0.005), VITRE); A.quad([1.0, 1.98, 0.85], [1.0, 1.98, -0.85], [1.72, 1.3, -0.85], [1.72, 1.3, 0.85], VITRE); }
  const av = T.caisse[T.caisse.length - 1][0], ar = T.caisse[0][0]; const hf = nom === 'utilitaire' ? 0.85 : 0.68;
  for (const s of [1, -1]) { A.boite(0.05, 0.13, 0.36, av + 0.01, hf, s * (w - 0.24), '#f2f0dc'); A.boite(0.05, 0.16, 0.26, ar - 0.01, hf + 0.12, s * (w - 0.18), '#a51a1a'); A.boite(0.14, 0.1, 0.16, 0.62, nom === 'utilitaire' ? 1.35 : 1.0, s * (w + 0.06), NOIR); }
  A.boite(0.04, 0.12, 0.5, av + 0.02, 0.46, 0, '#f4f4f0'); A.boite(0.04, 0.12, 0.5, ar - 0.02, 0.5, 0, '#f4f4f0'); // plaques
  A.boite(0.05, 0.16, 1.3, av + 0.005, 0.4, 0, NOIR); A.boite(T.l - 0.3, 0.12, w * 2 + 0.01, 0, 0.33, 0, NOIR);
  for (const x of [T.e, -T.e]) for (const s of [1, -1]) A.roue(x, s * (w + 0.012), T.r, 0.2);
  A.quad([-T.l / 2, 0.015, w], [T.l / 2, 0.015, w], [T.l / 2, 0.015, -w], [-T.l / 2, 0.015, -w], '#0c0d0e'); // ombre de contact
  return A.fin();
}
export const COULEURS = ['#c9ccd0', '#2a2e34', '#7d1c1c', '#1f3c6e', '#e9e9e6', '#5b656f', '#8f9499', '#14161a', '#b0a58f', '#3d4c5c', '#e4e4e0', '#6b7278'];

export function velo() {
  const A = atelier(); const tube = (a, b, e, c) => { // tube plat à deux faces croisées
    const d = [b[0] - a[0], b[1] - a[1]]; const n = Math.hypot(...d); const p = [(-d[1] / n) * e, (d[0] / n) * e];
    for (const z of [e, -e]) { const q = [[a[0] + p[0], a[1] + p[1], z], [a[0] - p[0], a[1] - p[1], z], [b[0] - p[0], b[1] - p[1], z], [b[0] + p[0], b[1] + p[1], z]]; if (z > 0) A.quad(...q, c); else A.quad(q[3], q[2], q[1], q[0], c); }
  };
  for (const x of [0.52, -0.52]) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, b = ((i + 1) / 10) * Math.PI * 2; tube([x + Math.cos(a) * 0.33, 0.35 + Math.sin(a) * 0.33], [x + Math.cos(b) * 0.33, 0.35 + Math.sin(b) * 0.33], 0.022, '#1c1c1c'); }
  tube([-0.52, 0.35], [-0.05, 0.32], 0.018, BLANC); tube([-0.05, 0.32], [-0.2, 0.82], 0.02, BLANC); tube([-0.52, 0.35], [-0.17, 0.75], 0.015, BLANC); tube([-0.05, 0.32], [0.38, 0.78], 0.022, BLANC); tube([-0.18, 0.76], [0.38, 0.82], 0.02, BLANC); tube([0.52, 0.35], [0.36, 0.95], 0.02, BLANC);
  A.boite(0.26, 0.06, 0.13, -0.22, 0.87, 0, NOIR); A.boite(0.06, 0.04, 0.56, 0.33, 0.98, 0, NOIR);
  return A.fin();
}
