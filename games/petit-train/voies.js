// Voies ferrées réelles (OpenStreetMap), toutes raccordées : ballast, rails, aiguillages, traverses, heurtoirs, caténaire.
// Les points viennent de outils/reseau.mjs ; ici on ne fait que les dessiner, par tronçons de 800 m.
import { THREE } from '@kit/three.js';
import { box, cyl, merge } from './decor.js';

const TRONCON = 800;
const DEMI = 0.7175;
const PAS_T = 0.6; // entraxe des traverses
// faces d'un rail : [latéral, hauteur] -> [latéral, hauteur], normale (latérale, verticale)
const RAIL_FIN = [
  [[-0.036, 0.72], [-0.036, 0.67], -1, 0], [[-0.01, 0.665], [-0.01, 0.585], -1, 0], [[-0.01, 0.585], [-0.075, 0.55], -0.4, 0.92],
  [[0.075, 0.55], [0.01, 0.585], 0.4, 0.92], [[0.01, 0.585], [0.01, 0.665], 1, 0], [[0.036, 0.67], [0.036, 0.72], 1, 0],
];
const RAIL_SIMPLE = [[[-0.036, 0.72], [-0.05, 0.5], -1, 0.1], [[0.05, 0.5], [0.036, 0.72], 1, 0.1]];
const DESSUS = [[[0.036, 0.721], [-0.036, 0.721], 0, 1]];
// normales des talus à demi redressées : des cailloux en vrac ne s'assombrissent pas d'un bloc sous un soleil bas
const BALLAST = [[[-1.75, 0.5], [-3.1, -0.12], -0.17, 0.985], [[1.75, 0.5], [-1.75, 0.5], 0, 1], [[3.1, -0.12], [1.75, 0.5], 0.17, 0.985]];
const PISTE = [[[-4.4, -0.12], [-6.6, -0.75], -0.1, 0.995], [[4.4, -0.12], [-4.4, -0.12], 0, 1], [[6.6, -0.75], [4.4, -0.12], 0.1, 0.995]];

// version PC : épaules de ballast et bords de piste arrondis (points [latéral, hauteur] du milieu vers le bord)
const LIT_ROND = [[0, 0.5], [1.5, 0.5], [1.8, 0.48], [2.06, 0.41], [2.4, 0.25], [2.75, 0.07], [3.1, -0.06], [3.5, -0.13]];
const PISTE_ROND = [[0, -0.12], [4.0, -0.12], [4.5, -0.16], [5.0, -0.27], [5.6, -0.46], [6.2, -0.63], [6.9, -0.78]];
const coupeRonde = (P, adouci) => { // deux côtés, normales continues
  const Q = [...P.slice(1).reverse().map(([l, y]) => [-l, y]), ...P];
  return Q.map(([l, y], i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], dy = (-(b[1] - a[1]) / (b[0] - a[0])) * adouci, n = Math.hypot(dy, 1); return [l, y, dy / n, 1 / n]; });
};
const LIT_PC = coupeRonde(LIT_ROND, 0.45), PISTE_PC = coupeRonde(PISTE_ROND, 0.4);

class Paquet {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  nappe(A, B, Q, o, k) {
    const b = this.p.length / 3, n = Q.length;
    for (const S of [A, B]) for (const [l, y, nl, ny] of Q) {
      const x = S.x + S.rx * l - o.x, z = S.z + S.rz * l - o.z;
      this.p.push(x, S.y + y, z); this.n.push(S.rx * nl, ny, S.rz * nl); this.t.push(x * k, z * k);
    }
    for (let i = 0; i < n - 1; i++) this.i.push(b + i, b + i + 1, b + n + i, b + i + 1, b + n + i + 1, b + n + i);
  }
  // face balayée entre deux sections (points + vecteur « droite »)
  bande(A, B, f, dA, dB, o, mode, k) {
    const b = this.p.length / 3;
    for (const [S, d] of [[A, dA], [B, dB]]) for (const c of [f[0], f[1]]) {
      const l = c[0] + d;
      const x = S.x + S.rx * l;
      const z = S.z + S.rz * l;
      this.p.push(x - o.x, S.y + c[1], z - o.z);
      this.n.push(S.rx * f[2], f[3], S.rz * f[2]);
      if (mode) this.t.push((x - o.x) * k, (z - o.z) * k);
      else this.t.push(c[0] * 4 + c[1], S.s * 0.25);
    }
    this.i.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  maillage(mat, o, { ombre = true } = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat);
    m.position.set(o.x, 0, o.z);
    m.receiveShadow = ombre;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    return m;
  }
}

export function createVoies({ scene, track, line, M, opts, avant }) {
  const V = line.arr.voies;
  const I = line.arr.voiesIdx;
  const NV = I.length / 3;
  const N = V.length / 5;
  const U = new Float32Array(N); // abscisse et latéral de chaque point, par rapport à notre voie
  const LAT = new Float32Array(N);
  const S = new Float32Array(N); // longueur cumulée dans sa voie
  const RX = new Float32Array(N);
  const RZ = new Float32Array(N);
  const L = {};
  const voies = [];
  for (let k = 0; k < NV; k++) {
    const a = I[k * 3];
    const n = I[k * 3 + 1];
    const f = I[k * 3 + 2];
    voies.push({ id: k, a, n, type: f & 7, elec: !!(f & 8) });
    for (let j = a; j < a + n; j++) {
      if (k === 0) { U[j] = (j - a) * line.step; LAT[j] = 0; } else { track.locate(V[j * 5], V[j * 5 + 1], L); U[j] = L.u; LAT[j] = L.lat; }
      if (j > a) S[j] = S[j - 1] + Math.hypot(V[j * 5] - V[j * 5 - 5], V[j * 5 + 1] - V[j * 5 - 4]);
      const p = Math.max(a, j - 1) * 5;
      const q = Math.min(a + n - 1, j + 1) * 5;
      const dx = V[q] - V[p];
      const dz = V[q + 1] - V[p + 1];
      const l = Math.hypot(dx, dz) || 1;
      RX[j] = -dz / l;
      RZ[j] = dx / l;
    }
  }
  const sec = (j) => ({ x: V[j * 5], z: V[j * 5 + 1], y: V[j * 5 + 2], rx: RX[j], rz: RZ[j], s: S[j] });

  // ---------- Coupe : latéral de toutes les voies à l'abscisse u ----------
  const CASE = 20;
  const index = new Map();
  for (const v of voies) for (let j = v.a + 1; j < v.a + v.n; j++) {
    const a = Math.min(U[j - 1], U[j]);
    const b = Math.max(U[j - 1], U[j]);
    if (b - a < 1e-4 || b - a > 60) continue;
    for (let k = Math.floor(a / CASE); k <= Math.floor(b / CASE); k++) { let c = index.get(k); if (!c) index.set(k, (c = [])); c.push(v.id, j); }
  }
  function coupe(u, hauteurs = null) { // hauteurs : tableau rempli avec la hauteur de chaque voie
    const out = [];
    const c = index.get(Math.floor(u / CASE)) || [];
    for (let i = 0; i < c.length; i += 2) {
      const j = c[i + 1];
      const t = (u - U[j - 1]) / (U[j] - U[j - 1]);
      if (t < 0 || t >= 1) continue;
      out.push(LAT[j - 1] + (LAT[j] - LAT[j - 1]) * t);
      if (hauteurs) hauteurs.push(V[j * 5 - 3] + (V[j * 5 + 2] - V[j * 5 - 3]) * t);
    }
    return out;
  }
  // place libre pour un poteau : première position proposée à plus de `marge` de toutes les voies
  function libre(u, candidats, marge = 2.05) {
    const T = coupe(u);
    return candidats.find((l) => T.every((t) => Math.abs(t - l) >= marge));
  }

  // ---------- Aiguillages : traverses communes ----------
  const sans = new Map(); // voie -> [s0, s1] sans traverses (zone où elle partage celles de sa mère)
  const longues = new Map(); // voie mère -> zones de traverses longues
  for (const g of line.aiguilles) {
    const v = voies[g.v];
    const Lv = S[v.a + v.n - 1];
    const t = (g.seps.length - 1) * 2;
    if (!sans.has(g.v)) sans.set(g.v, []);
    sans.get(g.v).push(g.fin ? [Lv - t, Lv + 1] : [-1, t]);
    if (!longues.has(g.m)) longues.set(g.m, []);
    longues.get(g.m).push(g);
  }

  // ---------- Tronçons ----------
  const par = new Map(); // tronçon -> segments
  const tr = (u) => Math.floor(u / TRONCON);
  const bac = (k) => { let c = par.get(k); if (!c) par.set(k, (c = { seg: [], courts: [], coeurs: [] })); return c; };
  for (const v of voies) for (let j = v.a + 1; j < v.a + v.n; j++) bac(tr((U[j - 1] + U[j]) / 2)).seg.push(v.id, j);
  const K = line.arr.courts;
  for (let i = 0; i < K.length; i += 5) bac(tr(track.locate(K[i], K[i + 1], L).u)).courts.push(i);
  const C = line.arr.coeurs;
  for (let i = 0; i < C.length; i += 7) bac(tr(track.locate(C[i], C[i + 1], L).u)).coeurs.push(i);

  const poli = new THREE.MeshStandardMaterial({ color: '#d4d7da', metalness: 1, roughness: 0.22 });
  const piste = M.ballast.clone();
  piste.color.setRGB(1.15, 1.06, 0.93);
  piste.userData = {};
  const c2 = document.createElement('canvas');
  c2.width = 64;
  c2.height = 64;
  const g2 = c2.getContext('2d');
  g2.fillStyle = '#75726b';
  g2.fillRect(0, 0, 64, 28);
  g2.fillStyle = '#45423c';
  g2.fillRect(0, 26, 64, 4);
  const semelle = new THREE.CanvasTexture(c2);
  semelle.colorSpace = THREE.SRGBColorSpace;
  semelle.wrapS = semelle.wrapT = THREE.RepeatWrapping;
  semelle.anisotropy = 8;
  const matSemelle = new THREE.MeshStandardMaterial({ map: semelle, transparent: true, depthWrite: false, roughness: 0.95 });
  const SEMELLE = [[1.3, 0.52], [-1.3, 0.52], 0, 1];
  const tirant = (u) => { const t = u / 55 - Math.floor(u / 55); return 6.75 - 3 * t * (1 - t); };
  const droite = (a, b) => { const c = RX[a] * RX[b] + RZ[a] * RZ[b]; return c > 0.9999 && !V[a * 5 + 3] && !V[a * 5 + 4] && !V[b * 5 + 3] && !V[b * 5 + 4]; }; // moins de 0,8° d'écart
  function construire(k) {
    const groupe = new THREE.Group();
    const c = par.get(k);
    if (c) {
      track.frame((k + 0.5) * TRONCON, L);
      const o = { x: Math.round(L.x / 2) * 2, z: Math.round(L.z / 2) * 2 }; // origine locale (précision) alignée sur la texture
      const lit = new Paquet();
      const sol = new Paquet();
      const rail = new Paquet();
      const haut = new Paquet();
      const trav = new Paquet();
      const fils = [];
      for (let i = 0; i < c.seg.length; i += 2) {
        const v = voies[c.seg[i]];
        const j0 = c.seg[i + 1];
        let j = c.seg[i + 1];
        // tablette : segments presque alignés réunis (sauf aux aiguillages)
        const zj = sans.get(v.id);
        if (opts.low) while (c.seg[i + 2] === v.id && c.seg[i + 3] === j + 1 && !zj?.some((z) => S[j + 1] > z[0] - 3 && S[j0 - 1] < z[1] + 3) && S[j + 1] - S[j0 - 1] < 26 && droite(j0 - 1, j) && droite(j0 - 1, j + 1)) { j++; i += 2; }
        const jA = j0 - 1;
        const A = sec(jA);
        const B = sec(j);
        const pres = opts.low ? v.type < 1 || Math.abs(LAT[j]) < 2 : v.type < 2 || Math.abs(LAT[j]) < 9;
        if (opts.low) {
          for (const f of BALLAST) lit.bande(A, B, f, 0, 0, o, 1, 0.5);
          for (const f of PISTE) sol.bande(A, B, f, 0, 0, o, 1, 0.5);
        } else { lit.nappe(A, B, LIT_PC, o, 0.5); sol.nappe(A, B, PISTE_PC, o, 0.5); }
        { // entre deux voies voisines (moins de 17 m) : terrain plat, pas de fossé
          const u = (U[jA] + U[j]) / 2;
          const la = (LAT[jA] + LAT[j]) / 2;
          track.frame(u, L);
          const s = RX[j] * L.rx + RZ[j] * L.rz >= 0 ? 1 : -1;
          let dr = 99;
          let ga = 99;
          let vd = 99, vg = 99; // voie voisine proche : l'entre-voies est rempli de ballast
          for (const l of coupe(u)) { const d = (l - la) * s; if (d > 3) vd = Math.min(vd, d); else if (d < -3) vg = Math.min(vg, -d); if (d > 8.5) dr = Math.min(dr, d); else if (d < -8.5) ga = Math.min(ga, -d); else if (d > 3) dr = 0; else if (d < -3) ga = 0; }
          if (!opts.low) for (const [w, c] of [[vd, 1], [vg, -1]]) if (w < 6.4) {
            const m = w / 2 + 0.06, p = [[1.5, 0.5, 0, 1], [Math.max(1.55, m - 0.25), 0.455, 0, 1], [m, 0.45, 0, 1]];
            lit.nappe(A, B, c > 0 ? p : p.map(([l, y]) => [-l, y, 0, 1]).reverse(), o, 0.5);
          }
          if (dr > 0 && dr < 17) sol.bande(A, B, [[dr / 2 + 0.4, -0.12], [4.4, -0.12], 0, 1], 0, 0, o, 1, 0.5);
          if (ga > 0 && ga < 17) sol.bande(A, B, [[-4.4, -0.12], [-ga / 2 - 0.4, -0.12], 0, 1], 0, 0, o, 1, 0.5);
        }
        for (const [d, w] of [[-DEMI, 3], [DEMI, 4]]) {
          const a = d + V[jA * 5 + w];
          const b = d + V[j * 5 + w];
          for (const f of pres ? RAIL_FIN : RAIL_SIMPLE) rail.bande(A, B, f, a, b, o, 0);
          (v.type < 3 || v.elec ? haut : rail).bande(A, B, DESSUS[0], a, b, o, 0);
        }
        const zs = sans.get(v.id);
        if (!(zs && zs.some((z) => A.s >= z[0] - 1 && B.s <= z[1] + 1))) {
          trav.bande(A, B, SEMELLE, 0, 0, o, 0);
          const t = trav.t;
          const q = t.length - 8;
          t[q] = t[q + 4] = 1; t[q + 2] = t[q + 6] = 0;
          t[q + 1] = t[q + 3] = A.s / PAS_T + 0.78; t[q + 5] = t[q + 7] = B.s / PAS_T + 0.78; // calé sous les traverses en relief
        }
        if (v.elec) { // fil de contact et porteur, en suivant la voie
          const n = Math.max(1, Math.ceil((B.s - A.s) / (opts.low ? 14 : 8)));
          for (let q = 0; q < n; q++) {
            const P = [q / n, (q + 1) / n].map((t) => [A.x + (B.x - A.x) * t - o.x, A.z + (B.z - A.z) * t - o.z, U[jA] + (U[j] - U[jA]) * t, A.y + (B.y - A.y) * t]);
            if (!opts.low && (v.type < 2 || Math.abs(LAT[j]) < 20)) { const [x, z, u, y] = P[0]; fils.push(x, y + 5.6, z, x, y + tirant(u), z); } // pendule entre les deux fils
            for (const h of [() => 5.6, tirant]) for (const [x, z, u, y] of P) fils.push(x, y + h(u), z);
          }
        }
      }
      for (const i of c.courts) { // contre-rails
        const [x1, z1, x2, z2, y] = K.subarray(i, i + 5);
        const l = Math.hypot(x2 - x1, z2 - z1) || 1;
        const n = { rx: -(z2 - z1) / l, rz: (x2 - x1) / l, y, s: 0 };
        const A = { ...n, x: x1, z: z1 };
        const B = { ...n, x: x2, z: z2 };
        for (const f of RAIL_SIMPLE) rail.bande(A, B, f, 0, 0, o, 0);
        rail.bande(A, B, DESSUS[0], 0, 0, o, 0);
      }
      for (const i of c.coeurs) { // pointe du cœur
        const b = haut.p.length / 3;
        for (let q = 0; q < 3; q++) { haut.p.push(C[i + q * 2] - o.x, C[i + 6] + 0.716, C[i + q * 2 + 1] - o.z); haut.n.push(0, 1, 0); haut.t.push(0, q); }
        const s = (C[i + 2] - C[i]) * (C[i + 5] - C[i + 1]) - (C[i + 3] - C[i + 1]) * (C[i + 4] - C[i]);
        haut.i.push(b, ...(s < 0 ? [b + 1, b + 2] : [b + 2, b + 1]));
      }
      groupe.add(sol.maillage(piste, o), lit.maillage(M.ballast, o), rail.maillage(M.rail, o), haut.maillage(poli, o, { ombre: false }));
      const ts = trav.maillage(matSemelle, o);
      ts.renderOrder = 1;
      groupe.add(ts);
      if (fils.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(fils, 3));
        const l = new THREE.LineSegments(g, M.wire);
        l.position.set(o.x, 0, o.z);
        groupe.add(l);
      }
    }
    scene.add(groupe);
    return groupe;
  }

  // ---------- Traverses (instances, autour de la cabine) ----------
  const MAXT = opts.low ? 3000 : 7600;
  const traverseGeo = new THREE.BoxGeometry(2.6, 0.2, 0.26);
  { const I = [...traverseGeo.index.array]; traverseGeo.setIndex(opts.low ? [...I.slice(12, 18), ...I.slice(24)] : [...I.slice(0, 18), ...I.slice(24)]); traverseGeo.clearGroups(); } // dessous caché, bouts en moins sur tablette
  const traverses = new THREE.InstancedMesh(traverseGeo, M.sleeper, MAXT);
  traverses.receiveShadow = true;
  traverses.frustumCulled = false;
  traverses.count = 0;
  scene.add(traverses);
  const beton = new THREE.Color('#ffffff');
  const bois = new THREE.Color('#cdb299');
  for (let i = 0; i < MAXT; i++) traverses.setColorAt(i, beton);
  const UP = new THREE.Vector3(0, 1, 0);
  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const p3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const prises = new Set(); // cases de 0,4 m déjà couvertes par une traverse
  const case4 = (x, z) => Math.floor(x / 0.4) * 1000003 + Math.floor(z / 0.4);
  function poserTraverses(u0) {
    // portée selon l'éloignement latéral : notre voie loin, le faisceau près
    const portee = opts.low ? [240, 70, 40] : [430, 190, 120];
    const lot = [];
    const vus = new Set();
    for (let k = Math.floor((u0 - 30) / CASE); k <= Math.floor((u0 + portee[0]) / CASE); k++) {
      const c = index.get(k) || [];
      for (let i = 0; i < c.length; i += 2) {
        const j = c[i + 1];
        if (vus.has(j)) continue;
        vus.add(j);
        const v = voies[c[i]];
        const d = Math.abs(LAT[j]);
        const R = v.type < 2 ? portee[0] : d < 12 ? portee[1] : d < (opts.low ? 18 : 45) ? portee[2] : 0;
        const u = Math.min(U[j], U[j - 1]);
        if (u > u0 + R || Math.max(U[j], U[j - 1]) < u0 - 30) continue;
        lot.push([v.type < 2 ? v.type : 2 + d, v, j]);
      }
    }
    lot.sort((a, b) => a[0] - b[0]);
    let n = 0;
    prises.clear();
    for (const [, v, j] of lot) {
      const sa = S[j - 1];
      const sb = S[j];
      const a = (j - 1) * 5;
      const zs = sans.get(v.id);
      const zl = longues.get(v.id);
      const yaw = Math.atan2(-RZ[j - 1] - RZ[j], RX[j - 1] + RX[j]);
      q4.setFromAxisAngle(UP, yaw);
      for (let s = Math.ceil(sa / PAS_T) * PAS_T; s < sb && n < MAXT; s += PAS_T) {
        if (zs && zs.some((z) => s > z[0] && s < z[1])) continue;
        const t = (s - sa) / (sb - sa);
        let lg = 2.6;
        let dec = 0;
        if (zl) for (const g of zl) {
          const e = (s - g.sp) * g.sens;
          if (e < 0 || e > (g.seps.length - 1) * 2) continue;
          const w = g.seps[Math.min(g.seps.length - 1, Math.round(e / 2))];
          if (w + 2.6 > lg) { lg = 2.6 + w; dec = (w / 2) * g.cote * g.sens; }
        }
        const rx = RX[j - 1] + (RX[j] - RX[j - 1]) * t;
        const rz = RZ[j - 1] + (RZ[j] - RZ[j - 1]) * t;
        if (lg > 2.6 && v.type > 0) { // déjà des traverses longues sous cette branche : on garde la longueur normale
          const x = V[a] + (V[a + 5] - V[a]) * t + rx * dec;
          const z = V[a + 1] + (V[a + 6] - V[a + 1]) * t + rz * dec;
          for (let e = -lg / 2 + 0.2; e <= lg / 2; e += 0.35) if (prises.has(case4(x + rx * e, z + rz * e))) { lg = 2.6; dec = 0; break; }
        }
        p3.set(V[a] + (V[a + 5] - V[a]) * t + rx * dec, V[a + 2] + (V[a + 7] - V[a + 2]) * t + 0.45, V[a + 1] + (V[a + 6] - V[a + 1]) * t + rz * dec);
        if (v.type > 1) {
          if (prises.has(case4(p3.x, p3.z))) continue;
        }
        for (let e = -lg / 2 + 0.2; e <= lg / 2; e += 0.35) prises.add(case4(p3.x + rx * e, p3.z + rz * e));
        traverses.setMatrixAt(n, m4.compose(p3, q4, s3.set(lg / 2.6, 1, 1)));
        traverses.setColorAt(n++, v.type === 3 && !v.elec ? bois : beton);
      }
    }
    traverses.count = n;
    traverses.instanceMatrix.needsUpdate = true;
    traverses.instanceColor.needsUpdate = true;
  }

  // ---------- Pièces fixes : heurtoirs et moteurs d'aiguille ----------
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.2 });
  const poser = (geo, liste, ombre, bout = false) => {
    const m = new THREE.InstancedMesh(geo, vc, Math.max(1, liste.length));
    liste.forEach(([x, y, z, yaw], i) => m.setMatrixAt(i, m4.compose(p3.set(x, y, z), q4.setFromAxisAngle(UP, yaw), s3.set(1, 1, 1))));
    m.count = liste.length;
    m.castShadow = ombre;
    m.frustumCulled = false;
    m.userData.roulant = bout; // heurtoirs : en bout de voie, hors du contrôle de gabarit
    scene.add(m);
  };
  poser(merge([
    box(0.16, 1.15, 0.16, -DEMI, 1.1, -0.1, '#4a4d50'), box(0.16, 1.15, 0.16, DEMI, 1.1, -0.1, '#4a4d50'),
    box(0.12, 0.12, 1.9, -DEMI, 1.1, -0.85, '#4a4d50', -0.62), box(0.12, 0.12, 1.9, DEMI, 1.1, -0.85, '#4a4d50', -0.62),
    box(2.5, 0.36, 0.14, 0, 1.6, 0.04, '#c8281e'), box(0.5, 0.37, 0.15, -0.62, 1.6, 0.04, '#f1f1ec'), box(0.5, 0.37, 0.15, 0.62, 1.6, 0.04, '#f1f1ec'),
    cyl(0.16, 0.16, 0.3, -DEMI, 1.6, 0.2, '#2b2d30'), cyl(0.16, 0.16, 0.3, DEMI, 1.6, 0.2, '#2b2d30'),
    box(2.7, 0.5, 1.3, 0, 0.45, -1.2, '#7d766a'),
  ]), line.heurtoirs.map(([x, z, y, yaw]) => [x, y, z, yaw]), true, true);
  poser(merge([box(0.45, 0.26, 0.75, 0, 0.62, 0, '#6f7478'), box(1.1, 0.05, 0.08, -0.7, 0.56, 0, '#3a3d40'), box(0.5, 0.04, 0.8, 0, 0.77, 0, '#8b9094')]),
    line.aiguilles.map((g) => { // boîtier à côté de la pointe, du côté opposé à la branche
      const rx = Math.cos(g.yaw);
      const rz = -Math.sin(g.yaw);
      const d = -g.cote * 1.75;
      return [g.x + rx * d, g.y, g.z + rz * d, g.yaw + (d < 0 ? Math.PI : 0)];
    }), false);

  // ---------- Caténaire : mâts, poutres, isolateurs ----------
  const fenetre = (arr, geo, mat, max, f) => {
    const m = new THREE.InstancedMesh(geo, mat, max);
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    const nb = arr.length / 6;
    return { mesh: m, maj(u0, u1) {
      let lo = 0;
      let hi = nb;
      while (lo < hi) { const c = (lo + hi) >> 1; if (arr[c * 6] < u0) lo = c + 1; else hi = c; }
      let n = 0;
      for (let i = lo; i < nb && arr[i * 6] < u1 && n < max; i++) f(arr, i * 6, n++, m);
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
    } };
  };
  const pose = (A, i, n, m, y, sx) => m.setMatrixAt(n, m4.compose(p3.set(A[i + 1], A[i + 2] + y, A[i + 3]), q4.setFromAxisAngle(UP, A[i + 4]), s3.set(sx, 1, 1)));
  // un poteau du relevé trop près d'une voie (moins de 1,9 m) n'est pas dessiné
  const mats = []; for (let i = 0; i < line.arr.mats.length; i += 6) { const A = line.arr.mats; track.locate(A[i + 1], A[i + 3], L); if (!coupe(L.u).some((v) => Math.abs(v - L.lat) < 1.9)) mats.push(...A.subarray(i, i + 6)); }
  const supports = [
    fenetre(mats, opts.low ? merge([box(0.26, 8, 0.2, 0, 4, 0, '#9aa2a8')]) : merge([ // profilé en H sur massif de béton, plaque de numéro
      box(0.03, 8, 0.24, -0.12, 4, 0, '#9fa7ac'), box(0.03, 8, 0.24, 0.12, 4, 0, '#9fa7ac'), box(0.22, 8, 0.03, 0, 4, 0, '#8b9398'), box(0.6, 0.5, 0.6, 0, -0.02, 0, '#a7a399'), box(0.42, 0.04, 0.42, 0, 0.25, 0, '#7f878c'), box(0.2, 0.3, 0.012, 0, 2.3, 0.126, '#e9e9e2'), box(0.3, 0.3, 0.3, 0, 7.15, 0, '#7f878c')]), vc, 220, (A, i, n, m) => pose(A, i, n, m, -0.2, 1)),
    fenetre(line.arr.poutres, opts.low ? merge([box(1, 0.22, 0.16, 0, 7.05, 0, '#6d7479')]) : merge([box(1, 0.07, 0.14, 0, 7.28, 0, '#7d858a'), box(1, 0.07, 0.14, 0, 6.92, 0, '#7d858a'), ...Array.from({ length: 10 }, (_, i) => box(0.006, 0.32, 0.05, (i + 0.5) / 10 - 0.5, 7.1, 0, '#7d858a'))]), vc, 160, (A, i, n, m) => pose(A, i, n, m, 0, A[i + 5])),
    fenetre(line.arr.pendules, merge([box(0.05, 1.45, 0.05, 0, 6.35, 0, '#3a3d40'), cyl(0.07, 0.07, 0.34, 0, 6.85, 0, '#e8e8e4', 6), box(0.9, 0.04, 0.04, 0.35, 5.68, 0, '#3a3d40')]), vc, 620, (A, i, n, m) => pose(A, i, n, m, 0, 1)),
  ];
  supports[0].mesh.castShadow = true;

  // ---------- Fenêtre glissante ----------
  const actifs = new Map();
  function update(u) {
    const k0 = tr(u - 150);
    const k1 = tr(u + avant);
    for (const [k, g] of actifs) if (k < k0 || k > k1) { scene.remove(g); g.traverse((o) => o.geometry && o.geometry.dispose()); actifs.delete(k); }
    for (let k = k0; k <= k1; k++) if (!actifs.has(k)) actifs.set(k, construire(k));
    poserTraverses(u);
    for (const s of supports) s.maj(u - 120, u + avant);
  }
  return { update, coupe, libre };
}
