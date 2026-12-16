// Creux du terrain : canaux, étangs, rues qui passent sous les rails. Le terrain (trame de 25 m) n'est pas découpé :
// le creux est dessiné AVANT lui, puis un couvercle invisible, posé exactement sur ses triangles, l'empêche de le recouvrir.
// Un seul maillage par matière pour toute la ligne, trié par abscisse : on n'en dessine que la partie visible.
import { THREE } from '@kit/three.js';
import { MAILLE } from './sol.js';
import { ORDRE } from './quais.js';

const C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const COL = { herbe: C('#5f6343'), herbe2: C('#54553a'), pierre: C('#6f6b61'), chemin: C('#8a8375'), vase: C('#3a3a2a'), beton: C('#a3a2a0'), beton2: C('#73736f'), bitume: C('#75777a'), ligne: C('#dcdad2') };

class Pieces { // triangles rangés par pièce, puis triés par abscisse
  constructor(taille) { this.t = taille; this.l = []; }
  ajoute(u, p, c) { if (p.length) this.l.push({ u, p, c }); }
  fini(couleurs) {
    this.l.sort((a, b) => a.u - b.u);
    const n = this.l.reduce((s, q) => s + q.p.length, 0);
    const pos = new Float32Array(n), col = couleurs ? new Float32Array(n) : null;
    this.u = this.l.map((q) => q.u);
    this.d = [0];
    let k = 0;
    for (const q of this.l) { pos.set(q.p, k); if (col) col.set(q.c, k); k += q.p.length; this.d.push(k / 3); }
    this.l = null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }
  plage(g, a, b) {
    const ou = (v) => { let i = 0, j = this.u.length; while (i < j) { const m = (i + j) >> 1; if (this.u[m] < v) i = m + 1; else j = m; } return i; };
    const i = this.d[ou(a)], j = this.d[ou(b)];
    g.setDrawRange(i, j - i);
    return j > i;
  }
}

// vaguelettes : normales d'un bruit qui se répète
function vagues() {
  const N = 128, h = new Float32Array(N * N), c = document.createElement('canvas');
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 26; k++) { const a = Math.floor(r() * 9) - 4, b = Math.floor(r() * 9) + 1, f = r() * 6.28, m = 1 / Math.hypot(a, b); for (let i = 0; i < N * N; i++) h[i] += m * Math.sin(((i % N) * a + Math.floor(i / N) * b) * (6.28319 / N) + f); }
  c.width = c.height = N;
  const g = c.getContext('2d'), I = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
    const l = Math.hypot(dx, dy, 2), i = (y * N + x) * 4;
    I.data[i] = 127.5 - (dx / l) * 127; I.data[i + 1] = 127.5 - (dy / l) * 127; I.data[i + 2] = (2 / l) * 127.5 + 127.5; I.data[i + 3] = 255;
  }
  g.putImageData(I, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// grain neutre (herbe, pierre, béton) multiplié par la couleur
function tachete() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  let s = 23;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#d8d8d4';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16000; i++) { const v = 130 + r() * 125 | 0; g.fillStyle = `rgba(${v},${v},${v * 0.94 | 0},${0.25 + r() * 0.4})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 5); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const aire = (P) => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += (P[j][0] + P[i][0]) * (P[j][1] - P[i][1]); return a / 2; };
const demi = (P, f) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], A = f(a), B = f(b); if (A >= 0) o.push(a); if ((A >= 0) !== (B >= 0)) { const t = A / (A - B); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };

// berge : matière « sol » des talus d'herbe (version PC) ; sans elle, couleur unie
export function createCreux({ scene, track, line, sol, data, berge = null }) {
  const { fe, fn } = line.rot;
  const monde = (e, n) => [e * fn - n * fe, -(e * fe + n * fn)];
  const L = {};
  const fond = new Pieces(), eau = new Pieces(), couv = new Pieces(), talus = new Pieces();
  // ponts de notre ligne : milieu, et s'il enjambe de l'eau
  const ponts = data.rails.filter((r) => !r[0]).map(([, a, b, c, d]) => { const [x, z] = monde((a + c) / 2, (b + d) / 2); return { x, z, eau: data.eau.some((q) => { if (!q[1]) return false; for (let i = 3; i < q.length; i += 2) if (Math.hypot(q[i] / 10 - (a + c) / 2, q[i + 1] / 10 - (b + d) / 2) < 45) return true; return false; }) }; });
  const cases = new Set(); // cases de 8 m : pas d'arbre ni de maison dans un creux
  const note = (x, z) => cases.add(`${Math.round(x / 8)},${Math.round(z / 8)}`);

  // polygone convexe posé exactement sur les triangles du terrain
  function poseSurSol(P, out) {
    const M = MAILLE;
    const x0 = Math.floor(Math.min(...P.map((p) => p[0])) / M), x1 = Math.floor(Math.max(...P.map((p) => p[0])) / M);
    for (let a = x0; a <= x1; a++) {
      const A = demi(demi(P, (p) => p[0] - a * M), (p) => (a + 1) * M - p[0]);
      if (A.length < 3) continue;
      const z0 = Math.floor(Math.min(...A.map((p) => p[1])) / M), z1 = Math.floor(Math.max(...A.map((p) => p[1])) / M);
      for (let b = z0; b <= z1; b++) {
        const B = demi(demi(A, (p) => p[1] - b * M), (p) => (b + 1) * M - p[1]);
        if (B.length < 3) continue;
        for (const s of [1, -1]) {
          const T = demi(B, (p) => s * (a + b + 1 - (p[0] + p[1]) / M));
          if (T.length < 3 || Math.abs(aire(T)) < 0.01) continue;
          const h = T.map((p) => { const fx = p[0] / M - a, fz = p[1] / M - b, hb = sol.noeud(a, b + 1), hd = sol.noeud(a + 1, b); if (s > 0) { const ha = sol.noeud(a, b); return ha + fx * (hd - ha) + fz * (hb - ha); } const hc = sol.noeud(a + 1, b + 1); return hc + (1 - fx) * (hb - hc) + (1 - fz) * (hd - hc); });
          for (let i = 2; i < T.length; i++) for (const j of [0, i - 1, i]) out.push(T[j][0], h[j] + 0.02, T[j][1]);
          note(T[0][0], T[0][1]);
        }
      }
    }
  }
  const quad = (p, c, a, b, d, e, k, k2 = k) => { for (const [v, q] of [[a, k], [b, k], [d, k2], [a, k], [d, k2], [e, k2]]) { p.push(...v); c.push(...q); } };

  // ---------- Eau ----------
  for (const [, canal, niv, ...R] of data.eau) {
    let P = [];
    for (let i = 0; i < R.length; i += 2) P.push([R[i], R[i + 1], ...monde(R[i] / 10, R[i + 1] / 10)]);
    P = P.filter((p, i) => { const q = P[(i + 1) % P.length]; return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 2; });
    if (P.length < 3) continue;
    const W = P.map((p) => [p[2], p[3]]);
    const [cx, cz] = W.reduce((s, p) => [s[0] + p[0] / W.length, s[1] + p[1] / W.length], [0, 0]);
    track.locate(cx, cz, L);
    const u = L.u;
    // niveau : altitude du plan d'eau moins celle de la voie ; 5 m au moins sous les rails près de nos ponts
    let y = niv / 10 - track.elev(u);
    const H = W.map((p) => sol.hauteur(p[0], p[1]));
    if (canal) for (const q of ponts) { const d = Math.hypot(q.x - cx, q.z - cz); if (q.eau && d < 900 && y > -6.2) y += (-6.2 - y) * (1 - Math.max(0, (d - 150) / 750)); }
    y = Math.min(y, Math.min(...H) - (canal ? 1.1 : 0.5));
    y = Math.max(y, Math.min(...H) - 9);
    const n = P.length, sens = Math.sign(aire(W)) || 1;
    const coupe = (i) => { const a = P[i], b = P[(i + 1) % n]; return (Math.abs(a[0] - b[0]) < 2 && Math.abs(a[0] / 1200 - Math.round(a[0] / 1200)) < 0.002) || (Math.abs(a[1] - b[1]) < 2 && Math.abs(a[1] / 1200 - Math.round(a[1] / 1200)) < 0.002); };
    const nor = (i) => { const a = W[i], b = W[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / d) * sens, ((b[0] - a[0]) / d) * sens]; };
    // le bon côté : on s'éloigne du polygone
    const vrai = (() => { const i = 0, m = nor(i), a = W[0], b = W[1], q = [(a[0] + b[0]) / 2 + m[0] * 0.05, (a[1] + b[1]) / 2 + m[1] * 0.05]; let k = false; for (let s = 0, j = n - 1; s < n; j = s++) if (W[s][1] > q[1] !== W[j][1] > q[1] && q[0] < ((W[j][0] - W[s][0]) * (q[1] - W[s][1])) / (W[j][1] - W[s][1]) + W[s][0]) k = !k; return k ? -1 : 1; })();
    const p = [], c = [], e = [], v = [], h = [];
    const tri = THREE.ShapeUtils.triangulateShape(W.map((q) => new THREE.Vector2(q[0], q[1])), []);
    for (const t of tri) {
      const T = t.map((i) => W[i]);
      const haut = (T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[1][1] - T[0][1]) * (T[2][0] - T[0][0]) < 0;
      for (const q of haut ? T : [T[0], T[2], T[1]]) e.push(q[0], y, q[1]);
      poseSurSol(T, v);
    }
    for (let i = 0; i < n; i++) {
      if (coupe(i)) continue;
      const j = (i + 1) % n, m = nor(i);
      const av = coupe((i + n - 1) % n) ? m : nor((i + n - 1) % n), ap = coupe(j) ? m : nor(j);
      const bout = (k, o) => { // normale adoucie au sommet, largeur de la berge selon la hauteur à remonter
        let x = m[0] + o[0], z = m[1] + o[1]; const l = Math.hypot(x, z); if (l < 0.4) { x = m[0]; z = m[1]; } else { x /= l; z /= l; }
        x *= vrai; z *= vrai;
        const a = W[k]; let w = 2;
        for (let t = 0; t < 3; t++) w = Math.min(canal ? 20 : 7, Math.max(canal ? 4.6 : 1.4, (sol.hauteur(a[0] + x * w, a[1] + z * w) - y) * (canal ? 1.9 : 1.6) + (canal ? 2.6 : 0)));
        const q = (d, h) => [a[0] + x * d, h, a[1] + z * d], t = sol.hauteur(a[0] + x * w, a[1] + z * w) + 0.03;
        return canal ? [q(0, y - 0.4), q(0.5, y + 0.55), q(0.9, y + 0.6), q(3.6, y + 0.68), q(w, t)] : [q(0, y - 0.3), q(w * 0.4, y + (t - y) * 0.3), q(w, t)];
      };
      const A = bout(i, av), B = bout(j, ap);
      const K = canal ? [COL.beton2, COL.pierre, COL.chemin, COL.herbe] : [COL.vase, COL.herbe2];
      for (let k = 1; k < A.length; k++) if (berge && k === A.length - 1) quad(h, [], A[k - 1], B[k - 1], B[k], A[k], COL.herbe); else quad(p, c, A[k - 1], B[k - 1], B[k], A[k], K[k - 1], canal || k > 1 ? K[k - 1] : COL.herbe2);
      const f = A.length - 1, Q = [W[i], W[j], [B[f][0], B[f][2]], [A[f][0], A[f][2]]];
      poseSurSol([Q[0], Q[1], Q[2]], v); poseSurSol([Q[0], Q[2], Q[3]], v);
    }
    fond.ajoute(u, p, c); eau.ajoute(u, e); couv.ajoute(u, v);
    if (h.length) talus.ajoute(u, h);
  }

  // ---------- Rue creusée : un tronçon entre deux sections [gauche, droite, hauteur] ----------
  function rue(u, A, B, murG, murD) {
    const p = [], c = [], v = [], P = (q, y) => [q[0], y, q[1]];
    quad(p, c, P(A.g, A.y), P(A.d, A.y), P(B.d, B.y), P(B.g, B.y), COL.bitume);
    for (const [k, ok] of [['g', murG], ['d', murD]]) {
      if (!ok) continue;
      const h = (S) => Math.max(S.y, sol.hauteur(...S[k])) + (sol.hauteur(...S[k]) - S.y > 0.5 ? 0.85 : 0.1);
      quad(p, c, P(A[k], A.y - 0.1), P(B[k], B.y - 0.1), P(B[k], h(B)), P(A[k], h(A)), COL.beton2, COL.beton);
    }
    poseSurSol([A.g, A.d, B.d], v); poseSurSol([A.g, B.d, B.g], v);
    fond.ajoute(u, p, c); couv.ajoute(u, v);
  }

  let G = null;
  function finir() {
    const gf = fond.fini(true), ge = eau.fini(), gc = couv.fini();
    gf.computeVertexNormals();
    { const p = gf.attributes.position, t = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { t[i * 2] = p.getX(i) / 5 + p.getY(i) / 7; t[i * 2 + 1] = p.getZ(i) / 5 + p.getY(i) / 5; } gf.setAttribute('uv', new THREE.BufferAttribute(t, 2)); }
    const pe = ge.attributes.position, uv = new Float32Array(pe.count * 2), nr = new Float32Array(pe.count * 3);
    for (let i = 0; i < pe.count; i++) { uv[i * 2] = pe.getX(i) / 9; uv[i * 2 + 1] = pe.getZ(i) / 9; nr[i * 3 + 1] = 1; }
    ge.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    ge.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
    const n = vagues();
    const mats = [
      new THREE.MeshStandardMaterial({ vertexColors: true, map: tachete(), roughness: 0.95, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: '#2c3a34', roughness: 0.12, envMapIntensity: 0.75, normalMap: n, normalScale: new THREE.Vector2(0.16, 0.16) }),
      new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    ];
    const M = [gf, ge, gc].map((g, i) => { const m = new THREE.Mesh(g, mats[i]); m.frustumCulled = false; m.renderOrder = i === 2 ? ORDRE.couvercle : ORDRE.fosse; m.receiveShadow = i === 0; scene.add(m); return m; });
    G = { M, P: [fond, eau, couv], n };
    if (berge) {
      const g = talus.fini(); g.computeVertexNormals();
      const m = new THREE.Mesh(g, berge); m.frustumCulled = false; m.renderOrder = ORDRE.fosse; m.receiveShadow = true; scene.add(m);
      M.push(m); G.P.push(talus);
    }
  }
  let vu = -1e9;
  function update(dt, camU, avant) {
    G.n.offset.x = (G.n.offset.x + dt * 0.02) % 1;
    G.n.offset.y = (G.n.offset.y + dt * 0.013) % 1;
    if (Math.abs(camU - vu) < 20) return;
    vu = camU;
    G.M.forEach((m, i) => { m.visible = G.P[i].plage(m.geometry, camU - 260, camU + avant); });
  }
  const occupe = (x, z) => cases.has(`${Math.round(x / 8)},${Math.round(z / 8)}`);
  return { rue, finir, update, occupe, note, get maillages() { return G && G.M; } };
}
