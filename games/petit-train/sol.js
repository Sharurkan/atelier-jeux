// Sol : relief réel sur une trame fixe (25 m sur tablette ; 2,5 m sur PC, avec le relevé laser de relief.js), aplani autour de toutes les voies, des quais et des gares.
// Le maillage du terrain, les maisons, les arbres et les routes lisent la même surface : rien ne flotte.
// Sans three.js : le script de contrôle (outils/verifier-ligne.mjs) utilise le même code.
export let MAILLE = 25;
let PLAT = 23; // m autour des voies : plateforme plane
let RACCORD = 76; // m : fin du talus
const COTE = 32; // nœuds par carré de mémoire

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

// relief : relevé laser (creerRelief), ou rien : relief SRTM rangé dans ligne.bin
export function createSol(track, line, relief = null) {
  [MAILLE, PLAT, RACCORD] = relief ? [2.5, 12, 42] : [25, 23, 76];
  // carrés de mémoire : distance au point plat le plus proche, à la voie la plus proche, hauteur de ce point, hauteur calculée
  const carres = new Map();
  let der = null, derK = NaN;
  function carre(a, b, creer) {
    const k = Math.floor(a / COTE) * 100003 + Math.floor(b / COTE);
    if (k === derK) return der;
    let c = carres.get(k);
    if (!c) { if (!creer) return null; const n = COTE * COTE; carres.set(k, (c = { dist: new Float32Array(n).fill(1e9), distV: new Float32Array(n).fill(1e9), niv: new Float32Array(n), memo: new Float32Array(n).fill(NaN), cru: relief ? new Float32Array(n).fill(NaN) : null })); }
    derK = k; der = c;
    return c;
  }
  const rang = (a, b) => (b - Math.floor(b / COTE) * COTE) * COTE + a - Math.floor(a / COTE) * COTE;
  const P = pointsPlats(track, line);
  const nVoies = P.voies;
  const R = Math.ceil(RACCORD / MAILLE);
  for (let i = 0; i < P.length; i += 3) {
    const cx = Math.round(P[i] / MAILLE);
    const cz = Math.round(P[i + 1] / MAILLE);
    for (let b = cz - R; b <= cz + R; b++) for (let a = cx - R; a <= cx + R; a++) {
      const dx = a * MAILLE - P[i], dz = b * MAILLE - P[i + 1], d = Math.sqrt(dx * dx + dz * dz);
      const c = carre(a, b, true), k = rang(a, b);
      if (i < nVoies && d < c.distV[k]) c.distV[k] = d;
      if (d < c.dist[k]) { c.dist[k] = d; c.niv[k] = P[i + 2]; }
    }
  }
  // altitude des rails d'après le laser : médiane sur 240 m (ponts et tunnel ne comptent pas), puis moyenne
  const PR = 20, rail = relief && (() => {
    const n = Math.ceil(track.length / PR) + 1, F = {}, O = line.origin, { fe, fn } = line.rot, h = [];
    for (let i = 0; i < n; i++) { track.frame(Math.min(track.length, i * PR), F); h.push(relief.alt(F.x * fn - F.z * fe + O.e, -F.x * fe - F.z * fn + O.n)); }
    const med = h.map((_, i) => { const t = h.slice(Math.max(0, i - 6), i + 7).sort((a, b) => a - b); return t[t.length >> 1]; });
    return Float32Array.from(med, (_, i) => { let t = 0, m = 0; for (let k = Math.max(0, i - 4); k <= Math.min(n - 1, i + 4); k++) { t += med[k]; m++; } return t / m; });
  })();
  const altRail = (u) => { const f = Math.min(rail.length - 1.001, Math.max(0, u / PR)), i = Math.floor(f); return rail[i] + (rail[i + 1] - rail[i]) * (f - i); };
  // hauteur du terrain au-dessus des rails, LOC étant à jour
  function naturel(x, z) {
    if (!relief) return track.reliefAt(LOC.u, LOC.lat) + (fbm(x * 0.02, z * 0.02) - 0.5) * 1.2;
    const { fe, fn } = line.rot;
    return relief.alt(x * fn - z * fe + line.origin.e, -x * fe - z * fn + line.origin.n, LOC.d) - altRail(LOC.u) - 0.3;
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
  // gares : le sol mesuré arrive presque au niveau des quais, qui ne dépassent que de 30 à 50 cm
  const zones = relief ? line.stations.map((s) => { const Q = line.quais.filter((q) => q.gare === s.name); return Q.length ? [Math.min(...Q.map((q) => q.pts[0][0])), Math.max(...Q.map((q) => q.pts[q.pts.length - 1][0]))] : null; }).filter(Boolean) : [];
  const LOC = { u: 0, lat: 0, d: 0 };
  function calcul(x, z, d, y, dv) {
    track.locate(x, z, LOC);
    let h = naturel(x, z);
    const base = y - 0.55;
    h = base + (h - base) * smooth(PLAT, RACCORD, d);
    if (relief && dv > 5.2 && d === dv) h += (vnoise(x * 0.31, z * 0.31) - 0.5) * 0.3 * smooth(5.2, 7, dv); // bord de piste irrégulier, jamais tiré au cordeau
    for (const [u0, u1] of zones) {
      if (LOC.u < u0 - 90 || LOC.u > u1 + 90 || Math.abs(LOC.lat) > 130) continue;
      const k = smooth(4.5, 11, dv) * smooth(u0 - 90, u0 - 5, LOC.u) * (1 - smooth(u1 + 5, u1 + 90, LOC.u)) * (1 - smooth(70, 130, Math.abs(LOC.lat)));
      h += (Math.min(0.85 + Math.max(0, d - 8) * 0.4, Math.max(-0.55 - Math.max(0, d - 6) * 0.4, naturel(x, z) + 0.9)) - h) * k;
    }
    if (!relief) for (const p of parvis) { // place de la gare : presque au niveau du quai
      const a = (x - p.x) * p.nx + (z - p.z) * p.nz;
      if (a < 0 || a > 130) continue;
      const b = Math.abs((x - p.x) * p.nz - (z - p.z) * p.nx) - p.l / 2 - 12;
      const k = smooth(p.pres, p.pres + 15, dv) * (1 - smooth(12, 75, Math.hypot(Math.max(0, a - p.p), Math.max(0, b))));
      h += (0.87 - h) * k;
    }
    return h;
  }
  // aucune arête vive : moyenne pondérée (7 x 7 nœuds)
  function cru(a, b) {
    const c = carre(a, b, true), k = rang(a, b);
    if (Number.isNaN(c.cru[k])) c.cru[k] = calcul(a * MAILLE, b * MAILLE, c.dist[k], c.niv[k], c.distV[k]);
    return c.cru[k];
  }
  const BINO = [1, 6, 15, 20, 15, 6, 1];
  function adoucir(a, b) {
    let t = 0;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) t += cru(a + i, b + j) * BINO[i + 3] * BINO[j + 3];
    return t / 4096;
  }
  // hauteur d'un nœud de la trame (indices entiers) ; garder = false : point lointain, pas mis en mémoire
  function noeud(a, b, garder = true) {
    const c = carre(a, b, garder);
    if (!c) return calcul(a * MAILLE, b * MAILLE, 1e9, 0, 1e9);
    const k = rang(a, b);
    if (Number.isNaN(c.memo[k]) && !garder && relief) return calcul(a * MAILLE, b * MAILLE, c.dist[k], c.niv[k], c.distV[k]); // carré lointain : pas besoin de l'arrondi
    if (Number.isNaN(c.memo[k])) c.memo[k] = relief ? adoucir(a, b) : calcul(a * MAILLE, b * MAILLE, c.dist[k], c.niv[k], c.distV[k]);
    return c.memo[k];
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
  // sol sous un rectangle : [min, max], un point tous les 6 m au plus (2 m avec le relief laser)
  function sous(x, z, w, d, ang, out) {
    const c = Math.cos(ang), s = Math.sin(ang), pas = relief ? 2 : 6;
    out[0] = 1e9;
    out[1] = -1e9;
    const nw = Math.max(2, Math.ceil(w / pas));
    const nd = Math.max(2, Math.ceil(d / pas));
    for (let i = 0; i <= nw; i++) for (let j = 0; j <= nd; j++) {
      const a = (i / nw - 0.5) * w;
      const b = (j / nd - 0.5) * d;
      const h = hauteur(x + c * a - s * b, z + s * a + c * b);
      if (h < out[0]) out[0] = h;
      if (h > out[1]) out[1] = h;
    }
    return out;
  }
  const releve = relief ? (x, z) => { track.locate(x, z, LOC); return naturel(x, z) + 0.9; } : null; // sol mesuré, même repère que les rails
  return { hauteur, noeud, sous, distVoie, releve };
}

// Hauteur du plancher d'un bâtiment : au point le plus haut du terrain sous lui ; dans une pente, 40 cm plus bas au plus.
// En dessous, un soubassement descend jusqu'au point le plus bas.
export const plancher = (mm) => mm[1] + 0.05 - Math.min(0.4, Math.max(0, mm[1] - mm[0] - 2));
