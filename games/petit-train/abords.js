// Abords réels des 12 gares (OpenStreetMap, assets/abords.json) : rues, carrefours, passages piétons, parkings et voitures,
// vélos, éclairage, haies, murs, arrêts de bus, commerces et leurs enseignes. Un groupe fixe par gare ; voitures en instances.
// Tout est visuel : aléatoire local à graine fixe, l'état du jeu n'en dépend pas.
import { THREE } from '@kit/three.js';
import { box, cyl, merge } from './decor.js';
import { plancher } from './sol.js';
import { MODELES, voiture, COULEURS, velo } from './vehicules.js';
import { vitrine, teintes } from './commerces.js';

const UP = new THREE.Vector3(0, 1, 0);
// hauteurs au-dessus du terrain : le dessus cache le dessous aux croisements
const H = { trottoir: 0.06, place: 0.08, parking: 0.09, rue: 0.12, marque: 0.145 };
const TYPE = ['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'pedestrian'];

export function graine(s) {
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Texture de sol : grain, puis joints de dalles ou fissures
function grain(base, alea, joints) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = graine(7);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${alea * r()})` : `rgba(255,255,255,${alea * 0.8 * r()})`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
  if (joints) {
    g.strokeStyle = 'rgba(40,38,34,0.45)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 256; i += joints) {
      const d = (i / joints) % 2 ? joints / 2 : 0;
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(256, i);
      for (let j = 0; j < 256; j += joints) { g.moveTo(j + d, i); g.lineTo(j + d, i + joints); }
      g.stroke();
    }
  } else {
    g.strokeStyle = 'rgba(20,20,20,0.35)';
    for (let i = 0; i < 5; i++) {
      let x = r() * 256;
      let y = r() * 256;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 8; k++) g.lineTo((x += (r() - 0.5) * 50), (y += (r() - 0.5) * 50));
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function createAbords({ scene, track, line, data, sol, voies, decor, low = false }) {
  const { fe, fn } = line.rot;
  const O = line.origin;
  const KX = Math.cos((O.lat * Math.PI) / 180) * 111320;
  const L = {};
  const reel = { routes: [], ponts: [], faits: [] };
  const groupes = [];
  const B = line.arr.buildings;
  const plat = (o, k) => new THREE.MeshStandardMaterial({ roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k, ...o });
  const M = {
    trottoir: plat({ map: grain('#86837b', 0.12, 32) }, 2),
    parking: plat({ map: grain('#5f6163', 0.2) }, 3),
    rue: plat({ map: grain('#55575a', 0.16) }, 4),
    marque: plat({ color: '#e9e8e2', roughness: 0.7 }, 6),
    objets: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 }),
    voiture: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25 }),
  };

  // sur une voie ou un quai : rien n'y est dessiné
  function pris(x, z, marge) {
    track.locate(x, z, L);
    const { u, lat: l } = L;
    if (Math.abs(l) > 70 + marge) return false;
    if (voies.coupe(u).some((v) => Math.abs(v - l) < marge + 1.7)) return true;
    for (const q of line.quais) {
      const P = q.pts;
      if (u < P[0][0] - 2 || u > P[P.length - 1][0] + 2) continue;
      const p = P.reduce((m, k) => (Math.abs(k[0] - u) < Math.abs(m[0] - u) ? k : m));
      if (l > p[1] - marge && l < p[2] + marge) return true;
    }
    return false;
  }
  // sous un bâtiment voyageurs
  function surBat(x, z, m = 0) {
    for (const { bat } of line.stations) {
      if (!bat || Math.abs(bat.x - x) > 90 || Math.abs(bat.z - z) > 90) continue;
      const c = Math.cos(bat.ang), k = Math.sin(bat.ang), dx = x - bat.x, dz = z - bat.z;
      if (Math.abs(dx * c + dz * k) < bat.w / 2 + m && Math.abs(-dx * k + dz * c) < bat.d / 2 + m) return true;
    }
    return false;
  }

  // Triangles posés sur le terrain (découpés pour suivre le relief)
  class Nappe {
    constructor() { this.p = []; this.t = []; }
    tri(a, b, c, h, n = 0) {
      const P = [a, b, c];
      let k = 0, m = 0;
      for (let i = 0; i < 3; i++) { const q = P[i], r = P[(i + 1) % 3]; const e = Math.hypot(q[0] - r[0], q[1] - r[1]); if (e > m) { m = e; k = i; } }
      if (m > 7 && n < 8) {
        const q = P[k], r = P[(k + 1) % 3], s = P[(k + 2) % 3], v = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
        this.tri(q, v, s, h, n + 1);
        this.tri(v, r, s, h, n + 1);
        return;
      }
      const haut = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
      for (const p of haut ? [a, b, c] : [a, c, b]) { this.p.push(p[0], sol.hauteur(p[0], p[1]) + h, p[1]); this.t.push(p[0] / 4, p[1] / 4); }
    }
    // quadrilatère à hauteurs imposées (rampes, ponts)
    libre(P, Y) {
      const [a, b, c] = P;
      const haut = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
      for (const i of haut ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { this.p.push(P[i][0], Y[i], P[i][1]); this.t.push(P[i][0] / 4, P[i][1] / 4); }
    }
    quad(a, b, c, d, h) { this.tri(a, b, c, h); this.tri(a, c, d, h); }
    poly(P, h) {
      const v = P.map((p) => new THREE.Vector2(p[0], p[1]));
      if (v.length > 3 && v[0].distanceTo(v[v.length - 1]) < 0.2) v.pop();
      for (const t of THREE.ShapeUtils.triangulateShape(v, [])) this.tri(...t.map((i) => [v[i].x, v[i].y]), h);
    }
    maille(m) {
      if (!this.p.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
      g.computeVertexNormals();
      const o = new THREE.Mesh(g, m);
      o.receiveShadow = true;
      return o;
    }
  }

  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const p3 = new THREE.Vector3();
  const UN = new THREE.Vector3(1, 1, 1);
  const pose = (x, y, z, cap) => m4.compose(p3.set(x, y, z), q4.setFromAxisAngle(UP, cap), UN);
  const beton = new THREE.MeshStandardMaterial({ color: '#a09c93', roughness: 0.9, side: THREE.DoubleSide });
  const talusM = Object.assign(decor.talus.clone(), { side: THREE.DoubleSide });
  const bois = '#7c5836', fer = '#3a3f44', verre = '#9fb4bd', mat = '#4d5459';
  const G = {
    lampe: merge([cyl(0.06, 0.1, 6.2, 0, 3.1, 0, mat, 5), box(1.5, 0.07, 0.07, 0.7, 6.2, 0, mat), box(0.62, 0.1, 0.24, 1.5, 6.17, 0, '#b9bec0'), box(0.5, 0.02, 0.18, 1.5, 6.11, 0, '#fff7d8')]),
    banc: merge([box(1.8, 0.06, 0.45, 0, 0.45, 0, bois), box(1.8, 0.35, 0.05, 0, 0.72, -0.22, bois), box(0.06, 0.45, 0.4, -0.7, 0.22, 0, fer), box(0.06, 0.45, 0.4, 0.7, 0.22, 0, fer)]),
    arceau: merge([box(0.05, 0.8, 0.05, -0.35, 0.4, 0, '#a9afb3'), box(0.05, 0.8, 0.05, 0.35, 0.4, 0, '#a9afb3'), box(0.75, 0.05, 0.05, 0, 0.8, 0, '#a9afb3')]),
    bus: merge([cyl(0.04, 0.04, 2.7, 0, 1.35, 0, '#50565b', 5), box(0.5, 0.55, 0.05, 0, 2.5, 0, '#f2c300'), box(0.36, 0.2, 0.06, 0, 2.56, 0, '#22262b'), box(0.4, 0.6, 0.04, 0, 1.4, 0.04, '#e9ecee')]),
    abri: merge([box(3.6, 0.1, 1.5, 0, 2.4, 0, mat), box(0.08, 2.4, 0.08, -1.7, 1.2, -0.65, mat), box(0.08, 2.4, 0.08, 1.7, 1.2, -0.65, mat), box(3.4, 1.7, 0.04, 0, 1.35, -0.66, verre), box(0.04, 1.7, 1.2, -1.7, 1.35, 0, verre), box(2.4, 0.06, 0.4, 0, 0.5, -0.4, bois)]),
    feu: merge([cyl(0.06, 0.06, 2.5, 0, 1.25, 0, '#3b4045', 6), box(0.3, 0.9, 0.25, 0, 2.75, 0, '#15171a')]),
  };
  const HAIE = (t, l, r) => (t === 0 ? box(l, 1.5, 0.8, 0, 0.7, 0, r < 0.5 ? '#3f5a2a' : '#486332')
    : t === 1 ? box(l, 1.9, 0.24, 0, 0.8, 0, '#9a6a52')
      : merge([...[0.15, 0.75, 1.4].map((y) => box(l, 0.05, 0.04, 0, y, 0, '#59615c')), box(0.06, 1.5, 0.06, 0, 0.75, 0, '#59615c')]));

  function construire(st, si) {
    const D = data[st.name];
    if (!D) return;
    const ce = (D.o[1] - O.lon) * KX - O.e;
    const cn = (D.o[0] - O.lat) * 110540 - O.n;
    const rnd = graine(900 + si * 17);
    const W = (a, b) => { const e = ce + a / 10, n = cn + b / 10; return [e * fn - n * fe, -(e * fe + n * fn)]; };
    const suite = (A) => { const o = []; for (let i = 0; i < A.length; i += 2) o.push(W(A[i], A[i + 1])); return o; };
    // angle autour de y (x local vers la direction donnée)
    const cap = (a) => { const e = Math.cos(a / 100), n = Math.sin(a / 100); return Math.atan2(e * fe + n * fn, e * fn - n * fe); };
    const repere = (x, z, c) => { const ux = Math.cos(c), uz = -Math.sin(c); return (a, b) => [x + ux * a - uz * b, z + uz * a + ux * b]; }; // a : le long, b : à droite
    const g = new THREE.Group();
    const rue = new Nappe(), park = new Nappe(), trot = new Nappe(), marq = new Nappe();
    const objets = [], garees = [], velos = [], arbres = [], feux = [];
    const cases = new Set(); // cases de 4 m occupées : pas d'arbre inventé dessus
    const add = (geo, x, z, c = 0) => objets.push(geo.clone().applyMatrix4(pose(x, haut(x, z), z, c)));
    const note = (x, z, r = 3) => { for (let i = -r; i <= r; i += 3) for (let j = -r; j <= r; j += 3) cases.add(`${Math.round((x + i) / 4)},${Math.round((z + j) / 4)}`); };

    for (const p of D.places) {
      const P = suite(p);
      if (P.some(([x, z]) => pris(x, z, 1))) continue;
      trot.poly(P, H.place);
      for (const [x, z] of P) note(x, z);
    }

    // --- Rues : ruban, coupé aux voies ferrées et aux quais
    const rues = D.rues.map(([t, w, f, sens, X, pts, dp]) => ({ t: TYPE[t], w: w / 10, pont: f & 1, rail: f & 8, sens, x: X, g: suite(pts), dp }));
    const dur = new Nappe(), talus = new Nappe(); // béton des ponts, herbe des remblais
    // hauteur d'une rampe à d mètres du pont : départ arrondi, puis 5,5 %
    const rampe = (d) => decor.hautPont - (d < 20 ? (0.055 * d * d) / 40 : 0.055 * (d - 10));
    const leves = []; // tronçons surélevés : x, z, hauteur aux deux bouts, demi-largeur
    const haut = (x, z) => {
      let m = 1e9, y = null;
      for (const s of leves) {
        if (x < s[7] || x > s[8] || z < s[9] || z > s[10]) continue;
        const X = s[3] - s[0], Z = s[4] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * X + (z - s[1]) * Z) / (X * X + Z * Z || 1)));
        const d = Math.hypot(s[0] + X * t - x, s[1] + Z * t - z);
        if (d < s[6] && d < m) { m = d; y = s[2] + (s[5] - s[2]) * t; }
      }
      const g = sol.hauteur(x, z);
      return y === null ? g : Math.max(y, g);
    };
    { // peinture au sol posée sur les rampes
      const q0 = marq.quad.bind(marq), t0 = marq.tri.bind(marq);
      const leve = (P) => P.some((p) => haut(p[0], p[1]) > sol.hauteur(p[0], p[1]) + 0.03);
      marq.quad = (a, b, c, d, y) => (leaves(a, b, c, d) ? marq.libre([a, b, c, d], [a, b, c, d].map((p) => haut(p[0], p[1]) + y)) : q0(a, b, c, d, y));
      const leaves = (...P) => leves.length > 0 && leve(P);
      marq.tri = (a, b, c, y, n = 0) => (!n && leaves(a, b, c) ? marq.libre([a, b, c, c], [a, b, c, c].map((p) => haut(p[0], p[1]) + y)) : t0(a, b, c, y, n));
    }
    const noeuds = new Map();
    const cle = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    for (const r of rues) {
      if (r.pont && !r.dp && r.g.length > 1 && r.g.some((p) => sol.hauteur(p[0], p[1]) < -30)) continue;
      const croix = r.x.map((i) => r.g[i]);
      const E = []; // points tous les 5 m au plus : x, z, distance
      const Y = []; // hauteur imposée (pont, rampe, passage à niveau) ou null
      let s = 0;
      for (let i = 1; i < r.g.length; i++) {
        const [ax, az] = r.g[i - 1], [bx, bz] = r.g[i];
        const d = Math.hypot(bx - ax, bz - az);
        const n = Math.max(1, Math.ceil(d / 5));
        for (let k = i === 1 ? 0 : 1; k <= n; k++) {
          const q = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, s + (d * k) / n];
          E.push(q);
          let y = null;
          const gh = sol.hauteur(q[0], q[1]);
          if (r.dp) {
            const D2 = r.rail ? 0 : Math.min(r.dp[i - 1] / 10 + (d * k) / n, r.dp[i] / 10 + (d * (n - k)) / n);
            const v = rampe(D2);
            if (v > gh + 0.03) y = v;
          }
          if (y === null && r.t !== 'service' && r.t !== 'pedestrian') {
            track.locate(q[0], q[1], L);
            if (Math.abs(L.lat) < 24 && passages.some((u) => Math.abs(u - L.u) < 11 && reel.routes.push(u))) y = decor.yPassage(L.lat, gh + 0.02) - H.rue;
          }
          Y.push(y);
        }
        s += d;
      }
      const N = E.map((p, i) => { const a = E[Math.max(0, i - 1)], b = E[Math.min(E.length - 1, i + 1)]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; });
      const libreSol = E.map((p) => !pris(p[0], p[1], r.w / 2 + 0.4) && !surBat(p[0], p[1], 1.5));
      const ok = E.map((p, i) => libreSol[i] || (Y[i] !== null && (Y[i] > 5.6 || !r.dp)));
      const auto = E.map((p, i) => libreSol[i] || (Y[i] !== null && Y[i] > 5.6)); // où les voitures peuvent rouler
      const route = /primary|secondary|tertiary|residential|unclassified/.test(r.t);
      const pieton = r.t === 'pedestrian';
      const tr = route && r.w > 4 ? (r.t === 'residential' ? 1.6 : 2) : 0; // trottoirs
      const h = r.w / 2;
      const bord = (i, a) => [E[i][0] + N[i][0] * a, E[i][1] + N[i][1] * a];
      const bande = (nappe, i, a, b, y) => {
        const P = [bord(i - 1, a), bord(i, a), bord(i, b), bord(i - 1, b)];
        if (Y[i] === null && Y[i - 1] === null) nappe.quad(...P, y);
        else nappe.libre(P, [i - 1, i, i, i - 1].map((j, k) => (Y[j] ?? sol.hauteur(P[k][0], P[k][1])) + y));
      };
      if (r.rail) { const m = E.map((p) => { track.locate(p[0], p[1], L); return [Math.abs(L.lat), L.u]; }).sort((a, b) => a[0] - b[0])[0]; if (m[0] < 10) reel.faits.push(m[1]); }
      let pile = 0;
      for (let i = 1; i < E.length; i++) { // ponts et remblais
        const y0 = Y[i - 1], y1 = Y[i];
        if (!r.dp || (y0 === null && y1 === null)) continue;
        const A = E[i - 1], Z = E[i], R = h + tr + 0.5, sy = (j) => Y[j] ?? sol.hauteur(E[j][0], E[j][1]);
        const a = sy(i - 1), b = sy(i);
        leves.push([A[0], A[1], a, Z[0], Z[1], b, R + 0.4, Math.min(A[0], Z[0]) - 8, Math.max(A[0], Z[0]) + 8, Math.min(A[1], Z[1]) - 8, Math.max(A[1], Z[1]) + 8]);
        const mur = (n, p, q, ya, yb, yc, yd) => { n.p.push(p[0], ya, p[1], q[0], yb, q[1], q[0], yc, q[1], p[0], ya, p[1], q[0], yc, q[1], p[0], yd, p[1]); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) n.t.push(u, v); };
        if (r.pont) {
          for (const k of [-R, R]) {
            const p = bord(i - 1, k), q = bord(i, k), k2 = k - Math.sign(k) * 0.25, p2 = bord(i - 1, k2), q2 = bord(i, k2);
            mur(dur, p, q, a + 1, b + 1, b - 1.05, a - 1.05); mur(dur, p2, q2, a + 1, b + 1, b, a);
            dur.libre([p, q, q2, p2], [a + 1, b + 1, b + 1, a + 1]);
          }
          dur.libre([bord(i - 1, -R), bord(i, -R), bord(i, R), bord(i - 1, R)], [a - 1.05, b - 1.05, b - 1.05, a - 1.05]);
          dur.libre([bord(i - 1, -R), bord(i, -R), bord(i, R), bord(i - 1, R)], [a + 0.03, b + 0.03, b + 0.03, a + 0.03]);
          // culée à chaque bout, pile là où aucune voie ne passe
          const bout = i === 1 ? i - 1 : i === E.length - 1 ? i : -1;
          pile += Math.hypot(Z[0] - A[0], Z[1] - A[1]);
          const pieds = bout >= 0 ? [bout] : pile > 14 && E[E.length - 1][2] - Z[2] > 9 && !pris(Z[0], Z[1], 1.9) ? [i] : [];
          for (const j of pieds) {
            if (bout < 0) pile = 0;
            const g0 = sol.hauteur(E[j][0], E[j][1]) - 1.5, e = 0.4, d = [-N[j][1] * -e, N[j][0] * -e];
            const C = [bord(j, -R + 0.3), bord(j, R - 0.3)].flatMap((p) => [[p[0] + d[0], p[1] + d[1]], [p[0] - d[0], p[1] - d[1]]]);
            for (const [m, n] of [[0, 2], [1, 3], [0, 1], [2, 3]]) mur(dur, C[m], C[n], sy(j) - 1, sy(j) - 1, g0, g0);
          }
        } else for (const k of [-1, 1]) {
          const p = bord(i - 1, k * R), q = bord(i, k * R);
          const pied = (j, y) => { const e = (y - sol.hauteur(...bord(j, k * R))) * 1.5; const f = bord(j, k * (R + Math.max(0.2, e))); return pris(f[0], f[1], 0.6) ? bord(j, k * (R + 0.2)) : f; };
          const f0 = pied(i - 1, a), f1 = pied(i, b);
          talus.libre([p, q, f1, f0], [a + 0.02, b + 0.02, sol.hauteur(...f1) - 0.3, sol.hauteur(...f0) - 0.3]);
          talus.libre([bord(i - 1, k * (h + tr - 0.1)), bord(i, k * (h + tr - 0.1)), q, p], [a + 0.04, b + 0.04, b + 0.02, a + 0.02]);
          note(...f0); note(...f1); note(...p);
        }
      }
      const loin = (x, z, d) => croix.every((c) => Math.hypot(c[0] - x, c[1] - z) > d);
      let f = 14, cote = 1;
      for (let i = 1; i < E.length; i++) {
        if (!ok[i] || !ok[i - 1]) continue;
        if (tr) { bande(trot, i, -h - tr, -h + 0.1, H.trottoir); bande(trot, i, h - 0.1, h + tr, H.trottoir); }
        bande(pieton ? trot : rue, i, -h, h, pieton ? H.place : H.rue);
        note(E[i][0], E[i][1], h + tr > 3 ? 6 : 3);
        // ligne axiale en tirets, interrompue aux croisements
        const p = E[i - 1], q = E[i], d = q[2] - p[2];
        if (route && r.w >= 6 && !r.sens && d > 1 && Math.floor(p[2] / 5) % 2 === 0 && loin(p[0], p[1], 9)) {
          const t = Math.min(1, 3 / d), n = N[i], b = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], e = 0.06;
          marq.quad([p[0] + n[0] * e, p[1] + n[1] * e], [b[0] + n[0] * e, b[1] + n[1] * e], [b[0] - n[0] * e, b[1] - n[1] * e], [p[0] - n[0] * e, p[1] - n[1] * e], H.marque);
        }
        // lampadaires : positions réelles si OpenStreetMap les donne, sinon un tous les 32 m en alternance
        if (route && D.lampes.length < 12 && q[2] > f) {
          f += 32;
          cote = -cote;
          const [x, z] = bord(i, (h + 0.6) * cote);
          if (loin(x, z, 7) && !pris(x, z, 1.5) && !surBat(x, z, 1)) add(G.lampe, x, z, Math.atan2(N[i][1] * cote, -N[i][0] * cote));
        }
      }
      // disque aux croisements et aux virages serrés : les rues se raccordent sans trou
      const virages = r.g.filter((p, i) => { if (!i || i === r.g.length - 1) return false; const a = r.g[i - 1], b = r.g[i + 1]; return Math.cos(Math.atan2(p[1] - a[1], p[0] - a[0]) - Math.atan2(b[1] - p[1], b[0] - p[0])) < 0.93; });
      if (!pieton) for (const p of [...croix, ...virages]) if (!pris(p[0], p[1], h + 0.6) || haut(p[0], p[1]) > 5.6) for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, R = h + 0.5;
        const A = [p[0] + Math.cos(a) * R, p[1] + Math.sin(a) * R], C = [p[0] + Math.cos(b) * R, p[1] + Math.sin(b) * R], y = haut(p[0], p[1]);
        if (y > sol.hauteur(p[0], p[1]) + 0.03) rue.libre([p, A, C, C], [y, y, y, y].map((v) => v + H.rue + 0.004)); else rue.tri(p, A, C, H.rue + 0.004);
      }
      // graphe de circulation : tronçons entre croisements
      if (!route) continue;
      const C = [0, ...r.x.filter((i) => i && i < r.g.length - 1), r.g.length - 1];
      for (let k = 1; k < C.length; k++) {
        const P = r.g.slice(C[k - 1], C[k] + 1);
        let l = 0;
        const S = P.map((p, i) => (i ? (l += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])) : 0));
        if (l < 2 || E.some((p, i) => !auto[i] && P.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 12))) continue;
        const e = { P, S, l, sens: r.sens, w: r.w, v: r.t === 'residential' ? 8 : 12.5, a: cle(P[0]), b: cle(P[P.length - 1]) };
        for (const n of [e.a, e.b]) { if (!noeuds.has(n)) noeuds.set(n, []); noeuds.get(n).push(e); }
      }
    }
    // point de rue le plus proche : [x, z, cap, largeur]
    function rueProche(x, z, max, circulee = false) {
      let m = max, o = null;
      for (const r of rues) if (r.t !== 'service' && !(circulee && r.t === 'pedestrian')) for (let i = 1; i < r.g.length; i++) {
        const a = r.g[i - 1], b = r.g[i], X = b[0] - a[0], Z = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z || 1)));
        const px = a[0] + X * t, pz = a[1] + Z * t, e = Math.hypot(px - x, pz - z);
        if (e < m) { m = e; o = [px, pz, Math.atan2(-Z, X), r.w]; }
      }
      return o;
    }


    // --- Parvis pavé entre le bâtiment voyageurs et la rue
    if (st.bat) {
      const { x, z, w, d, ang } = st.bat;
      const R = rueProche(x, z, 75, true);
      if (R) {
        const f = face(x, z, w, d, ang, R), k = Math.min(48, (R[0] - f.fx) * f.nx + (R[1] - f.fz) * f.nz);
        const n = Math.ceil(f.l / 6), m = Math.ceil(k / 6);
        const P = (i, j) => [f.fx - f.nz * f.l * (i / n - 0.5) + (f.nx * k * j) / m, f.fz + f.nx * f.l * (i / n - 0.5) + (f.nz * k * j) / m];
        if (k > 3 && f.v > 0.3) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = P(i + 0.5, j + 0.5); if (!pris(...c, 2)) { trot.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), H.trottoir - 0.02); note(...c); } }
      }
    }

    // --- Trottoir entre la rue et les façades proches
    for (let i = 0; i < B.length; i += 8) {
      if (Math.abs(B[i] - st.u) > 380) continue;
      const [bx, bz, w, d, an] = [B[i + 1], B[i + 2], B[i + 3], B[i + 4], B[i + 5]];
      const R = rueProche(bx, bz, 8 + Math.max(w, d) / 2 + 6);
      if (!R) continue;
      const f = face(bx, bz, w, d, an, R);
      const recul = (R[0] - f.fx) * f.nx + (R[1] - f.fz) * f.nz;
      if (f.v < 0.8 || recul < 1 || recul > 11.5) continue;
      const bout = (s, k) => [f.fx - f.nz * s * (f.l / 2 + 0.3) + f.nx * k, f.fz + f.nx * s * (f.l / 2 + 0.3) + f.nz * k];
      const k = recul - R[3] / 2 + 0.2;
      if (k > 0.5 && ![-1, 1].some((s) => pris(...bout(s, k), 1) || pris(...bout(s, 0), 1))) trot.quad(bout(-1, -0.2), bout(1, -0.2), bout(1, k), bout(-1, k), H.trottoir - 0.01);
    }

    // --- Passages piétons, « cédez le passage », feux
    for (let i = 0; i < D.zebres.length; i += 4) {
      const [x, z] = W(D.zebres[i], D.zebres[i + 1]);
      if (pris(x, z, 3)) continue;
      const P = repere(x, z, cap(D.zebres[i + 2])), w = D.zebres[i + 3] / 20;
      for (let b = -w + 0.4; b < w - 0.3; b += 1) marq.quad(P(-1.6, b), P(1.6, b), P(1.6, b + 0.5), P(-1.6, b + 0.5), H.marque);
    }
    for (let i = 0; i < D.cedez.length; i += 4) {
      const [x, z] = W(D.cedez[i], D.cedez[i + 1]);
      if (pris(x, z, 3)) continue;
      const P = repere(x, z, cap(D.cedez[i + 2])), w = D.cedez[i + 3] / 20;
      for (let b = 0.4; b < w - 0.3; b += 0.75) marq.tri(P(0, b), P(0, b + 0.5), P(-0.65, b + 0.25), H.marque);
    }
    for (let i = 0; i < D.feux.length; i += 4) {
      const [x, z] = W(D.feux[i], D.feux[i + 1]);
      const c = cap(D.feux[i + 2]), P = repere(x, z, c), w = D.feux[i + 3] / 20 + 0.7;
      for (const s of [1, -1]) {
        const p = P(-2.5 * s, w * s);
        if (pris(...p, 1)) continue;
        const a = c + (s > 0 ? Math.PI : 0); // x local vers les voitures qui arrivent
        add(G.feu, ...p, a);
        feux.push([...p, a]);
      }
    }

    // --- Parkings : sol, emplacements, voitures
    for (const p of D.parkings) {
      const P = suite(p);
      if (P.filter(([x, z]) => pris(x, z, -0.3)).length > P.length / 3) continue;
      park.poly(P, H.parking);
      for (const [x, z] of P) note(x, z);
    }
    for (let i = 0; i < D.cases.length; i += 5) {
      const [x, z] = W(D.cases[i], D.cases[i + 1]);
      const c = cap(D.cases[i + 2]), l = D.cases[i + 3] / 20, w = D.cases[i + 4] / 20;
      if (pris(x, z, l * 0.8) || surBat(x, z, 3) || haut(x, z) > sol.hauteur(x, z) + 0.3) continue;
      note(x, z);
      const P = repere(x, z, c);
      park.quad(P(-l, -w), P(l, -w), P(l, w), P(-l, w), H.parking + 0.005);
      for (const s of [-1, 1]) marq.quad(P(-l, w * s - 0.05), P(l, w * s - 0.05), P(l, w * s + 0.05), P(-l, w * s + 0.05), H.marque - 0.01);
      if (rnd() < 0.68) garees.push([x + (rnd() - 0.5) * 0.3, z + (rnd() - 0.5) * 0.3, c + (rnd() < 0.5 ? Math.PI : 0) + (rnd() - 0.5) * 0.05, rnd(), rnd()]);
    }

    // --- Mobilier de rue
    for (let i = 0; i < D.lampes.length; i += 2) {
      const [x, z] = W(D.lampes[i], D.lampes[i + 1]);
      const d = rueProche(x, z, 25);
      if (!pris(x, z, 1)) add(G.lampe, x, z, d ? Math.atan2(-(d[1] - z), d[0] - x) : 0);
    }
    for (let i = 0; i < D.bancs.length; i += 2) {
      const [x, z] = W(D.bancs[i], D.bancs[i + 1]);
      const d = rueProche(x, z, 25);
      if (!pris(x, z, 1)) add(G.banc, x, z, d ? d[2] : 0);
    }
    for (let i = 0; i < D.bus.length; i += 3) {
      const [x, z] = W(D.bus[i], D.bus[i + 1]);
      const d = rueProche(x, z, 14);
      if (!d || pris(x, z, 1.5) || surBat(x, z, 7)) continue;
      const k = Math.hypot(x - d[0], z - d[1]);
      const n = k > 0.3 ? [(x - d[0]) / k, (z - d[1]) / k] : [Math.sin(d[2]), Math.cos(d[2])];
      const e = Math.max(d[3] / 2 + 1.1, k), X = d[0] + n[0] * e, Z = d[1] + n[1] * e;
      add(G.bus, X, Z, d[2]);
      if (D.bus[i + 2]) add(G.abri, X + n[0] * 1.2 + Math.cos(d[2]) * 3, Z + n[1] * 1.2 - Math.sin(d[2]) * 3, Math.atan2(-n[0], -n[1]));
    }
    for (const [t, ...p] of D.haies) {
      const P = suite(p);
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n = Math.max(1, Math.ceil(d / 6)), c = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        for (let k = 0; k < n; k++) {
          const s = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * s, z = a[1] + (b[1] - a[1]) * s;
          if (!pris(x, z, 1.5) && !surBat(x, z, 2)) add(HAIE(t, d / n + 0.1, rnd()), x, z, c);
        }
      }
    }
    for (let i = 0; i < D.arbres.length; i += 2) {
      const [x, z] = W(D.arbres[i], D.arbres[i + 1]);
      if (!pris(x, z, 3) && !surBat(x, z, 2) && haut(x, z) < sol.hauteur(x, z) + 0.3) arbres.push(x, z);
    }

    // --- Vélos
    for (const [a, b, an, lg, nb, couvert] of D.velos) {
      const [x, z] = W(a, b);
      if (surBat(x, z, 1) || pris(x, z, 1.4)) continue;
      const F = {};
      track.locate(x, z, L);
      track.frame(L.u, F);
      const c = an === 999 ? Math.atan2(-F.fz, F.fx) : cap(an);
      const long = Math.max(lg / 10, Math.min(24, nb * 0.42)), n = Math.min(Math.floor(long / 0.8), Math.ceil(nb / 2));
      const P = repere(x, z, c);
      note(x, z, 6);
      for (let i = 0; i < n; i++) {
        const t = -long / 2 + (i + 0.5) * (long / n);
        add(G.arceau, ...P(t, 0), c + Math.PI / 2);
        for (const s of [-0.16, 0.16]) if (rnd() < 0.62) velos.push([...P(t + s, 0), c + Math.PI / 2 + (rnd() < 0.5 ? Math.PI : 0), rnd()]);
      }
      if (couvert) add(merge([box(long + 0.6, 0.08, 2.6, 0, 2.5, 0, '#59656c', 0.06), ...[-1, 0, 1].map((k) => box(0.09, 2.5, 0.09, (k * long) / 2, 1.25, 1, '#3f474d')), box(long, 1.5, 0.03, 0, 1.3, 1.05, '#a9bcc4')]), x, z, c);
    }

    // --- Commerces : vitrine et enseigne sur la façade réelle, côté rue (32 au plus, les plus proches de la voie)
    const liste = D.magasins.map(([a, b, nom, type], i) => { const [x, z] = W(a, b); track.locate(x, z, L); return { x, z, u: L.u, l: L.lat, nom, type, i }; })
      .filter((s) => !surBat(s.x, s.z, 4)).sort((a, b) => Math.abs(a.l) - Math.abs(b.l)).slice(0, 32);
    const signes = [];
    const pris2 = new Map();
    let toile = null;
    liste.forEach((s, k) => {
      const face = facade(s, rueProche(s.x, s.z, 60), pris2);
      if (!face) return;
      toile ||= Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 });
      const v = vitrine({ toile, k, nom: s.nom, type: s.type, couleurs: teintes(s.nom, s.type, s.i), larg: face.larg, haut: face.haut, grand: face.grand });
      const m = new THREE.Matrix4().compose(new THREE.Vector3(face.x, face.y, face.z), new THREE.Quaternion().setFromAxisAngle(UP, face.cap), UN);
      for (const e of v.pieces) objets.push(e.applyMatrix4(m));
      signes.push(v.signe.applyMatrix4(m));
      s.pose = [face.x, face.y, face.z];
    });
    if (signes.length) {
      const t = new THREE.CanvasTexture(toile);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      g.add(new THREE.Mesh(merge(signes), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })));
    }
    for (const [nappe, m] of [[trot, M.trottoir], [park, M.parking], [rue, M.rue], [marq, M.marque], [dur, beton], [talus, talusM]]) { const o = nappe.maille(m); if (o) g.add(o); }
    if (objets.length) {
      const o = new THREE.Mesh(merge(objets), M.objets);
      o.castShadow = !low;
      o.receiveShadow = true;
      g.add(o);
    }
    g.visible = false;
    scene.add(g);
    // les plus proches de la voie d'abord (le nombre d'instances est limité)
    for (const l of [garees, velos]) {
      const d = new Map(l.map((a) => { track.locate(a[0], a[1], L); return [a, Math.abs(L.lat)]; }));
      l.sort((a, b) => d.get(a) - d.get(b));
    }
    groupes.push({ g, si, u: st.u, nom: st.name, garees, velos, cases, arbres, noeuds, haut: leves.length ? haut : null, aretes: [...new Set([...noeuds.values()].flat())], magasins: liste.filter((s) => s.pose), feux });
  }

  // Face d'un bâtiment tournée vers le point de rue R
  function face(bx, bz, w, d, an, R) {
    const c = Math.cos(an), n = Math.sin(an);
    let best = null;
    for (const [nx, nz, h, l] of [[c, n, w / 2, d], [-c, -n, w / 2, d], [-n, c, d / 2, w], [n, -c, d / 2, w]]) {
      const fx = bx + nx * h, fz = bz + nz * h;
      const v = ((R[0] - fx) * nx + (R[1] - fz) * nz) / (Math.hypot(R[0] - fx, R[1] - fz) || 1);
      if (!best || v > best.v) best = { v, nx, nz, fx, fz, l };
    }
    return best;
  }
  // Façade du bâtiment qui contient le commerce, tournée vers la rue R : centre, cap, largeur libre
  const mm = [0, 0];
  function facade(s, R, deja) {
    let m = 10, j = -1;
    for (let i = 0; i < B.length; i += 8) {
      if (Math.abs(B[i] - s.u) > 60) continue;
      const c = Math.cos(B[i + 5]), n = Math.sin(B[i + 5]), dx = s.x - B[i + 1], dz = s.z - B[i + 2];
      const e = Math.max(Math.abs(dx * c + dz * n) - B[i + 3] / 2, Math.abs(-dx * n + dz * c) - B[i + 4] / 2);
      if (e < m) { m = e; j = i; }
    }
    if (j < 0 || !R) return null;
    const [bx, bz, w, d, an, haut] = [B[j + 1], B[j + 2], B[j + 3], B[j + 4], B[j + 5], B[j + 6]];
    const best = face(bx, bz, w, d, an, R);

    const grand = s.type === 'supermarket' || s.type === 'department_store';
    const tx = -best.nz, tz = best.nx, larg = Math.min(grand ? 16 : 6.4, best.l - 0.5);
    if (larg < 2.2) return null;
    const lim = Math.max(0, best.l / 2 - larg / 2 - 0.2);
    const t0 = Math.max(-lim, Math.min(lim, (s.x - best.fx) * tx + (s.z - best.fz) * tz));
    const id = `${j}:${best.nx.toFixed(2)}`;
    const autres = deja.get(id) || [];
    const t = [0, larg + 0.3, -larg - 0.3].map((o) => t0 + o).find((v) => Math.abs(v) <= lim + 0.01 && autres.every((q) => Math.abs(q[0] - v) > (q[1] + larg) / 2));
    const x = best.fx + tx * t, z = best.fz + tz * t;
    if (t === undefined || pris(x, z, 0.5)) return null;
    autres.push([t, larg]);
    deja.set(id, autres);
    sol.sous(bx, bz, w, d, an, mm);
    return { x, z, y: plancher(mm), cap: Math.atan2(best.nx, best.nz), larg, haut, grand };
  }
  // passages à niveau tout près des gares : la vraie rue franchit les rails
  const passages = line.crossings.filter((u) => !line.quais.some((q) => u > q.pts[0][0] - 4 && u < q.pts[q.pts.length - 1][0] + 4));
  line.stations.forEach(construire);
  // vrais ponts routiers du reste de la ligne : dessinés par decor.js
  for (const [la, lo] of data.ponts || []) {
    const e = (lo - O.lon) * KX - O.e, n = (la - O.lat) * 110540 - O.n;
    track.locate(e * fn - n * fe, -(e * fe + n * fn), L);
    if (Math.abs(L.lat) < 25 && ![...reel.faits, ...reel.ponts].some((u) => Math.abs(u - L.u) < 45)) reel.ponts.push(L.u);
  }
  decor.reels({ routes: [...new Set(reel.routes)], ponts: reel.ponts, faits: reel.faits });

  // ---------- Voitures et vélos en instances ----------
  const couleur = new THREE.Color();
  const MAXG = low ? 60 : 190, MAXR = low ? 5 : 16, MAXV = low ? 24 : 110;
  const inst = (geo, n) => {
    const m = new THREE.InstancedMesh(geo, M.voiture, n);
    m.frustumCulled = false;
    m.count = 0;
    m.visible = false;
    m.receiveShadow = true;
    m.setColorAt(0, couleur.set('#fff'));
    scene.add(m);
    return m;
  };
  const geos = MODELES.map(voiture);
  const fixes = geos.map((g) => inst(g, MAXG));
  const mobiles = geos.map((g) => inst(g, MAXR));
  const bicy = inst(velo(), MAXV);
  const lampeFeu = new THREE.InstancedMesh(new THREE.CircleGeometry(0.1, 10).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial(), 40);
  lampeFeu.frustumCulled = false;
  lampeFeu.count = 0;
  lampeFeu.setColorAt(0, couleur);
  scene.add(lampeFeu);
  const poser = (m, x, y, z, c, h) => {
    if (m.count >= m.instanceMatrix.count) return;
    m.setMatrixAt(m.count, pose(x, y, z, c));
    m.setColorAt(m.count++, couleur.set(h));
  };
  const fini = (m) => { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; };
  const VELOS = ['#2b3a55', '#7b1f22', '#202225', '#3f6b4a', '#c9c9c4', '#b8862b'];
  const MELANGE = [0, 0, 1, 1, 2, 2, 3];
  const roule = [];
  let alea = graine(5);
  const un = (l) => l[Math.floor(alea() * l.length)];

  function ouvrir(G0) {
    for (const m of [...fixes, ...mobiles, bicy, lampeFeu]) { m.count = 0; m.visible = false; }
    roule.length = 0;
    if (!G0) return;
    G0.garees.slice(0, MAXG).forEach(([x, z, c, a, b]) => poser(fixes[MELANGE[Math.floor(a * 7)]], x, sol.hauteur(x, z) + H.parking, z, c, COULEURS[Math.floor(b * COULEURS.length)]));
    for (const [x, z, c, a] of G0.velos) poser(bicy, x, sol.hauteur(x, z) + 0.06, z, c, VELOS[Math.floor(a * 6)]);
    for (const m of [...fixes, bicy]) fini(m);
    alea = graine(40 + G0.si);
    const nb = Math.min(MAXR, Math.floor(G0.aretes.reduce((s, e) => s + e.l, 0) / 130));
    for (let i = 0; i < nb; i++) { const e = un(G0.aretes); roule.push({ e, dir: e.sens || (alea() < 0.5 ? 1 : -1), s: alea() * e.l, v: 5, m: un(MELANGE), c: un(COULEURS), cap: null, x: 0, z: 0, bloque: 0 }); }
  }
  // tronçon suivant au croisement ; sans issue, la voiture repart ailleurs
  function suivant(v, G0) {
    const n = v.dir > 0 ? v.e.b : v.e.a;
    const choix = G0.noeuds.get(n).filter((e) => e !== v.e && (!e.sens || (e.sens > 0 ? e.a === n : e.b === n)));
    const trop = v.s - v.e.l;
    if (choix.length) { v.e = un(choix); v.dir = v.e.a === n ? 1 : -1; v.s = Math.min(trop, v.e.l - 0.1); } else { v.e = un(G0.aretes); v.dir = v.e.sens || 1; v.s = 0; v.cap = null; v.v = 5; }
  }
  const P0 = [0, 0, 0];
  function point(e, s, o) {
    let i = 1;
    while (i < e.S.length - 1 && e.S[i] < s) i++;
    const t = Math.max(0, Math.min(1, (s - e.S[i - 1]) / (e.S[i] - e.S[i - 1] || 1)));
    const a = e.P[i - 1], b = e.P[i];
    o[0] = a[0] + (b[0] - a[0]) * t;
    o[1] = a[1] + (b[1] - a[1]) * t;
    o[2] = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  }
  let temps = 0;
  function circuler(dt, G0) {
    temps += dt;
    for (const m of mobiles) m.count = 0;
    for (const v of roule) {
      // ralentit avant un croisement et derrière une autre voiture
      const reste = v.e.l - v.s;
      let cible = reste < 22 ? Math.min(v.e.v, 3.5 + reste * 0.28) : v.e.v;
      if (v.cap !== null) for (const w of roule) {
        if (w === v || w.cap === null) continue;
        const dx = w.x - v.x, dz = w.z - v.z;
        const a = dx * Math.cos(v.cap) - dz * Math.sin(v.cap), b = Math.abs(dx * Math.sin(v.cap) + dz * Math.cos(v.cap));
        if (a > 0 && a < 14 && b < 1.7) cible = Math.min(cible, Math.max(0, (a - 6.5) * 1.2));
      }
      v.bloque = cible < 0.4 ? v.bloque + dt : 0;
      if (v.bloque > 6) cible = 2; // dénoue un face à face
      v.v += Math.max(-5 * dt, Math.min(2 * dt, cible - v.v));
      v.s += v.v * dt;
      if (v.s >= v.e.l) suivant(v, G0);
      point(v.e, v.dir > 0 ? v.s : v.e.l - v.s, P0);
      const c = P0[2] + (v.dir > 0 ? 0 : Math.PI);
      const o = v.e.sens ? 0 : Math.min(1.7, v.e.w / 4); // circulation à droite
      const tx = P0[0] + Math.sin(c) * o, tz = P0[1] + Math.cos(c) * o;
      if (v.cap === null) { v.cap = c; v.x = tx; v.z = tz; } else {
        let d = (c - v.cap) % 6.28319;
        if (d > Math.PI) d -= 6.28319;
        if (d < -Math.PI) d += 6.28319;
        v.cap += d * Math.min(1, dt * 5);
        v.x += (tx - v.x) * Math.min(1, dt * 7);
        v.z += (tz - v.z) * Math.min(1, dt * 7);
      }
      poser(mobiles[v.m], v.x, (G0.haut || sol.hauteur)(v.x, v.z) + H.rue, v.z, v.cap, v.c);
    }
    for (const m of mobiles) fini(m);
    // feux : vert, orange, rouge (les deux sens ensemble)
    const k = temps % 40;
    const n = k < 18 ? 2 : k < 21 ? 1 : 0;
    lampeFeu.count = 0;
    for (const [x, z, a] of G0.feux) poser(lampeFeu, x + Math.cos(a) * 0.17, (G0.haut || sol.hauteur)(x, z) + 3.03 - n * 0.28, z - Math.sin(a) * 0.17, a, ['#ff3322', '#ffb020', '#2bea6a'][n]);
    fini(lampeFeu);
  }

  let actif = null;
  function update(dt, camU, portee = 900) {
    let G0 = null;
    for (const g of groupes) { g.g.visible = camU > g.u - portee - 200 && camU < g.u + 420; if (g.g.visible) G0 = g; }
    if (G0 !== actif) { actif = G0; ouvrir(G0); }
    if (G0) circuler(Math.min(dt, 0.1), G0);
  }
  const occupe = (x, z) => !!actif && actif.cases.has(`${Math.round(x / 4)},${Math.round(z / 4)}`);
  return { update, occupe, groupes, arbres: () => (actif ? actif.arbres : []), roule };
}
