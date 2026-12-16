// Gares et abords : coupes en travers des voies, quais calés sur les rails, caténaire, bâtiments hors du gabarit.
const hyp = Math.hypot;
export const BORD = 1.66; // bord du quai à l'axe de la voie (m)

// ---------- Coupe : toutes les voies rencontrées à l'abscisse u de notre voie ----------
export function decouper(net, locate) {
  const idx = new Map(); const CAS = 10;
  for (const v of net.voies) {
    v.ul = v.g.map(([x, z]) => locate(x, z));
    for (let i = 1; i < v.ul.length; i++) {
      const a = v.ul[i - 1].u, b = v.ul[i].u; if (Math.abs(a - b) < 1e-4 || Math.abs(a - b) > 60) continue;
      for (let k = Math.floor(Math.min(a, b) / CAS); k <= Math.floor(Math.max(a, b) / CAS); k++) { if (!idx.has(k)) idx.set(k, []); idx.get(k).push([v, i]); }
    }
  }
  return (u) => {
    const out = [];
    for (const [v, i] of idx.get(Math.floor(u / CAS)) || []) {
      const a = v.ul[i - 1], b = v.ul[i]; const t = (u - a.u) / (b.u - a.u); if (t < 0 || t >= 1) continue;
      out.push({ v, lat: a.lat + (b.lat - a.lat) * t, s: v.cum[i - 1] + (v.cum[i] - v.cum[i - 1]) * t });
    }
    return out.sort((p, q) => p.lat - q.lat);
  };
}

// ---------- Quais : bandes le long de nos voies, bords calés à 1,66 m des rails voisins ----------
export function quaisDepuisPolygones(polys, locate, frame, coupe) {
  const quais = []; const PAS = 4;
  for (const p of polys) {
    const ul = [];
    for (let i = 1; i < p.poly.length; i++) { // arêtes densifiées puis passées en (u, latéral)
      const [x1, z1] = p.poly[i - 1], [x2, z2] = p.poly[i]; const n = Math.max(1, Math.ceil(hyp(x2 - x1, z2 - z1) / 4));
      for (let k = 0; k < n; k++) ul.push(locate(x1 + ((x2 - x1) * k) / n, z1 + ((z2 - z1) * k) / n));
    }
    ul.push(ul[0]);
    const um = Math.min(...ul.map((q) => q.u)), uM = Math.max(...ul.map((q) => q.u)); if (uM - um < 20) continue;
    let pts = [];
    for (let u = Math.ceil(um) + 0.5; u < uM; u += PAS) {
      let a = 1e9, b = -1e9;
      for (let i = 1; i < ul.length; i++) { const q = ul[i - 1], r = ul[i]; if ((q.u > u) === (r.u > u)) continue; const l = q.lat + ((u - q.u) / (r.u - q.u)) * (r.lat - q.lat); a = Math.min(a, l); b = Math.max(b, l); }
      if (b - a < 1) continue;
      const m = (a + b) / 2; let va = null, vb = null;
      for (const t of coupe(u)) {
        const loin = t.v.nom === 'nous' || t.v.nom === 'autre' ? 4.2 : 3.1;
        if (t.lat < m && t.lat > a - loin && (!va || t.lat > va.lat)) va = t;
        if (t.lat >= m && t.lat < b + loin && (!vb || t.lat < vb.lat)) vb = t;
      }
      pts.push({ u, a, b, va, vb });
    }
    if (pts.length < 6) continue;
    // une voie n'est bordée que si elle l'est sur au moins la moitié du quai
    const maj = (k) => pts.filter((q) => q[k]).length > pts.length * 0.5;
    const A = maj('va'), B = maj('vb');
    for (const q of pts) { if (q.va) q.a = A ? q.va.lat + BORD : Math.max(q.a, q.va.lat + BORD); if (q.vb) q.b = B ? q.vb.lat - BORD : Math.min(q.b, q.vb.lat - BORD); }
    const lisse = (k, kv, s) => {
      const v = pts.map((q) => q[k]);
      pts.forEach((q, i) => { if (q[kv] && (kv === 'va' ? A : B)) return; let t = 0, n = 0; for (let j = Math.max(0, i - 2); j <= Math.min(pts.length - 1, i + 2); j++) { t += v[j]; n++; } q[k] = t / n; });
      for (const q of pts) for (const t of coupe(q.u)) { if (s < 0 && t.lat < (q.a + q.b) / 2) q.a = Math.max(q.a, t.lat + BORD); if (s > 0 && t.lat > (q.a + q.b) / 2) q.b = Math.min(q.b, t.lat - BORD); }
    };
    lisse('a', 'va', -1); lisse('b', 'vb', 1);
    pts = pts.filter((q) => q.b - q.a >= 1.9); if (pts.length < 6) continue;
    const voisin = (k) => { const n = {}; for (const q of pts) if (q[k]) n[q[k].v.nom] = (n[q[k].v.nom] || 0) + 1; return Object.entries(n).sort((x, y) => y[1] - x[1])[0]?.[0] || null; };
    quais.push({ ref: p.ref, gare: null, u0: pts[0].u, u1: pts[pts.length - 1].u, bords: [A ? 1 : 0, B ? 1 : 0], voisins: [A ? voisin('va') : null, B ? voisin('vb') : null], pts: pts.map((q) => [q.u, q.a, q.b]) });
  }
  // deux quais qui se chevauchent : on garde le plus large au même endroit
  for (const q of quais) for (const r of quais) { if (q === r || q.mort || r.mort) continue; const m = (r.pts[r.pts.length >> 1]); const t = latQuai(q, m[0]); if (t && m[1] < t[1] && m[2] > t[0] && q.pts.length >= r.pts.length) r.mort = true; }
  return quais.filter((q) => !q.mort).sort((a, b) => a.u0 - b.u0);
}
export function latQuai(q, u) {
  const P = q.pts; if (u < P[0][0] || u > P[P.length - 1][0]) return null;
  let i = 1; while (i < P.length - 1 && P[i][0] < u) i++;
  const t = (u - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return [P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, P[i - 1][2] + (P[i][2] - P[i - 1][2]) * t];
}

// ---------- Caténaire : mâts hors des voies et des bords de quai, portiques dans les gares ----------
export function catenaire({ frame, coupe, quais, LEN, pas = 55, hauteur, degage }) {
  const mats = [], poutres = [], pendules = []; let serres = 0;
  for (let k = 1; k * pas < LEN; k++) {
    const u = k * pas; const T = coupe(u).filter((t) => Math.abs(t.lat) < 75); const F = frame(u); const yaw = Math.atan2(-F.fx, -F.fz);
    const Q = quais.map((q) => latQuai(q, u)).filter(Boolean);
    const libre = (l) => T.every((t) => Math.abs(t.lat - l) > 2.35) && Q.every(([a, b]) => l < a - 0.2 || l > b + 0.2 || (l > a + 1.4 && l < b - 1.4));
    const vraiLibre = (l) => libre(l) && degage(F.x + F.rx * l, F.z + F.rz * l); // distance vraie, même aux voies en biais
    const pos = (l) => [F.x + F.rx * l, F.z + F.rz * l];
    const E = T.filter((t) => t.v.elec); const groupes = [];
    for (const t of E) { const g = groupes[groupes.length - 1]; if (g && t.lat - g[g.length - 1].lat < 15 && t.lat - g[0].lat < 32) g.push(t); else groupes.push([t]); }
    for (const g of groupes) {
      const l0 = g[0].lat, l1 = g[g.length - 1].lat; const y = hauteur(u, (l0 + l1) / 2);
      const cherche = (d, s) => { for (let e = 2.9; e < 7.5; e += 0.15) if (vraiLibre(d + s * e)) return d + s * e; return null; };
      let a = cherche(l0, -1), b = cherche(l1, 1); const M = [];
      if (l1 - l0 < 7) { // une ou deux voies : un seul mât, du côté libre le plus proche (à gauche par défaut)
        if (a == null && b == null) { serres++; continue; }
        if (a != null && (b == null || l0 - a <= b - l1 + 0.3)) { M.push(a); b = l1 + 0.9; } else { M.push(b); a = l0 - 0.9; }
      } else {
        if (a == null) a = l0 - 0.9; else M.push(a);
        if (b == null) b = l1 + 0.9; else M.push(b);
        if (b - a > 24 || M.length < 2) { const m = (a + b) / 2; for (let e = 0; e < (b - a) * 0.4; e += 0.2) { const l = [m + e, m - e].find((x) => vraiLibre(x)); if (l != null) { M.push(l); break; } } }
        if (!M.length) { serres++; continue; }
      }
      for (const l of M) { const [x, z] = pos(l); mats.push(u, x, y, z, yaw, l); }
      const [x, z] = pos((a + b) / 2); poutres.push(u, x, y, z, yaw, b - a);
      for (const t of g) { const st = (k % 2 ? 0.2 : -0.2) - 0.1; const [px, pz] = pos(t.lat + st); pendules.push(u, px, y, pz, yaw, 0); }
    }
  }
  return { mats, poutres, pendules, serres };
}

// ---------- Bâtiments : jamais sur les voies ni les quais ----------
// distance d'un rectangle (x, z, w, d, ang) à un point
export const distRect = (b, x, z) => { const c = Math.cos(b.ang), s = Math.sin(b.ang); const dx = x - b.x, dz = z - b.z; const a = Math.abs(dx * c + dz * s) - b.w / 2, e = Math.abs(-dx * s + dz * c) - b.d / 2; return a < 0 && e < 0 ? Math.max(a, e) : hyp(Math.max(a, 0), Math.max(e, 0)); };
export function semis(net, quais, frame) { // points des voies (tous les 1,5 m) et des quais, rangés par cases de 30 m
  const G = new Map(); const met = (x, z, m) => { const k = Math.floor(x / 30) + ',' + Math.floor(z / 30); if (!G.has(k)) G.set(k, []); G.get(k).push([x, z, m]); };
  for (const v of net.voies) for (let i = 1; i < v.g.length; i++) { const [a, b] = [v.g[i - 1], v.g[i]]; const n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 1.5)); for (let k = 0; k < n; k++) met(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 4); }
  for (const q of quais) for (let j = 1; j < q.pts.length; j++) for (let t = 0, m = Math.max(1, Math.ceil((q.pts[j][0] - q.pts[j - 1][0]) / 1.5)); t <= m; t++) { const [u, a, b] = [0, 1, 2].map((e) => q.pts[j - 1][e] + ((q.pts[j][e] - q.pts[j - 1][e]) * t) / m); const F = frame(u); for (let l = a; l <= b + 0.01; l += Math.max(0.5, (b - a) / Math.ceil((b - a) / 2))) met(F.x + F.rx * l, F.z + F.rz * l, 0.6); }
  return G;
}
export function genants(G, b, plus = 0) { const r = hyp(b.w, b.d) / 2 + 5; const out = []; for (let i = Math.floor((b.x - r) / 30); i <= Math.floor((b.x + r) / 30); i++) for (let j = Math.floor((b.z - r) / 30); j <= Math.floor((b.z + r) / 30); j++) for (const p of G.get(i + ',' + j) || []) if (distRect(b, p[0], p[1]) < p[2] + plus) out.push(p); return out; }
export function batimentsLibres(liste, G) {
  const out = []; const n = { supprimes: 0, reduits: 0 };
  for (const b of liste) {
    let g = genants(G, b); if (!g.length) { out.push(b); continue; }
    // on recule la façade fautive (40 % de la largeur au plus), sinon on enlève le bâtiment
    let mieux = null;
    for (const [axe, s] of [['w', 1], ['w', -1], ['d', 1], ['d', -1]]) for (let k = 0.05; k <= 0.4; k += 0.05) {
      const c = Math.cos(b.ang), sn = Math.sin(b.ang); const e = b[axe] * k; const dx = axe === 'w' ? c : -sn, dz = axe === 'w' ? sn : c;
      const n2 = { ...b, [axe]: b[axe] - e, x: b.x - (dx * s * e) / 2, z: b.z - (dz * s * e) / 2 };
      if (n2[axe] < 3) break; if (!genants(G, n2).length) { if (!mieux || k < mieux.k) mieux = { k, n2 }; break; }
    }
    if (mieux) { out.push(mieux.n2); n.reduits++; } else n.supprimes++;
  }
  return { liste: out, n };
}
