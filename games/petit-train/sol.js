// Sol : relief réel sur une trame fixe de 25 m, aplani autour de toutes les voies, des quais et des gares.
// Le maillage du terrain, les maisons, les arbres et les routes lisent la même surface : rien ne flotte.
// Sans three.js : le script de contrôle (outils/verifier-ligne.mjs) utilise le même code.
export const MAILLE = 25;
const PLAT = 23; // m autour des voies : plateforme plane
const RACCORD = 76; // m : fin du talus

export function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function vnoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y) {
  return vnoise(x, y) * 0.55 + vnoise(x * 2.03, y * 2.03) * 0.28 + vnoise(x * 4.1, y * 4.1) * 0.17;
}
export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Points (x, z, y) qui doivent rester à plat : voies, quais, bâtiments de gare
export function pointsPlats(track, line) {
  const out = [];
  const V = line.arr.voies;
  const I = line.arr.voiesIdx;
  for (let k = 0; k < I.length; k += 3) {
    for (let j = I[k]; j < I[k] + I[k + 1] - 1; j++) {
      const a = j * 5;
      const L = Math.hypot(V[a + 5] - V[a], V[a + 6] - V[a + 1]);
      const n = Math.max(1, Math.ceil(L / 8));
      for (let i = 0; i < n; i++) {
        const t = i / n;
        out.push(V[a] + (V[a + 5] - V[a]) * t, V[a + 1] + (V[a + 6] - V[a + 1]) * t, V[a + 2] + (V[a + 7] - V[a + 2]) * t);
      }
    }
  }
  out.voies = out.length;
  const F = {};
  for (const q of line.quais) for (const [u, l0, l1] of q.pts) {
    track.frame(u, F);
    for (const l of [l0, l1]) out.push(F.x + F.rx * l, F.z + F.rz * l, 0);
  }
  for (const s of line.stations) if (s.bat) {
    const { x, z, w, d, ang } = s.bat;
    for (let i = -2; i <= 2; i++) for (const e of [-0.5, 0.5]) {
      const a = (i / 4) * w;
      const b = e * d;
      out.push(x + Math.cos(ang) * a - Math.sin(ang) * b, z + Math.sin(ang) * a + Math.cos(ang) * b, 0);
    }
  }
  return out;
}

export function createSol(track, line) {
  const T = line.arr.track;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < T.length; i += 2) {
    x0 = Math.min(x0, T[i]); x1 = Math.max(x1, T[i]);
    z0 = Math.min(z0, T[i + 1]); z1 = Math.max(z1, T[i + 1]);
  }
  const ix0 = Math.floor((x0 - 600) / MAILLE);
  const iz0 = Math.floor((z0 - 600) / MAILLE);
  const W = Math.ceil((x1 + 600) / MAILLE) - ix0 + 1;
  const H = Math.ceil((z1 + 600) / MAILLE) - iz0 + 1;
  const dist = new Float32Array(W * H).fill(1e9); // distance au point plat le plus proche
  const distV = new Float32Array(W * H).fill(1e9); // distance à la voie la plus proche (sans les quais)
  const niv = new Float32Array(W * H); // hauteur de ce point
  const P = pointsPlats(track, line);
  const nVoies = P.voies;
  const R = Math.ceil(RACCORD / MAILLE);
  for (let i = 0; i < P.length; i += 3) {
    const cx = Math.round(P[i] / MAILLE);
    const cz = Math.round(P[i + 1] / MAILLE);
    for (let a = cx - R; a <= cx + R; a++) for (let b = cz - R; b <= cz + R; b++) {
      const c = a - ix0;
      const r = b - iz0;
      if (c < 0 || r < 0 || c >= W || r >= H) continue;
      const d = Math.hypot(a * MAILLE - P[i], b * MAILLE - P[i + 1]);
      const k = r * W + c;
      if (i < nVoies && d < distV[k]) distV[k] = d;
      if (d < dist[k]) { dist[k] = d; niv[k] = P[i + 2]; }
    }
  }
  // cases de 16 m pour « quelle distance à la voie la plus proche ? » (arbres, signaux)
  const cases = new Map();
  for (let i = 0; i < P.length; i += 3) {
    const k = Math.floor(P[i] / 16) * 100003 + Math.floor(P[i + 1] / 16);
    let c = cases.get(k);
    if (!c) cases.set(k, (c = []));
    c.push(i);
  }
  function distVoie(x, z) { // exacte jusqu'à 16 m environ, 99 au-delà
    let b = 99;
    const cx = Math.floor(x / 16);
    const cz = Math.floor(z / 16);
    for (let a = cx - 1; a <= cx + 1; a++) for (let e = cz - 1; e <= cz + 1; e++) {
      const c = cases.get(a * 100003 + e);
      if (c) for (const i of c) b = Math.min(b, Math.hypot(P[i] - x, P[i + 1] - z));
    }
    return b;
  }

  const parvis = line.stations.filter((s) => s.bat && s.bat.rue).map((s) => ({ x: s.bat.x, z: s.bat.z, nx: s.bat.rue[0], nz: s.bat.rue[1], p: Math.min(s.bat.w, s.bat.d) / 2 + Math.max(6, s.bat.parvis), l: Math.max(s.bat.w, s.bat.d), pres: s.bat.w > 100 ? 10 : 27 })); // grande gare (Tournai) : la place arrive de plain-pied contre les murs
  const LOC = { u: 0, lat: 0, d: 0 };
  const memo = new Float32Array(W * H).fill(NaN);
  function calcul(x, z, d, y, dv) {
    track.locate(x, z, LOC);
    let h = track.reliefAt(LOC.u, LOC.lat) + (fbm(x * 0.02, z * 0.02) - 0.5) * 1.2;
    const base = y - 0.55;
    h = base + (h - base) * smooth(PLAT, RACCORD, d);
    for (const p of parvis) { // place de la gare : presque au niveau du quai
      const a = (x - p.x) * p.nx + (z - p.z) * p.nz;
      if (a < 0 || a > 130) continue;
      const b = Math.abs((x - p.x) * p.nz - (z - p.z) * p.nx) - p.l / 2 - 12;
      const k = smooth(p.pres, p.pres + 15, dv) * (1 - smooth(12, 75, Math.hypot(Math.max(0, a - p.p), Math.max(0, b))));
      h += (1.22 - h) * k;
    }
    return h;
  }
  // hauteur d'un nœud de la trame (indices entiers)
  function noeud(a, b) {
    const c = a - ix0;
    const r = b - iz0;
    if (c < 0 || r < 0 || c >= W || r >= H) return calcul(a * MAILLE, b * MAILLE, 1e9, 0, 1e9);
    const k = r * W + c;
    if (Number.isNaN(memo[k])) memo[k] = calcul(a * MAILLE, b * MAILLE, dist[k], niv[k], distV[k]);
    return memo[k];
  }
  // hauteur exacte du terrain dessiné (mêmes triangles que PlaneGeometry)
  function hauteur(x, z) {
    const a = Math.floor(x / MAILLE);
    const b = Math.floor(z / MAILLE);
    const fx = x / MAILLE - a;
    const fz = z / MAILLE - b;
    const hb = noeud(a, b + 1);
    const hd = noeud(a + 1, b);
    if (fx + fz < 1) {
      const ha = noeud(a, b);
      return ha + fx * (hd - ha) + fz * (hb - ha);
    }
    const hc = noeud(a + 1, b + 1);
    return hc + (1 - fx) * (hb - hc) + (1 - fz) * (hd - hc);
  }
  // sol sous un rectangle : [min, max], un point tous les 6 m au plus
  function sous(x, z, w, d, ang, out) {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    out[0] = 1e9;
    out[1] = -1e9;
    const nw = Math.max(2, Math.ceil(w / 6));
    const nd = Math.max(2, Math.ceil(d / 6));
    for (let i = 0; i <= nw; i++) for (let j = 0; j <= nd; j++) {
      const a = (i / nw - 0.5) * w;
      const b = (j / nd - 0.5) * d;
      const h = hauteur(x + c * a - s * b, z + s * a + c * b);
      if (h < out[0]) out[0] = h;
      if (h > out[1]) out[1] = h;
    }
    return out;
  }
  return { hauteur, noeud, sous, distVoie };
}

// Hauteur du plancher d'un bâtiment : au point le plus haut du terrain sous lui ; dans une pente, 40 cm plus bas au plus.
// En dessous, un soubassement descend jusqu'au point le plus bas.
export const plancher = (mm) => mm[1] + 0.05 - Math.min(0.4, Math.max(0, mm[1] - mm[0] - 2));
