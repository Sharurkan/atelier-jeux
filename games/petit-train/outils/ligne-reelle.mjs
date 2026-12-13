// Convertit les données réelles (OSM + relief SRTM) en fichiers compacts pour le jeu :
//   ../assets/ligne.json (en-tête, gares, limitations, repères)  +  ../assets/ligne.bin (tableaux binaires)
// Usage : node ligne-reelle.mjs     (lit outils/brut/voie.json, bloc*.json, N50E00x.hgt)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { track as T, refine, RET } from './trace.mjs';
import { construireReseau } from './reseau.mjs';
import { decouper, quaisDepuisPolygones, catenaire, batimentsLibres, semis, distRect, genants } from './gares.mjs';

const OUT = new URL('../assets/', import.meta.url);
const { KX, KY, LAT0, LON0 } = T;
const STEP = 5;

// ---------- Relief SRTM ----------
const tiles = {};
for (const lon of [3, 4]) {
  const f = `brut/N50E00${lon}.hgt`;
  if (fs.existsSync(f)) { const b = fs.readFileSync(f); tiles[lon] = { b, n: Math.round(Math.sqrt(b.length / 2)) }; }
}
function dem(lat, lon) {
  const t = tiles[Math.floor(lon)]; if (!t) return 0;
  const n = t.n - 1;
  const fx = (lon - Math.floor(lon)) * n, fy = (51 - lat) * n;
  const x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0;
  const g = (x, y) => { const v = t.b.readInt16BE(2 * (Math.min(n, y) * t.n + Math.min(n, x))); return v < -1000 ? 30 : v; };
  return (g(x0, y0) * (1 - ax) + g(x0 + 1, y0) * ax) * (1 - ay) + (g(x0, y0 + 1) * (1 - ax) + g(x0 + 1, y0 + 1) * ax) * ay;
}

// ---------- Repère du jeu : départ à Mons = (0,0), direction générale Mons -> Tournai = -z ----------
// (sens retour : départ à Tournai, origine du repère à la gare de départ)
const S0 = RET ? T.pts[0] : [0, 0];
const E = [T.pts[T.pts.length - 1][0] - S0[0], T.pts[T.pts.length - 1][1] - S0[1]];
const fe = E[0] / Math.hypot(...E), fn = E[1] / Math.hypot(...E); // avant (est, nord)
const re = fn, rn = -fe; // droite
const toW = (e, n) => { e -= S0[0]; n -= S0[1]; return [e * re + n * rn, -(e * fe + n * fn)]; };
const fromW = (x, z) => [x * re - z * fe + S0[0], x * rn - z * fn + S0[1]]; // -> (est, nord)
const W2LL = (x, z) => { const [e, n] = fromW(x, z); return [LAT0 + n / KY, LON0 + e / KX]; };
const LL2W = (lat, lon) => toW((lon - LON0) * KX, (lat - LAT0) * KY);

// voie en coordonnées monde, rééchantillonnée tous les 5 m (abscisse curviligne exacte)
let P = T.pts.map(([e, n]) => toW(e, n));
function resample(pts, step) {
  const out = [pts[0]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x1, z1] = pts[i - 1], [x2, z2] = pts[i]; const L = Math.hypot(x2 - x1, z2 - z1);
    let t = step - acc;
    while (t <= L) { out.push([x1 + ((x2 - x1) * t) / L, z1 + ((z2 - z1) * t) / L]); t += step; }
    acc = L - (t - step);
  }
  return out;
}
P = resample(P, STEP);
// le tracé commence 600 m avant la 1re gare et finit 800 m après la dernière, sur les vraies voies (trace.mjs) ;
// s'il manque un bout de voie réelle, prolongement droit
let avantReel = 0; for (let i = 1; i <= (refine.avant || 0); i++) { const [a, b] = [T.nodePos.get(T.noeuds[i - 1]), T.nodePos.get(T.noeuds[i])]; avantReel += Math.hypot(a[0] - b[0], a[1] - b[1]); }
const PRE = Math.max(0, Math.round((600 - avantReel) / STEP));
const POST = refine.used ? 0 : 800 / STEP;
{
  const [a, b] = [P[0], P[4]]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (a[0] - b[0]) / d, uz = (a[1] - b[1]) / d; const pre = [];
  for (let k = PRE; k > 0; k--) pre.push([a[0] + ux * k * STEP, a[1] + uz * k * STEP]);
  const [c, e] = [P[P.length - 5], P[P.length - 1]]; const d2 = Math.hypot(e[0] - c[0], e[1] - c[1]);
  const vx = (e[0] - c[0]) / d2, vz = (e[1] - c[1]) / d2; const post = [];
  for (let k = 1; k <= POST; k++) post.push([e[0] + vx * k * STEP, e[1] + vz * k * STEP]);
  P = pre.concat(P, post);
}
const NP = P.length;
const U0 = PRE * STEP + avantReel; // u de la gare de Mons (point de départ OSM)
const frame = (u) => {
  const i = Math.max(0, Math.min(NP - 2, Math.floor(u / STEP))); const t = u / STEP - i;
  const [x1, z1] = P[i], [x2, z2] = P[i + 1]; const L = Math.hypot(x2 - x1, z2 - z1) || 1;
  const fx = (x2 - x1) / L, fz = (z2 - z1) / L;
  return { x: x1 + (x2 - x1) * t, z: z1 + (z2 - z1) * t, fx, fz, rx: -fz, rz: fx };
};
// projection d'un point monde sur la voie -> { u, lat }
const coarse = []; for (let i = 0; i < NP; i += 10) coarse.push(i);
function locate(x, z) {
  let bi = 0, bd = 1e18;
  for (const i of coarse) { const d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  for (let i = Math.max(0, bi - 12); i <= Math.min(NP - 1, bi + 12); i++) { const d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  const i = Math.min(NP - 2, bi); const F = frame(i * STEP);
  const along = (x - F.x) * F.fx + (z - F.z) * F.fz;
  const u = Math.max(0, Math.min((NP - 1) * STEP, i * STEP + along));
  const G = frame(u);
  return { u, lat: (x - G.x) * G.rx + (z - G.z) * G.rz, d: Math.hypot(x - G.x, z - G.z) };
}

// ---------- Profil en long (altitude de la voie, lissée) ----------
const raw = P.map(([x, z]) => dem(...W2LL(x, z)));
const PROF_STEP = 25, NPROF = Math.ceil(((NP - 1) * STEP) / PROF_STEP) + 1;
const prof = new Float32Array(NPROF);
for (let k = 0; k < NPROF; k++) {
  const c = Math.round((k * PROF_STEP) / STEP); const r = 80; // ±400 m
  let s = 0, n = 0; for (let i = c - r; i <= c + r; i++) { if (i >= 0 && i < NP) { s += raw[i]; n++; } }
  prof[k] = s / n;
}
for (let pass = 0; pass < 3; pass++) for (let k = 1; k < NPROF; k++) { // pentes <= 12 ‰
  const m = 0.012 * PROF_STEP; prof[k] = Math.min(prof[k - 1] + m, Math.max(prof[k - 1] - m, prof[k]));
}
const elevAt = (u) => { const f = u / PROF_STEP; const k = Math.max(0, Math.min(NPROF - 2, Math.floor(f))); return prof[k] + (prof[k + 1] - prof[k]) * (f - k); };

// ---------- Grille de relief (u, latéral), relative à la voie ----------
const RG = { du: 20, dl: 20, half: 1600 };
RG.nu = Math.ceil(((NP - 1) * STEP) / RG.du) + 1; RG.nl = (2 * RG.half) / RG.dl + 1;
const relief = new Int16Array(RG.nu * RG.nl);
for (let a = 0; a < RG.nu; a++) {
  const F = frame(a * RG.du); const e0 = elevAt(a * RG.du);
  for (let b = 0; b < RG.nl; b++) {
    const lat = -RG.half + b * RG.dl;
    const h = dem(...W2LL(F.x + F.rx * lat, F.z + F.rz * lat)) - e0;
    relief[a * RG.nl + b] = Math.max(-32000, Math.min(32000, Math.round(h * 10)));
  }
}

// ---------- OSM : décor ----------
const els = new Map();
for (const f of fs.readdirSync('brut').filter((f) => /^bloc\d+\.json$/.test(f))) {
  for (const e of JSON.parse(fs.readFileSync('brut/' + f, 'utf8')).elements) els.set(e.type + e.id, e);
}
console.log('éléments OSM', els.size);
const ways = [...els.values()].filter((e) => e.type === 'way' && e.geometry);
const nodes = [...els.values()].filter((e) => e.type === 'node');
const W = (g) => g.map((p) => LL2W(p.lat, p.lon));

// Gares : nœuds railway=station/halt projetés sur la voie
const NAMES = ['Mons', 'Jemappes', 'Quaregnon', 'Saint-Ghislain', 'Ville-Pommeroeul', 'Harchies', 'Blaton', 'Péruwelz', 'Callenelle', 'Maubray', 'Antoing', 'Tournai'];
if (RET) NAMES.reverse();
const norm = (s) => s.replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const stations = NAMES.map((name) => {
  const c = nodes.filter((n) => n.tags && /station|halt/.test(n.tags.railway || '') && norm(n.tags.name || '').startsWith(norm(name)));
  let best = null;
  for (const n of c) { const L = locate(...LL2W(n.lat, n.lon)); if (Math.abs(L.lat) < 150 && (!best || Math.abs(L.lat) < Math.abs(best.lat))) best = L; }
  return { name, u: best ? Math.round(best.u) : null };
});

// Quais (pour caler le repère d'arrêt au milieu du quai)
for (const st of stations) {
  if (st.u == null) continue;
  let lo = 1e9, hi = -1e9;
  for (const w of ways) {
    if (w.tags.railway !== 'platform' && w.tags.public_transport !== 'platform') continue;
    for (const p of w.geometry) { const L = locate(...LL2W(p.lat, p.lon)); if (Math.abs(L.lat) < 40 && Math.abs(L.u - st.u) < 300) { lo = Math.min(lo, L.u); hi = Math.max(hi, L.u); } }
  }
  if (hi > lo && hi - lo > 60) st.platform = [Math.round(lo), Math.round(hi)];
}

// Limitations réelles (maxspeed OSM), plafonnées à 120 (matériel omnibus)
const limits = [];
{
  let last = -1;
  for (let i = 0; i < T.maxspeed.length; i += 20) {
    const u = PRE * STEP + i * T.step; const v = T.maxspeed[i] || 120; const k = Math.min(120, v);
    if (k !== last) { limits.push({ u: Math.round(u), kmh: k }); last = k; }
  }
}

// Passages à niveau et ponts sur la voie
const crossings = [];
for (const n of nodes) {
  if (n.tags?.railway !== 'level_crossing') continue;
  const L = locate(...LL2W(n.lat, n.lon)); if (Math.abs(L.lat) < 15 && L.u > 50) crossings.push(Math.round(L.u));
}
crossings.sort((a, b) => a - b);
const pnU = crossings.filter((u, i) => !i || u - crossings[i - 1] > 40);

// ---------- Classes de sol (grille u x latéral, 10 m) ----------
const CL = { field: 0, meadow: 1, forest: 2, scrub: 3, water: 4, residential: 5, industrial: 6, quarry: 7, spoil: 8, wetland: 9, farmland: 10, orchard: 11, cemetery: 12, road: 13, rail: 14 };
const classOf = (t) => {
  if (t.natural === 'water' || t.waterway === 'riverbank' || t.landuse === 'reservoir' || t.landuse === 'basin') return CL.water;
  if (t.natural === 'wood' || t.landuse === 'forest') return CL.forest;
  if (t.natural === 'scrub') return CL.scrub;
  if (t.natural === 'wetland') return CL.wetland;
  if (t.natural === 'spoil_heap' || t.landuse === 'landfill') return CL.spoil;
  if (t.landuse === 'quarry') return CL.quarry;
  if (t.landuse === 'residential') return CL.residential;
  if (/industrial|retail|commercial/.test(t.landuse || '')) return CL.industrial;
  if (/meadow|grass/.test(t.landuse || '')) return CL.meadow;
  if (t.landuse === 'farmland') return CL.farmland;
  if (t.landuse === 'orchard') return CL.orchard;
  if (/cemetery|allotments/.test(t.landuse || '')) return CL.cemetery;
  return -1;
};
const PRIO = [0, 1, 4, 3, 9, 2, 5, 6, 7, 8, 1, 3, 3, 9, 9]; // ordre de peinture (plus grand = par-dessus)
// raster monde 10 m sur la boîte englobante de la voie ± 1300 m
let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
for (const [x, z] of P) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); }
const RC = 10; bx0 -= 1700; bz0 -= 1700; bx1 += 1700; bz1 += 1700;
const RW = Math.ceil((bx1 - bx0) / RC), RH = Math.ceil((bz1 - bz0) / RC);
const R = new Uint8Array(RW * RH); const RP = new Uint8Array(RW * RH);
function fillPoly(poly, c) {
  let zmin = 1e9, zmax = -1e9; for (const [, z] of poly) { zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
  const r0 = Math.max(0, Math.floor((zmin - bz0) / RC)), r1 = Math.min(RH - 1, Math.ceil((zmax - bz0) / RC));
  const xs = [];
  for (let r = r0; r <= r1; r++) {
    const z = bz0 + (r + 0.5) * RC; xs.length = 0;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j];
      if ((zi > z) !== (zj > z)) xs.push(xi + ((z - zi) / (zj - zi)) * (xj - xi));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const c0 = Math.max(0, Math.round((xs[k] - bx0) / RC)), c1 = Math.min(RW - 1, Math.round((xs[k + 1] - bx0) / RC) - 1);
      for (let cc = c0; cc <= c1; cc++) { const id = r * RW + cc; if (PRIO[c] >= RP[id]) { R[id] = c; RP[id] = PRIO[c]; } }
    }
  }
}
function strokeLine(line, width, c) {
  for (let i = 1; i < line.length; i++) {
    const [x1, z1] = line[i - 1], [x2, z2] = line[i]; const L = Math.hypot(x2 - x1, z2 - z1);
    for (let t = 0; t <= L; t += RC / 2) {
      const x = x1 + ((x2 - x1) * t) / L, z = z1 + ((z2 - z1) * t) / L;
      for (let dx = -width / 2; dx <= width / 2; dx += RC) for (let dz = -width / 2; dz <= width / 2; dz += RC) {
        const cc = Math.floor((x + dx - bx0) / RC), r = Math.floor((z + dz - bz0) / RC);
        if (cc >= 0 && r >= 0 && cc < RW && r < RH) { const id = r * RW + cc; if (PRIO[c] >= RP[id]) { R[id] = c; RP[id] = PRIO[c]; } }
      }
    }
  }
}
// polygones fermés (ways) puis multipolygones d'eau (anneaux extérieurs)
const area = (poly) => { let a = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += (poly[j][0] + poly[i][0]) * (poly[j][1] - poly[i][1]); return a / 2; };
const polys = [];
for (const w of ways) {
  const c = classOf(w.tags); if (c < 0 || w.nodes[0] !== w.nodes[w.nodes.length - 1]) continue;
  polys.push({ c, poly: W(w.geometry) });
}
for (const r of [...els.values()].filter((e) => e.type === 'relation' && e.members)) {
  // anneaux extérieurs assemblés grossièrement : chaque membre outer fermé seul, sinon concaténation
  const outer = r.members.filter((m) => m.role === 'outer' && m.geometry).map((m) => W(m.geometry));
  const closed = []; let cur = [];
  for (const seg of outer) { cur = cur.concat(seg); const a = cur[0], b = cur[cur.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 2) { closed.push(cur); cur = []; } }
  if (cur.length > 2) closed.push(cur);
  for (const poly of closed) polys.push({ c: CL.water, poly });
}
polys.sort((a, b) => PRIO[a.c] - PRIO[b.c] || Math.abs(area(b.poly)) - Math.abs(area(a.poly)));
for (const p of polys) fillPoly(p.poly, p.c);
// cours d'eau linéaires sans polygone : largeur par défaut
for (const w of ways) if (/canal|river/.test(w.tags.waterway || '')) strokeLine(W(w.geometry), w.tags.waterway === 'canal' ? 30 : 25, CL.water);
// routes
const RW_ = { motorway: 24, trunk: 18, primary: 12, secondary: 10, tertiary: 8, residential: 6, unclassified: 5 };
for (const w of ways) { const k = RW_[w.tags.highway]; if (k && !w.tags.bridge && !w.tags.tunnel) strokeLine(W(w.geometry), k, CL.road); }
const rasterAt = (x, z) => { const cc = Math.floor((x - bx0) / RC), r = Math.floor((z - bz0) / RC); return cc < 0 || r < 0 || cc >= RW || r >= RH ? 0 : R[r * RW + cc]; };

const LG = { du: 10, dl: 10, half: 1500 };
LG.nu = Math.ceil(((NP - 1) * STEP) / LG.du) + 1; LG.nl = (2 * LG.half) / LG.dl + 1;
const land = new Uint8Array(LG.nu * LG.nl);
for (let a = 0; a < LG.nu; a++) {
  const F = frame(a * LG.du);
  for (let b = 0; b < LG.nl; b++) { const lat = -LG.half + b * LG.dl; land[a * LG.nl + b] = rasterAt(F.x + F.rx * lat, F.z + F.rz * lat); }
}

// ---------- Eau : polygones triangulés (surface plate par plan d'eau) ----------
// triangulation par oreilles (polygones simples), simplification à 4 m
function simplify(poly, tol) {
  if (poly.length < 4) return poly;
  const keep = new Uint8Array(poly.length); keep[0] = keep[poly.length - 1] = 1;
  const st = [[0, poly.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1;
    const [ax, az] = poly[a], [bx, bz] = poly[b]; const L = Math.hypot(bx - ax, bz - az) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (az - poly[i][1]) - (ax - poly[i][0]) * (bz - az)) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return poly.filter((_, i) => keep[i]);
}
function simplifyClosed(poly, tol) {
  let k = 0, md = 0;
  for (let i = 1; i < poly.length; i++) { const d = Math.hypot(poly[i][0] - poly[0][0], poly[i][1] - poly[0][1]); if (d > md) { md = d; k = i; } }
  if (k === 0) return poly;
  const a = simplify(poly.slice(0, k + 1), tol), b = simplify(poly.slice(k), tol);
  return a.concat(b.slice(1));
}
function earcut(poly) {
  const pts = poly.slice(); if (Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.01) pts.pop();
  if (area(pts) < 0) pts.reverse();
  const idx = pts.map((_, i) => i); const tris = [];
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (idx.length > 3 && guard++ < 20000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = pts[idx[(i + idx.length - 1) % idx.length]], b = pts[idx[i]], c = pts[idx[(i + 1) % idx.length]];
      if (cross(a, b, c) <= 0) continue;
      let inside = false;
      for (const j of idx) { const p = pts[j]; if (p === a || p === b || p === c) continue; if (cross(a, b, p) > 0 && cross(b, c, p) > 0 && cross(c, a, p) > 0) { inside = true; break; } }
      if (inside) continue;
      tris.push(a, b, c); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) tris.push(pts[idx[0]], pts[idx[1]], pts[idx[2]]);
  return tris;
}
const waterTris = [];
const reliefAtW = (x, z) => { const L = locate(x, z); return dem(...W2LL(x, z)) - elevAt(L.u); };
for (const p of polys) {
  if (p.c !== CL.water) continue;
  // garder seulement ce qui est à moins de 1500 m de la voie
  let near = false; for (let i = 0; i < p.poly.length; i += Math.max(1, p.poly.length >> 4)) if (Math.abs(locate(...p.poly[i]).lat) < 1500) { near = true; break; }
  if (!near) continue;
  const s = simplifyClosed(p.poly, 3);
  // niveau : minimum du relief relatif sur quelques sommets
  let lvl = 1e9; for (let i = 0; i < s.length; i += Math.max(1, s.length >> 3)) lvl = Math.min(lvl, reliefAtW(...s[i]));
  const tris = earcut(s);
  if (process.env.DBG) console.log('eau', s.length, tris.length / 3, Math.round(Math.abs(area(s))));
  for (const [x, z] of tris) waterTris.push(x, lvl - 1.2, z);
}
// cours d'eau linéaires sans polygone autour : rubans
for (const w of ways) {
  if (!/canal|river/.test(w.tags.waterway || '')) continue;
  const line = simplify(W(w.geometry), 2); const half = w.tags.waterway === 'canal' ? 15 : 12;
  for (let i = 1; i < line.length; i++) {
    const [x1, z1] = line[i - 1], [x2, z2] = line[i]; const L = Math.hypot(x2 - x1, z2 - z1) || 1;
    if (Math.abs(locate(x1, z1).lat) > 1500) continue;
    const nx = -(z2 - z1) / L * half, nz = (x2 - x1) / L * half;
    const y = Math.min(reliefAtW(x1, z1), reliefAtW(x2, z2)) - 1.25;
    waterTris.push(x1 - nx, y, z1 - nz, x2 - nx, y, z2 - nz, x2 + nx, y, z2 + nz, x1 - nx, y, z1 - nz, x2 + nx, y, z2 + nz, x1 + nx, y, z1 + nz);
  }
}

// ---------- Bâtiments ----------
const KIND = { house: 0, flat: 1, industrial: 2, church: 3, shed: 4, apartments: 5 };
const bld = []; const gares = [];
const hull = (pts) => {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
for (const w of ways) {
  const t = w.tags; if (!t.building || t.building === 'roof' || t.layer?.startsWith('-')) continue;
  const poly = W(w.geometry); const c = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]);
  const L = locate(c[0], c[1]); if (Math.abs(L.lat) > 520 || L.u < 0) continue;
  // rectangle d'emprise minimale (orienté sur une arête de l'enveloppe)
  const h = hull(poly); let best = null;
  for (let i = 0; i < h.length; i++) {
    const [x1, z1] = h[i], [x2, z2] = h[(i + 1) % h.length]; const l = Math.hypot(x2 - x1, z2 - z1); if (l < 0.5) continue;
    const ux = (x2 - x1) / l, uz = (z2 - z1) / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const [x, z] of h) { const a = x * ux + z * uz, b = -x * uz + z * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const ar = (a1 - a0) * (b1 - b0);
    if (!best || ar < best.ar) best = { ar, ux, uz, a: (a0 + a1) / 2, b: (b0 + b1) / 2, w: a1 - a0, d: b1 - b0 };
  }
  if (!best || best.w < 2 || best.d < 2) continue;
  const cx = best.a * best.ux - best.b * best.uz, cz = best.a * best.uz + best.b * best.ux;
  const realA = Math.abs(area(poly));
  const ty = t.building;
  let kind = KIND.house;
  if (/church|cathedral|chapel/.test(ty) || t.amenity === 'place_of_worship') kind = KIND.church;
  else if (/industrial|warehouse|factory|hangar|manufacture|retail|commercial|supermarket|train_station|transportation|service|barn|farm_auxiliary|greenhouse/.test(ty) || realA > 450) kind = KIND.industrial;
  else if (/apartments|office|public|school|hospital|university|civic|government|hotel/.test(ty)) kind = KIND.apartments;
  else if (/garage|garages|shed|hut|cabin|kiosk|toilets|carport/.test(ty) || realA < 30) kind = KIND.shed;
  let hgt = parseFloat(t.height) || (parseFloat(t['building:levels']) ? parseFloat(t['building:levels']) * 3 + 1.5 : 0);
  if (!hgt) hgt = [7.2, 6, 8.5, 16, 2.6, 13][kind];
  if (ty === 'train_station') gares.push({ u: L.u, lat: L.lat, x: cx, z: cz, w: best.w, d: best.d, ang: Math.atan2(best.uz, best.ux), id: w.id });
  else bld.push({ u: L.u, x: cx, z: cz, w: best.w, d: best.d, ang: Math.atan2(best.uz, best.ux), h: Math.min(60, hgt), kind, fill: Math.min(1, realA / best.ar) });
}
bld.sort((a, b) => a.u - b.u);

// ---------- Repères réels ----------
const landmarks = [];
const LM = [
  { type: 'cathedral', lat: 50.60625, lon: 3.38937, yaw: 0 }, // Notre-Dame de Tournai
  { type: 'belfry', lat: 50.45349, lon: 3.94894, yaw: 0 }, // beffroi de Mons
];
for (const m of LM) { const [x, z] = LL2W(m.lat, m.lon); const L = locate(x, z); landmarks.push({ type: m.type, x: +x.toFixed(1), z: +z.toFixed(1), u: Math.round(L.u), lat: Math.round(L.lat), yaw: m.yaw }); }
for (const n of nodes) {
  const mm = n.tags?.man_made; if (!/chimney|mineshaft/.test(mm || '')) continue;
  const [x, z] = LL2W(n.lat, n.lon); const L = locate(x, z); if (Math.abs(L.lat) > 3000) continue;
  landmarks.push({ type: mm === 'chimney' ? 'chimney' : 'headframe', x: +x.toFixed(1), z: +z.toFixed(1), u: Math.round(L.u), lat: Math.round(L.lat), h: parseFloat(n.tags.height) || (mm === 'chimney' ? 45 : 30) });
}
// passerelle de la gare de Mons : au-dessus des voies, au milieu du quai
const mons = stations.find((s) => s.name === 'Mons');
if (mons.u != null) landmarks.push({ type: 'footbridge', u: mons.u + (RET ? -40 : 40), lat: 0 });

// ---------- Réseau ferré : toutes les voies, raccordées entre elles ----------
const TRACK2 = 4.5; // entraxe nominal de la 2e voie (la vraie position est dans « voie2 »)
const LARGEUR = 420; // on garde les voies jusqu'à cette distance de la nôtre
// chemin de l'autre sens (les trains croisés roulent dessus)
const fAutre = `brut/chemin-${RET ? 'aller' : 'retour'}.json`;
execFileSync(process.execPath, ['trace.mjs', '--noeuds', fAutre], { env: { ...process.env, SENS: RET ? '' : 'retour' } });
const railsOSM = ways.filter((w) => w.tags.railway === 'rail' && !w.tags.highspeed && !w.tags['railway:tvm']);
{ const vus = new Set(railsOSM.map((w) => w.id)); for (const w of JSON.parse(fs.readFileSync('brut/voie.json', 'utf8')).elements) if (w.type === 'way' && w.tags?.railway === 'rail' && w.geometry && !vus.has(w.id) && !w.tags.highspeed && !w.tags['railway:tvm'] && !els.has('way' + w.id)) railsOSM.push(w); }
const net = construireReseau({ rails: railsOSM, versMonde: (g) => LL2W(g.lat, g.lon), P, locate, noeudsNous: T.noeuds, noeudsAutre: JSON.parse(fs.readFileSync(fAutre, 'utf8')), largeur: LARGEUR });
const coupe = decouper(net, locate);
// hauteur des voies : plateforme plane près de la nôtre, puis relief adouci (fonction de la position : les raccords restent à niveau)
const reliefDoux = new Float32Array(RG.nu * RG.nl);
{
  const A = 6, B = 5; const tmp = new Float32Array(reliefDoux.length);
  for (let a = 0; a < RG.nu; a++) for (let b = 0; b < RG.nl; b++) { let t = 0, n = 0; for (let k = Math.max(0, b - B); k <= Math.min(RG.nl - 1, b + B); k++) { t += relief[a * RG.nl + k]; n++; } tmp[a * RG.nl + b] = t / n / 10; }
  for (let b = 0; b < RG.nl; b++) for (let a = 0; a < RG.nu; a++) { let t = 0, n = 0; for (let k = Math.max(0, a - A); k <= Math.min(RG.nu - 1, a + A); k++) { t += tmp[k * RG.nl + b]; n++; } reliefDoux[a * RG.nl + b] = t / n; }
}
const hauteur = (u, lat) => {
  const d = Math.abs(lat); if (d < 70) return 0; const k = Math.min(1, (d - 70) / 200), w = k * k * (3 - 2 * k);
  const fu = Math.min(RG.nu - 1.001, Math.max(0, u / RG.du)), fl = Math.min(RG.nl - 1.001, Math.max(0, (lat + RG.half) / RG.dl)); const a = Math.floor(fu), b = Math.floor(fl), tu = fu - a, tl = fl - b, i = a * RG.nl + b;
  return w * ((reliefDoux[i] * (1 - tl) + reliefDoux[i + 1] * tl) * (1 - tu) + (reliefDoux[i + RG.nl] * (1 - tl) + reliefDoux[i + RG.nl + 1] * tl) * tu);
};

// ---------- Quais (OSM), calés sur les rails ----------
const polysQuai = [];
for (const w of ways) {
  if (!(w.tags.railway === 'platform' || w.tags.public_transport === 'platform') || w.tags.bus === 'yes' && w.tags.train !== 'yes' || w.tags.train !== 'yes' && w.tags.railway !== 'platform') continue;
  const pts = W(w.geometry); const c = pts.reduce((q, p) => [q[0] + p[0] / pts.length, q[1] + p[1] / pts.length], [0, 0]);
  if (Math.abs(locate(c[0], c[1]).lat) > 120) continue;
  let poly = pts;
  if (!(w.nodes[0] === w.nodes[w.nodes.length - 1] && pts.length > 3)) { // ligne : élargie de 1,7 m de chaque côté
    const G = [], D = [];
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = (-(b[1] - a[1]) / l) * 1.7, nz = ((b[0] - a[0]) / l) * 1.7; G.push([p[0] + nx, p[1] + nz]); D.push([p[0] - nx, p[1] - nz]); });
    poly = G.concat(D.reverse()); poly.push(poly[0]);
  }
  polysQuai.push({ ref: String(w.tags.ref || '').replace(/;/g, ' – '), poly, abri: w.tags.shelter === 'yes' || w.tags.covered === 'yes' });
}
const quais = quaisDepuisPolygones(polysQuai, locate, frame, coupe);
// quai de chaque gare : celui qui borde notre voie
for (const st of stations) {
  if (st.u == null) continue; let best = null;
  quais.forEach((q, i) => {
    const m = (q.u0 + q.u1) / 2; if (st.u < q.u0 - 350 || st.u > q.u1 + 350) return; if (!q.gare || Math.abs(m - st.u) < Math.abs(q.ecart)) { q.gare = st.name; q.ecart = m - st.u; }
    for (const s of [0, 1]) if (q.voisins[s] === 'nous') { const k = q.u1 - q.u0 - Math.abs(m - st.u) * 0.2; if (!best || k > best.k) best = { k, i, s, q }; }
  });
  if (best) { st.side = best.s ? -1 : 1; st.edge = 1.66; st.platform = [Math.round(best.q.u0), Math.round(best.q.u1)]; st.quaiId = best.i; st.u = Math.round(best.q.u1 - 12); }
  else { st.side = 1; st.edge = 1.66; console.log('!! pas de quai au bord de notre voie :', st.name); }
  const R = refine.stations.find((r) => r.name.replace('œ', 'oe') === st.name);
  if (R) { st.quai = R.quai; st.quaiSource = R.how; }
}
// aiguillages franchis : limitation 40 km/h sur 120 m
const swU = [];
for (const id of refine.switchNodes || []) {
  const p = T.nodePos?.get(id); if (!p) continue;
  const [x, z] = toW(p[0], p[1]); const L = locate(x, z); if (Math.abs(L.lat) < 3) swU.push(Math.round(L.u));
}
swU.sort((a, b) => a - b);

// ---------- Caténaire, bâtiments ----------
const LEN = (NP - 1) * STEP;
const semisVoies = semis(net, quais, frame);
const degage = (x, z) => !genants(semisVoies, { x, z, w: 0, d: 0, ang: 0 }).some((p) => p[2] === 4 && Math.hypot(p[0] - x, p[1] - z) < 2.1);
const cat = catenaire({ frame, coupe, quais, LEN, hauteur, degage });
// bâtiments voyageurs : le plus grand de chaque gare (ils ont leur propre modèle) ; les autres redeviennent des bâtiments ordinaires
for (const st of stations) {
  const c = gares.filter((g) => Math.abs(g.lat) < 90 && g.u > st.platform?.[0] - 150 && g.u < st.platform?.[1] + 150).sort((a, b) => b.w * b.d - a.w * a.d)[0];
  if (c) { c.nom = st.name; st.bat = { x: +c.x.toFixed(2), z: +c.z.toFixed(2), w: +c.w.toFixed(2), d: +c.d.toFixed(2), ang: +c.ang.toFixed(4), lat: +c.lat.toFixed(1), u: Math.round(c.u) }; }
}
{ // Tournai : le bâtiment manque dans l'extrait OSM ; il fait face à la place Crombez (milieu entre les nos 10 et 11), le long du quai 1
  const st = stations.find((s) => s.name === 'Tournai'); const L = locate(...LL2W(50.61217, 3.39632)); const s = Math.sign(L.lat); const F = frame(L.u);
  // 15,5 m au-delà de la dernière voie de ce côté
  let ext = 0; for (let u = L.u - 40; u <= L.u + 40; u += 5) for (const t of coupe(u)) if (t.lat * s < Math.abs(L.lat) - 20) ext = Math.max(ext, t.lat * s); const l = +(s * (ext + 15.5)).toFixed(1);
  if (!st.bat) { const a = Math.atan2(F.fz, F.fx); st.bat = { x: +(F.x + F.rx * l).toFixed(2), z: +(F.z + F.rz * l).toFixed(2), w: 66, d: 15, ang: +a.toFixed(4), lat: l, u: Math.round(L.u), tour: s < 0 }; }
}
for (const g of gares) if (!g.nom) bld.push({ u: g.u, x: g.x, z: g.z, w: g.w, d: g.d, ang: g.ang, h: 5, kind: g.w * g.d < 40 ? 4 : 1, fill: 1 });
{ // rien sous un bâtiment voyageurs
  const R0 = stations.filter((s) => s.bat).map((s) => s.bat); const n0 = bld.length;
  // aucune maison ne touche un bâtiment de gare (les deux emprises, pas seulement le centre)
  const coins = (q) => { const c = Math.cos(q.ang), n = Math.sin(q.ang), o = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) o.push([q.x + (c * i * q.w) / 6 - (n * j * q.d) / 6, q.z + (n * i * q.w) / 6 + (c * j * q.d) / 6]); return o; };
  let colles = 0;
  for (let i = bld.length - 1; i >= 0; i--) { const b = bld[i]; if (R0.some((r) => Math.hypot(r.x - b.x, r.z - b.z) < 140 && (coins(b).some((p) => distRect(r, p[0], p[1]) < 2) || coins(r).some((p) => distRect(b, p[0], p[1]) < 2)))) { bld.splice(i, 1); colles++; } }
  console.log('maisons retirées contre les gares', colles);
  // parvis côté rue : le plus profond possible (24 m au plus) sans toucher une maison
  for (const st of stations) { const b = st.bat; if (!b || st.name === 'Mons') continue;
    const along = b.w >= b.d, W1 = Math.max(b.w, b.d), D1 = Math.min(b.w, b.d); const ax = along ? -Math.sin(b.ang) : Math.cos(b.ang), az = along ? Math.cos(b.ang) : Math.sin(b.ang); const F = frame(b.u); const s = (F.x - b.x) * ax + (F.z - b.z) * az >= 0 ? -1 : 1;
    b.parvis = 0; b.rue = [+(ax * s).toFixed(4), +(az * s).toFixed(4)];
    for (let p = 24; p >= 5; p--) { const r = { x: b.x + ax * s * (D1 / 2 + p / 2), z: b.z + az * s * (D1 / 2 + p / 2), w: along ? W1 + 12 : p, d: along ? p : W1 + 12, ang: b.ang };
      if (genants(semisVoies, r).length) continue;
      if (bld.some((q) => { if (Math.abs(q.u - b.u) > 120) return false; const c = Math.cos(q.ang), n = Math.sin(q.ang); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (distRect(r, q.x + (c * i * q.w) / 4 - (n * j * q.d) / 4, q.z + (n * i * q.w) / 4 + (c * j * q.d) / 4) < 0.5) return true; return false; })) continue;
      b.parvis = p; break; }
    console.log('  gare', st.name, b.u, 'latéral', b.lat, b.w + ' x ' + b.d, 'parvis', b.parvis);
  }
  const r = batimentsLibres(bld, semisVoies); bld.length = 0; bld.push(...r.liste); bld.sort((a, b) => a.u - b.u);
  console.log('bâtiments', n0, '->', bld.length, r.n);
}

// ---------- Voies : points finaux ----------
const voiesPts = [], voiesIdx = [];
for (const v of net.voies) {
  const L = v.cum[v.cum.length - 1];
  const proches = []; // zones d'aiguillage : points serrés
  for (const a of net.aiguilles) { if (a.v === v) { const l = a.fin ? L : 0; proches.push([l - 45, l + 45, 2]); } }
  const garde = [0]; let der = 0;
  const pts = v.g; const u = v.ul;
  for (let i = 1; i < pts.length - 1; i++) { // simplification : flèche <= 1 cm, 12 m au plus
    let ok = v.id !== 0 && v.cum[i + 1] - v.cum[der] <= 12.5;
    if (ok) for (let k = der + 1; k <= i && ok; k++) { const [a, b, p] = [pts[der], pts[i + 1], pts[k]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l > 0.01) ok = false; }
    if (ok && proches.some(([a, b]) => v.cum[i] > a && v.cum[i] < b)) ok = false;
    if (!ok) { garde.push(i); der = i; }
  }
  garde.push(pts.length - 1);
  voiesIdx.push(voiesPts.length / 5, garde.length, (v.nom === 'nous' ? 0 : v.nom === 'autre' ? 1 : v.nom === 'principale' ? 2 : 3) + (v.elec ? 8 : 0));
  // lame ouverte : le rail intérieur de la branche s'écarte de 13 cm du rail fixe près de la pointe
  const mes = net.aiguilles.filter((a) => a.v === v && a.coeur);
  v.sCle = garde.map((i) => v.cum[i]);
  for (const i of garde) {
    let dg = 0, dd = 0;
    for (const a of mes) {
      const t = a.fin ? L - v.cum[i] : v.cum[i]; if (t > 16) continue;
      const q = net.proche(a.mere.g, a.mere.cum, pts[i][0], pts[i][1]); const e = Math.max(0, 0.13 - q.d) * a.cote; // vers la branche, dans le sens pointe -> cœur
      const droite = -a.cote * (a.fin ? -1 : 1) > 0; const val = e * (a.fin ? -1 : 1); if (droite) dd += val; else dg += val;
    }
    voiesPts.push(pts[i][0], pts[i][1], hauteur(u[i].u, u[i].lat), dg, dd);
  }
}
// aiguillages : traverses longues, contre-rails, cœur
const aigOut = []; const courts = []; const coeurs = [];
const droiteDe = (p) => [-p.dz, p.dx];
for (const a of net.aiguilles) {
  const Lv = a.v.cum[a.v.cum.length - 1]; const seps = []; let t = 0;
  for (; t < Math.min(170, Lv); t += 2) { const p = net.enS(a.v.g, a.v.cum, a.fin ? Lv - t : t); const q = net.proche(a.mere.g, a.mere.cum, p.x, p.z); seps.push(+q.d.toFixed(2)); if (q.d > 2.7) break; }
  const L0 = locate(a.x, a.z); const y = hauteur(L0.u, L0.lat);
  aigOut.push({ v: a.v.id, m: a.mere.id, fin: a.fin, x: +a.x.toFixed(2), z: +a.z.toFixed(2), y: +y.toFixed(2), yaw: +Math.atan2(-a.fx, -a.fz).toFixed(4), sp: +a.sp.toFixed(1), sens: a.sens, cote: a.cote, u: Math.round(L0.u), lat: +L0.lat.toFixed(1), seps });
  if (!a.coeur) continue;
  const bout = (v, s, l) => { const p = net.enS(v.g, v.cum, s), tg = net.tangente(v.g, v.cum, s); const [rx, rz] = [-tg[1], tg[0]]; return [p.x + rx * l, p.z + rz * l]; };
  const rail = (v, s0, s1, l, coude) => { const n = 4; let d = null; for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; const e = coude && (i === 0 || i === n) ? -Math.sign(l) * 0.05 : 0; const p = bout(v, s, l + e); if (d) courts.push(d[0], d[1], p[0], p[1], y); d = p; } };
  const sv = a.fin ? Lv - a.coeur.t : a.coeur.t; const ori = a.fin ? -1 : 1;
  rail(a.mere, a.coeur.so - 2.2, a.coeur.so + 2.2, -a.cote * a.sens * 0.6, true); // contre-rail de la voie directe
  rail(a.v, sv - 2.2, sv + 2.2, a.cote * ori * 0.6, true); // contre-rail de la voie déviée
  // cœur : pointe pleine entre les deux rails qui se séparent
  const k0 = bout(a.mere, a.coeur.so, a.cote * a.sens * 0.7175);
  const k1 = bout(a.mere, a.coeur.so + a.sens * 2.4, a.cote * a.sens * 0.7175), k2 = bout(a.v, a.fin ? sv - 2.4 : sv + 2.4, -a.cote * ori * 0.7175);
  coeurs.push(k0[0], k0[1], k1[0], k1[1], k2[0], k2[1], y);
}
const heurtoirs = net.bouts.filter((b) => b.type === 'heurtoir').map(({ v, fin }) => { const L = v.cum[v.cum.length - 1]; const p = net.enS(v.g, v.cum, fin ? L : 0), t = net.tangente(v.g, v.cum, fin ? L : 0); const s = fin ? 1 : -1; const q = locate(p.x, p.z); return [+p.x.toFixed(2), +p.z.toFixed(2), +hauteur(q.u, q.lat).toFixed(2), +Math.atan2(-t[0] * s, -t[1] * s).toFixed(3), Math.round(q.u)]; });
// 2e voie : position latérale de l'autre sens tous les 5 m (0 = voie commune : pas de croisement possible)
const voie2 = new Float32Array(NP);
for (let i = 0; i < NP; i++) { const c = coupe(i * STEP + 0.01).filter((t) => t.v.nom === 'autre'); voie2[i] = c.length ? c.sort((a, b) => Math.abs(a.lat) - Math.abs(b.lat))[0].lat : 0; }
// ligne à grande vitesse qui passe au-dessus : pont
const ponts = []; for (const w of ways) if (w.tags.railway === 'rail' && (w.tags.highspeed || w.tags['railway:tvm'])) { const g = W(w.geometry); for (let i = 1; i < g.length; i++) { const A = locate(...g[i - 1]), B = locate(...g[i]); if (A.lat * B.lat < 0 && Math.abs(A.lat) < 600 && Math.abs(B.lat) < 600) ponts.push(Math.round(A.u + ((B.u - A.u) * A.lat) / (A.lat - B.lat))); } }
ponts.sort((a, b) => a - b); const ponts1 = ponts.filter((u, i) => !i || u - ponts[i - 1] > 60);
{ const n = {}; for (const b of net.bouts) n[b.type] = (n[b.type] || 0) + 1; const lg = net.voies.reduce((s, v) => s + v.cum[v.cum.length - 1], 0); console.log('voies', net.voies.length, Math.round(lg / 1000) + ' km', 'points', voiesPts.length / 5, 'bouts', n, 'aiguillages', aigOut.length, 'sans cœur', net.aiguilles.filter((a) => !a.coeur).length, 'caténaire', cat.mats.length / 6, 'mâts', cat.serres, 'sans place', 'ponts LGV', ponts1); }
console.log('quais', quais.map((q) => `${q.gare} [${q.ref}] ${Math.round(q.u0)}-${Math.round(q.u1)} lat ${q.pts[q.pts.length >> 1].slice(1).map((v) => v.toFixed(1))} ${q.voisins}`).join('\n  '));
console.log('franchis', swU);

// ---------- Écriture ----------
const parts = [];
let off = 0;
const add = (name, arr) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); const pad = (4 - (off % 4)) % 4; if (pad) { parts.push(Buffer.alloc(pad)); off += pad; } const o = off; parts.push(b); off += b.length; return { name, off: o, len: arr.length, type: arr.constructor.name }; };
const trackArr = new Float32Array(NP * 2); P.forEach(([x, z], i) => { trackArr[2 * i] = x; trackArr[2 * i + 1] = z; });
const bArr = new Float32Array(bld.length * 8);
bld.forEach((b, i) => bArr.set([b.u, b.x, b.z, b.w, b.d, b.ang, b.h, b.kind + b.fill * 0.5], i * 8));
const index = [
  add('track', trackArr), add('profile', prof), add('relief', relief), add('land', land),
  add('water', new Float32Array(waterTris)), add('buildings', bArr),
  add('voies', new Float32Array(voiesPts)), add('voiesIdx', new Int32Array(voiesIdx)), add('voie2', voie2),
  add('mats', new Float32Array(cat.mats)), add('poutres', new Float32Array(cat.poutres)), add('pendules', new Float32Array(cat.pendules)),
  add('courts', new Float32Array(courts)), add('coeurs', new Float32Array(coeurs)),
];
const head = {
  source: '© les contributeurs OpenStreetMap (ODbL) ; relief SRTM (NASA, domaine public)',
  step: STEP, n: NP, u0: U0, profStep: PROF_STEP, relief: RG, land: LG, classes: CL,
  stations, limits, crossings: pnU, landmarks, index, switches: swU, track2: TRACK2, aiguilles: aigOut, heurtoirs, ponts: ponts1,
  quais: quais.map((q) => ({ ref: q.ref, gare: q.gare, bords: q.bords, voisins: q.voisins, pts: q.pts.map((p) => p.map((v) => +v.toFixed(2))) })),
  rot: { fe, fn }, origin: { lat: LAT0, lon: LON0, e: S0[0], n: S0[1] }, sens: RET ? 'retour' : 'aller',
};
const BASE = RET ? 'ligne-retour' : 'ligne';
fs.writeFileSync(new URL(BASE + '.bin', OUT), Buffer.concat(parts));
fs.writeFileSync(new URL(BASE + '.json', OUT), JSON.stringify(head));
console.log({ longueur: Math.round((NP - 1) * STEP), u0: U0, stations, nLimits: limits.length, pn: pnU.length, bat: bld.length, eauTris: waterTris.length / 9, repères: landmarks.length, bin: off, prof: [Math.round(Math.min(...prof)), Math.round(Math.max(...prof))] });
