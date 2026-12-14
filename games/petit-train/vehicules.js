// Voitures, fourgons, camions, bus et vélos génériques (aucune marque, aucun logo), longs selon x, roues au sol.
// Carrosseries tendues sur des sections : flancs galbés, capot et pavillon arrondis. Couleurs de sommets ; l'attribut
// « fini » dit si la peinture de l'instance s'applique et si la matière brille ; « roue » fait tourner les roues.
import { THREE } from '@kit/three.js';

// Assemble des facettes colorées (triangles séparés), lissées ou non selon le groupe
function atelier() {
  const P = [], N = [], C = [], F = [], R = [];
  const col = new THREE.Color();
  let fini = [1, 0.28], roue = [0, 0, 0];
  const peint = (p, brille) => { fini = [p, brille]; };
  const tri = (a, b, c, h, n = null) => {
    col.set(h);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...m); if (l < 1e-9) return; m = m.map((q) => q / l);
    [a, b, c].forEach((p, i) => { P.push(p[0], p[1], p[2]); N.push(...(n ? n[i] : m)); C.push(col.r, col.g, col.b); F.push(...fini); R.push(...roue); });
  };
  const quad = (a, b, c, d, h) => { tri(a, b, c, h); tri(a, c, d, h); };
  // grille de points [i][j] à normales lissées ; ext : point intérieur pour orienter les faces
  const grille = (G, h, dedans) => {
    const ni = G.length, nj = G[0].length;
    const nor = G.map((r, i) => r.map((p, j) => {
      const a = G[Math.max(0, i - 1)][j], b = G[Math.min(ni - 1, i + 1)][j], c = G[i][Math.max(0, j - 1)], d = G[i][Math.min(nj - 1, j + 1)];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...m) || 1; m = m.map((q) => q / l);
      const o = [p[0] - dedans[0], p[1] - dedans[1], p[2] - dedans[2]];
      return m[0] * o[0] + m[1] * o[1] + m[2] * o[2] < 0 ? m.map((q) => -q) : m;
    }));
    const face = (a, b, c, na, nb, nc, k) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const s = (u[1] * v[2] - u[2] * v[1]) * na[0] + (u[2] * v[0] - u[0] * v[2]) * na[1] + (u[0] * v[1] - u[1] * v[0]) * na[2];
      if (s >= 0) tri(a, b, c, k, [na, nb, nc]); else tri(a, c, b, k, [na, nc, nb]);
    };
    for (let i = 1; i < ni; i++) for (let j = 1; j < nj; j++) {
      const k = typeof h === 'function' ? h(i, j) : h;
      if (!k) continue;
      face(G[i - 1][j - 1], G[i][j - 1], G[i][j], nor[i - 1][j - 1], nor[i][j - 1], nor[i][j], k);
      face(G[i - 1][j - 1], G[i][j], G[i - 1][j], nor[i - 1][j - 1], nor[i][j], nor[i - 1][j], k);
    }
  };
  const boite = (w, h, d, x, y, z, c) => {
    const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2]; const p = (i, j, k) => [X[i], Y[j], Z[k]];
    quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), c); quad(p(1, 0, 0), p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), c);
    quad(p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), c); quad(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0), c); quad(p(0, 1, 1), p(1, 1, 1), p(1, 1, 0), p(0, 1, 0), c);
  };
  // pneu, flanc et jante à branches ; tourne autour de (x, r)
  const pneu = (x, z, r, e, branches = 5, leger = false) => {
    const s = Math.sign(z), seg = leger ? 9 : branches * 3, q = (a, k, w) => [x + Math.cos(a) * r * k, r + Math.sin(a) * r * k, z + s * w];
    const f = (a, b, c, h) => (s > 0 ? tri(a, b, c, h) : tri(a, c, b, h));
    roue = [x, r, 1];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * 6.28319, b = ((i + 1) / seg) * 6.28319;
      peint(0, 0.92);
      if (leger) { f(q(a, 1, -e), q(b, 1, 0), q(a, 1, 0), '#1a1b1c'); f(q(a, 1, -e), q(b, 1, -e), q(b, 1, 0), '#1a1b1c'); f(q(a, 1, 0), q(b, 1, 0), q(0, 0, 0.002), '#202123'); peint(0, 0.35); f(q(a, 0.66, 0.004), q(b, 0.66, 0.004), q(0, 0, 0.006), i % 2 ? '#a9adb1' : '#6c7074'); continue; }
      f(q(a, 1, -e), q(b, 1, -0.03), q(a, 1, -0.03), '#1a1b1c'); f(q(a, 1, -e), q(b, 1, -e), q(b, 1, -0.03), '#1a1b1c');
      f(q(a, 1, -0.03), q(b, 1, -0.03), q(b, 0.7, 0), '#202123'); f(q(a, 1, -0.03), q(b, 0.7, 0), q(a, 0.7, 0), '#202123');
      f(q(a, 0.7, -0.06), q(b, 0.7, -0.06), q(0, 0, -0.06), '#0d0e0f');
      peint(0, 0.35);
      if (i % 3) f(q(a, 0.68, -0.005), q(b, 0.68, -0.005), q((Math.floor(i / 3) * 3 + 1.5) / seg * 6.28319, 0.1, 0.005), '#a9adb1');
      f(q(a, 0.7, -0.002), q(b, 0.7, -0.002), q(b, 0.62, -0.002), '#8f9498'); f(q(a, 0.7, -0.002), q(b, 0.62, -0.002), q(a, 0.62, -0.002), '#8f9498');
      f(q(a, 0.16, 0.006), q(b, 0.16, 0.006), q(0, 0, 0.006), '#6c7074');
    }
    roue = [0, 0, 0];
  };
  const fin = () => { const g = new THREE.BufferGeometry(); for (const [n, l, t] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['fini', F, 2], ['roue', R, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, t)); return g; };
  return { tri, quad, grille, boite, pneu, peint, fin };
}
const BLANC = '#ffffff', VITRE = '#10161b', NOIR = '#1b1c1e', JOINT = '#25272a';
const interp = (T, x) => { let i = 1; while (i < T.length - 1 && T[i][0] < x) i++; const [a, ya] = T[i - 1], [b, yb] = T[i]; const t = Math.max(0, Math.min(1, (x - a) / (b - a || 1))); return ya + (yb - ya) * t * (b - a > 0.5 ? 1 : 1); };

// l : longueur, w : demi-largeur, dessus : profil (x, hauteur) de la caisse, v : vitrage [bas arrière, haut arrière, haut avant, bas avant]
// e : essieux, r : rayon des roues ; plein : caisse haute (fourgon, bus), vitres rapportées
const TYPES = {
  citadine: { l: 3.75, w: 0.83, dessus: [[-1.87, 0.84], [-1.7, 0.95], [0.8, 0.93], [1.35, 0.86], [1.7, 0.74], [1.87, 0.6]], v: [[-1.8, 0.95], [-1.42, 1.46], [0.22, 1.5], [1.05, 0.93]], e: [-1.2, 1.22], r: 0.3, b: -0.42 },
  compacte: { l: 4.3, w: 0.9, dessus: [[-2.15, 0.82], [-2.0, 0.97], [0.9, 0.94], [1.6, 0.86], [1.98, 0.74], [2.15, 0.6]], v: [[-2.06, 0.97], [-1.5, 1.42], [0.2, 1.47], [1.2, 0.94]], e: [-1.3, 1.36], r: 0.33, b: -0.5 },
  berline: { l: 4.75, w: 0.91, dessus: [[-2.37, 0.8], [-2.25, 0.95], [-1.5, 0.98], [0.95, 0.94], [1.75, 0.85], [2.18, 0.73], [2.37, 0.58]], v: [[-1.86, 0.97], [-0.95, 1.4], [0.2, 1.44], [1.25, 0.94]], e: [-1.4, 1.46], r: 0.34, b: -0.36 },
  break: { l: 4.7, w: 0.91, dessus: [[-2.35, 0.82], [-2.25, 1.0], [0.95, 0.95], [1.75, 0.86], [2.16, 0.74], [2.35, 0.58]], v: [[-2.3, 1.0], [-1.95, 1.45], [0.2, 1.48], [1.25, 0.95]], e: [-1.38, 1.45], r: 0.34, b: -0.4 },
  suv: { l: 4.45, w: 0.93, dessus: [[-2.22, 0.95], [-2.12, 1.12], [0.95, 1.08], [1.6, 1.02], [2.05, 0.9], [2.22, 0.7]], v: [[-2.14, 1.12], [-1.75, 1.6], [0.2, 1.66], [1.15, 1.08]], e: [-1.32, 1.36], r: 0.37, b: -0.42, rail: 1, bas: 0.32 },
  fourgon: { l: 5.4, w: 0.99, plein: 1, dessus: [[-2.7, 2.2], [-2.6, 2.3], [0.9, 2.3], [1.25, 2.12], [1.95, 1.28], [2.5, 1.06], [2.7, 0.75]], e: [-1.7, 1.75], r: 0.35, bas: 0.3 },
  camion: { l: 7.6, w: 1.14, plein: 1, dessus: [[1.75, 2.5], [1.95, 2.72], [3.3, 2.72], [3.55, 2.5], [3.8, 1.5], [3.8, 0.9]], e: [-2.1, 2.6], r: 0.46, bas: 0.5, x0: 1.75 },
  bus: { l: 12, w: 1.27, plein: 1, dessus: [[-6, 2.9], [-5.85, 3.02], [5.6, 3.02], [5.9, 2.85], [6, 2.4], [6, 1.1]], e: [-2.9, 3.1], r: 0.48, bas: 0.3 },
};
export const MODELES = Object.keys(TYPES);
export const LONG = MODELES.map((m) => TYPES[m].l); // longueur de chaque modèle

// leger : moins de facettes (tablette)
export function voiture(nom, leger = false) {
  const T = TYPES[nom], A = atelier(), { l, w } = T, bas = T.bas || 0.24, x0 = T.x0 ?? -l / 2, x1 = l / 2;
  // --- caisse : sections le long de x
  const X = [...new Set([0, 0.05, 0.16, 0.4, ...T.dessus.map((p) => p[0] - x0), x1 - x0 - 0.4, x1 - x0 - 0.16, x1 - x0 - 0.05, x1 - x0].map((v) => +Math.max(0, Math.min(x1 - x0, v)).toFixed(3)))].sort((a, b) => a - b).map((v) => v + x0);
  if (leger) for (let i = X.length - 2; i > 0; i--) if (X[i] - X[i - 1] < 0.12) X.splice(i, 1);
  for (let i = X.length - 1; i > 0; i--) if (X[i] - X[i - 1] > (leger ? 2.5 : 1.1)) X.splice(i, 0, (X[i] + X[i - 1]) / 2);
  const plan = (x) => { const d = Math.min(x1 - x, (x - x0) * (T.plein ? 3 : 1.3)), k = T.plein ? 0.07 : 0.15; return w * (1 - k * Math.max(0, 1 - d / 0.45) ** 2); }; // coins arrondis en plan
  const sec = (x) => {
    const z = plan(x), y = interp(T.dessus, x), c = T.plein ? 0.14 : 0.07, m = T.plein && y > 1.8 ? 0.06 : 0.02;
    return [[bas, z * 0.94], [bas + 0.14, z * 0.995], [bas + (y - bas) * 0.5, z], [y - c, z - m], [y - c * 0.28, z - m - c * 0.5], [y, z - m - c * 1.4], [y + 0.02, z * 0.45], [y + 0.025, 0]].filter((_, i) => !leger || (i !== 1 && i !== 4 && i !== 6)).map(([h, q]) => [x, h, q]);
  };
  const S = X.map(sec), dedans = [(x0 + x1) / 2, 0.6, 0];
  A.peint(1, 0.26);
  for (const s of [1, -1]) A.grille(S.map((r) => r.map((p) => [p[0], p[1], p[2] * s])), BLANC, dedans);
  for (const [r, d] of [[S[0], -1], [S[S.length - 1], 1]]) { // faces avant et arrière, légèrement bombées
    const G = r.map((p) => [1, 0.5, 0, -0.5, -1].map((k) => [p[0] + d * 0.05 * (1 - k * k) * (p[1] < 1 ? 1 : 0.5), p[1], p[2] * k]));
    A.grille(G, BLANC, dedans);
  }
  A.peint(0, 0.9); // bas de caisse et passages de roue
  for (const s of [1, -1]) {
    A.quad(...[[x0 + 0.1, bas - 0.02, s * w * 0.9], [x1 - 0.1, bas - 0.02, s * w * 0.9], [x1 - 0.1, bas + 0.12, s * (w + 0.006)], [x0 + 0.1, bas + 0.12, s * (w + 0.006)]][s > 0 ? 'slice' : 'reverse'](), NOIR);
    for (const x of T.e) for (let i = 0; i < 9; i++) {
      const R = T.r + 0.075, p = (k) => { const a = (k / 9) * Math.PI; return [x + Math.cos(a) * R, T.r + Math.sin(a) * R, s * (w + 0.008)]; };
      const a = p(i), b = p(i + 1), o = [x, bas, s * (w + 0.008)];
      if (s > 0) A.tri(o, a, b, '#0b0c0d'); else A.tri(o, b, a, '#0b0c0d');
    }
  }
  for (const x of T.e) for (const s of [1, -1]) A.pneu(x, s * (w + 0.016), T.r, nom === 'bus' || nom === 'camion' ? 0.3 : 0.21, nom === 'bus' || nom === 'camion' ? 8 : 5, leger);
  const flanc = (a, b, y, h, s, c, e = 0.01) => A.quad(...(s > 0 ? [[a, y, w + e], [b, y, w + e], [b, y + h, w + e], [a, y + h, w + e]] : [[b, y, -w - e], [a, y, -w - e], [a, y + h, -w - e], [b, y + h, -w - e]]), c);

  if (T.v) { // --- habitacle : vitres, montants, pavillon
    const [Ba, Ha, Hb, Bb] = T.v, zb = w - 0.075, zh = w - 0.235, bombe = 0.1;
    const cote = (t, h, s, o = 0) => { const a = Ba[0] + (Bb[0] - Ba[0]) * t, b = Ha[0] + (Hb[0] - Ha[0]) * t, ya = Ba[1] + (Bb[1] - Ba[1]) * t, yb = Ha[1] + (Hb[1] - Ha[1]) * t; return [a + (b - a) * h, ya + (yb - ya) * h, s * (zb + (zh - zb) * h + o + Math.sin(h * 3.14) * 0.018)]; };
    const D = [Bb[0] - 1, 1, 0], bt = (T.b - Ba[0]) / (Bb[0] - Ba[0]);
    for (const s of [1, -1]) {
      A.peint(0, 0.06);
      A.grille([0, 0.25, 0.5, 0.75, 1].map((t) => [0, 0.5, 1].map((h) => cote(t, h, s))), VITRE, D);
      A.peint(1, 0.26);
      for (const [a, b] of [[-0.005, T.l < 4 || nom === 'berline' ? 0.06 : 0.045], [0.955, 1.005]]) A.grille([a, b].map((t) => [0, 0.5, 1].map((h) => cote(t, h, s, 0.006))), BLANC, D);
      A.peint(0, 0.5);
      for (const [a, b] of [[bt - 0.02, bt + 0.015], [bt * 0.42, bt * 0.42 + 0.018]]) A.grille([a, b].map((t) => [0, 0.5, 1].map((h) => cote(t, h, s, 0.005))), NOIR, D);
      A.peint(0, 0.7); // joints de portes, poignées, rétroviseur
      for (const x of [T.b, T.b + 1.02, Math.max(T.e[0] + T.r + 0.12, T.b - 0.82)]) flanc(x, x + 0.014, bas + 0.16, Ba[1] - bas - 0.26, s, JOINT, 0.004);
      for (const x of [T.b + 0.1, T.b - 0.66]) flanc(x, x + 0.17, Ba[1] - 0.17, 0.035, s, '#6f7479', 0.02);
      A.peint(1, 0.26); A.boite(0.12, 0.13, 0.2, Bb[0] - 0.32, Bb[1] + 0.09, s * (w + 0.06), BLANC);
    }
    const bout = (B, H, d) => [0, 0.5, 1].map((h) => [-1, -0.5, 0, 0.5, 1].map((k) => [B[0] + (H[0] - B[0]) * h + d * bombe * (1 - k * k), B[1] + (H[1] - B[1]) * h + 0.01, k * (zb + (zh - zb) * h)]));
    A.peint(0, 0.06); A.grille(bout(Bb, Hb, 1), VITRE, D); A.grille(bout(Ba, Ha, -1), VITRE, D);
    A.peint(1, 0.26); // pavillon
    A.grille([-0.03, 0.08, 0.35, 0.65, 0.92, 1.03].map((t, i) => { const x = Ha[0] + (Hb[0] - Ha[0]) * t, y = Ha[1] + (Hb[1] - Ha[1]) * t + [-0.02, 0.025, 0.05, 0.05, 0.025, -0.025][i]; return [-1, -0.9, -0.5, 0, 0.5, 0.9, 1].map((k) => [x + (i === 5 || i === 4 ? 1 : i ? 0 : -1) * bombe * (1 - k * k), y - (Math.abs(k) === 1 ? 0.045 : 0) + 0.015 * (1 - k * k), k * (zh + 0.02)]); }), BLANC, D);
    if (T.rail) { A.peint(0, 0.5); for (const s of [1, -1]) A.boite(Hb[0] - Ha[0] - 0.2, 0.04, 0.04, (Ha[0] + Hb[0]) / 2, Hb[1] + 0.06, s * (zh - 0.08), '#3a3d40'); }
  } else {
    const y2 = interp(T.dessus, T.l / 2 - 1.9);
    const pare = (xb, yb, xh, yh, z) => { const G = [0, 0.5, 1].map((h) => [-1, -0.5, 0, 0.5, 1].map((k) => [xb + (xh - xb) * h + 0.02 + 0.05 * (1 - k * k), yb + (yh - yb) * h + 0.03, k * z])); A.peint(0, 0.06); A.grille(G, VITRE, [0, 1, 0]); };
    for (const s of [1, -1]) {
      A.peint(0, 0.06);
      if (nom === 'fourgon') { flanc(0.72, 1.36, 1.3, 0.62, s, VITRE, 0.006); A.tri(...(s > 0 ? [[1.36, 1.3, w + 0.006], [1.9, 1.3, w - 0.01], [1.36, 1.92, w + 0.006]] : [[1.9, 1.3, -w + 0.01], [1.36, 1.3, -w - 0.006], [1.36, 1.92, -w - 0.006]]), VITRE); }
      if (nom === 'camion') flanc(2.3, 3.3, 1.55, 0.75, s, VITRE, 0.006);
      if (nom === 'bus') { flanc(-5.6, 5.5, 1.2, 1.2, s, VITRE, 0.008); A.peint(0, 0.5); for (let x = -4.4; x < 5; x += 1.45) flanc(x, x + 0.07, 1.2, 1.2, s, NOIR, 0.012); if (s > 0) for (const x of [4.2, 0.3, -4.3]) { A.peint(0, 0.1); flanc(x, x + 1.2, 0.42, 1.95, s, '#1a2127', 0.016); A.peint(0, 0.6); flanc(x + 0.57, x + 0.63, 0.42, 1.95, s, '#b8bcbf', 0.02); } A.peint(0, 0.4); flanc(-5.9, 5.8, 2.45, 0.32, s, '#b5201c', 0.01); }
      A.peint(0, 0.7);
      if (nom === 'fourgon') { for (const x of [0.62, 1.72, -0.7]) flanc(x, x + 0.015, 0.5, x > 1 ? 0.75 : 1.5, s, JOINT, 0.004); flanc(-2.4, 0.4, 1.02, 0.05, s, JOINT, 0.006); }
      A.boite(0.1, 0.34, 0.2, nom === 'bus' ? 6.1 : nom === 'camion' ? 3.75 : 1.75, nom === 'bus' ? 2.35 : nom === 'camion' ? 2.0 : 1.42, s * (w + 0.12), NOIR);
    }
    if (nom === 'fourgon') pare(1.98, 1.26, 1.27, 2.08, w - 0.16);
    if (nom === 'camion') { pare(3.8, 1.5, 3.57, 2.42, w - 0.1); A.peint(0, 0.75); A.boite(5.35, 2.5, 2.4, -1.12, 2.2, 0, '#e6e6e1'); A.boite(5.4, 0.1, 2.44, -1.12, 0.95, 0, '#5a5f63'); A.boite(5.4, 0.3, 0.8, -1, 0.78, 0, NOIR); A.boite(0.08, 0.1, 2.2, -3.75, 0.55, 0, NOIR); }
    if (nom === 'bus') { pare(6.01, 1.15, 6.01, 2.6, w - 0.1); A.peint(0, 0.3); A.boite(0.04, 0.24, 1.7, 5.98, 2.78, 0, '#15171a'); A.boite(0.03, 0.13, 1.1, 6.005, 2.78, 0, '#ffb43a'); A.peint(0, 0.06); A.boite(0.02, 0.9, 2, -6.03, 1.9, 0, VITRE); A.peint(1, 0.4); A.boite(3, 0.2, 1.6, -2, 3.12, 0, BLANC); }
    void y2;
  }
  // --- feux, calandre, plaques
  const yf = { citadine: 0.64, compacte: 0.66, berline: 0.64, break: 0.65, suv: 0.82, fourgon: 0.88, camion: 0.85, bus: 0.8 }[nom], yr = { suv: 0.98, fourgon: 1.05, camion: 0.7, bus: 1.0 }[nom] || 0.82, za = plan(x1), zr = T.x0 ? 1.1 : plan(x0), ar = -l / 2;
  A.peint(0, 0.12);
  for (const s of [1, -1]) {
    A.boite(0.3, 0.13, 0.34, x1 - 0.12, yf, s * (za - 0.13), '#1c2126'); A.boite(0.3, 0.08, 0.22, x1 - 0.105, yf + 0.005, s * (za - 0.14), '#f7f5ea');
    A.boite(0.2, T.plein ? 0.34 : 0.15, T.plein ? 0.13 : 0.34, ar + 0.08, yr, s * (zr - (T.plein ? 0.05 : 0.14)), '#8f1414');
  }
  A.peint(0, 0.6);
  A.boite(0.06, 0.16, za * 1.15, x1 + 0.035, yf - 0.2, 0, NOIR); A.boite(0.06, 0.1, za * 1.5, x1 + 0.02, bas + 0.1, 0, NOIR); A.boite(0.08, 0.16, zr * 1.6, ar - 0.02, bas + 0.12, 0, NOIR);
  A.boite(0.03, 0.11, 0.5, x1 + 0.07, yf - 0.22, 0, '#f1f1ec'); A.boite(0.03, 0.11, 0.5, ar - 0.055, T.plein ? 0.75 : yr - 0.17, 0, '#f1f1ec');
  A.peint(0, 1); A.quad([ar + 0.1, 0.015, w], [x1 - 0.1, 0.015, w], [x1 - 0.1, 0.015, -w], [ar + 0.1, 0.015, -w], '#0c0d0e'); // ombre de contact
  return A.fin();
}

// Matière commune : peinture de l'instance là où « fini.x » vaut 1, brillance « fini.y », roues tournées de « tour » (rad)
export function matiereVehicule() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0.05, envMapIntensity: 1.15 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fini;\nattribute vec3 roue;\nattribute float tour;\nvarying float vBrille;\nvarying float vRoule;')
      .replace('#include <color_vertex>', 'vColor.rgb = color;\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb *= mix( vec3( 1.0 ), instanceColor.rgb, fini.x );\n#endif\nvBrille = fini.y;\nvRoule = tour == 0.0 ? 0.0 : 1.0;')
      .replace('#include <begin_vertex>', 'vec3 transformed = position;\nif ( roue.z > 0.5 ) { float ct = cos( tour ), st = sin( tour ); vec2 d = position.xy - roue.xy; transformed.xy = roue.xy + vec2( d.x * ct + d.y * st, - d.x * st + d.y * ct ); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBrille;\nvarying float vRoule;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif ( vRoule > 0.5 && abs( vBrille - 0.12 ) < 0.004 && max( vColor.r, vColor.g ) > 0.2 ) totalEmissiveRadiance += vColor.rgb * aFenetre.x * 2.2;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vBrille;');
  };
  return m;
}
export const COULEURS = ['#c9ccd0', '#2a2e34', '#7d1c1c', '#1f3c6e', '#e9e9e6', '#5b656f', '#8f9499', '#14161a', '#b0a58f', '#3d4c5c', '#e4e4e0', '#6b7278', '#24405a', '#f0f0ee', '#4a1f22', '#31493c'];
const UTILE = ['#eeeeea', '#e9e9e4', '#f2f2ef', '#c9ccd0', '#2c4a7a', '#8f9499'];
export const teinte = (m, k) => (MODELES[m] === 'bus' ? '#f0c419' : MODELES[m] === 'fourgon' || MODELES[m] === 'camion' ? UTILE[Math.floor(k * UTILE.length)] : COULEURS[Math.floor(k * COULEURS.length)]);

export function velo() {
  const A = atelier(); const tube = (a, b, e, c) => { A.peint(c === BLANC ? 1 : 0, 0.5); // tube plat à deux faces croisées
    const d = [b[0] - a[0], b[1] - a[1]]; const n = Math.hypot(...d); const p = [(-d[1] / n) * e, (d[0] / n) * e];
    for (const z of [e, -e]) { const q = [[a[0] + p[0], a[1] + p[1], z], [a[0] - p[0], a[1] - p[1], z], [b[0] - p[0], b[1] - p[1], z], [b[0] + p[0], b[1] + p[1], z]]; if (z > 0) A.quad(...q, c); else A.quad(q[3], q[2], q[1], q[0], c); }
  };
  for (const x of [0.52, -0.52]) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, b = ((i + 1) / 10) * Math.PI * 2; tube([x + Math.cos(a) * 0.33, 0.35 + Math.sin(a) * 0.33], [x + Math.cos(b) * 0.33, 0.35 + Math.sin(b) * 0.33], 0.022, '#1c1c1c'); }
  tube([-0.52, 0.35], [-0.05, 0.32], 0.018, BLANC); tube([-0.05, 0.32], [-0.2, 0.82], 0.02, BLANC); tube([-0.52, 0.35], [-0.17, 0.75], 0.015, BLANC); tube([-0.05, 0.32], [0.38, 0.78], 0.022, BLANC); tube([-0.18, 0.76], [0.38, 0.82], 0.02, BLANC); tube([0.52, 0.35], [0.36, 0.95], 0.02, BLANC);
  A.peint(0, 0.7); A.boite(0.26, 0.06, 0.13, -0.22, 0.87, 0, NOIR); A.boite(0.06, 0.04, 0.56, 0.33, 0.98, 0, NOIR);
  return A.fin();
}
