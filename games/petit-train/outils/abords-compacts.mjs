// Abords des gares prêts pour le jeu : lit brut/abords-*.json (OpenStreetMap, ODbL) et écrit ../assets/abords.json.
// node abords-compacts.mjs   (depuis outils/ ; abords.mjs télécharge les données brutes)
// Coordonnées : décimètres (est, nord) depuis le centre de la gare, valables pour les deux sens de la ligne.
import fs from 'fs';
const L = JSON.parse(fs.readFileSync('../assets/ligne.json')); const b = fs.readFileSync('../assets/ligne.bin');
const tr = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + L.index[0].len * 4));
const { fe, fn } = L.rot; const KX = Math.cos((L.origin.lat * Math.PI) / 180) * 111320;
const LARG = { trunk: 9, primary: 8, secondary: 7.5, tertiary: 6.5, unclassified: 5.5, residential: 5.8, living_street: 5, service: 4.2, pedestrian: 5 };
const dm = (v) => Math.round(v * 10);
const plat = (g) => g.flatMap(([x, y]) => [dm(x), dm(y)]);
const dans = (P, x, y) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; };
const dSeg = (p, a, c) => { const x = c[0] - a[0], y = c[1] - a[1]; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); };
const dLigne = (p, g) => { let d = 1e9; for (let i = 1; i < g.length; i++) d = Math.min(d, dSeg(p, g[i - 1], g[i])); return d; };
// plus petit rectangle orienté : [centre x, y, angle du grand côté, longueur, largeur]
function boite(P) {
  let m = null;
  for (let i = 1; i < P.length; i++) {
    const a = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]); const c = Math.cos(a), s = Math.sin(a);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of P) { const u = x * c + y * s, v = -x * s + y * c; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
    const A = (x1 - x0) * (y1 - y0); if (m && A >= m.A) continue;
    const u = (x0 + x1) / 2, v = (y0 + y1) / 2; const l = x1 - x0, w = y1 - y0;
    m = { A, r: [u * c - v * s, u * s + v * c, l >= w ? a : a + Math.PI / 2, Math.max(l, w), Math.min(l, w)] };
  }
  return m.r;
}
const coins = ([x, y, a, l, w]) => { const c = Math.cos(a), s = Math.sin(a); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [x + (c * l * i - s * w * j) / 2, y + (s * l * i + c * w * j) / 2]); };
// emplacements d'un parking : réels si OSM les donne, sinon rangés le long des allées ou en épi simple
function cases(P, tags, espaces, allees, R) {
  const [cx, cy, a, l, w] = boite(P); const out = [];
  const libre = (c) => !out.some((o) => Math.hypot(o[0] - c[0], o[1] - c[1]) < 2.35) && !R.some((r) => dLigne([c[0], c[1]], r.g) < 2.2);
  const pose = (c) => { if (coins([c[0], c[1], c[2], c[3] * 0.9, c[4] * 0.9]).every(([x, y]) => dans(P, x, y)) && libre(c)) out.push(c); };
  const reels = espaces.filter((e) => dans(P, e[0], e[1]));
  if (reels.length) return reels;
  const c = Math.cos(a), s = Math.sin(a);
  if (w < 7.5) {
    const long = w < 3.4; const pas = long ? 6 : 2.5;
    for (let t = -l / 2 + pas / 2; t <= l / 2 - pas / 2 + 0.01; t += pas) out.push([cx + c * t, cy + s * t, long ? a : a + Math.PI / 2, long ? 5.4 : Math.min(5, w), long ? Math.min(2.1, w) : 2.5]);
  } else {
    for (const g of allees) for (let i = 1; i < g.length; i++) {
      const A = g[i - 1], B = g[i]; const d = Math.hypot(B[0] - A[0], B[1] - A[1]); const ux = (B[0] - A[0]) / d, uy = (B[1] - A[1]) / d;
      for (let t = 1.3; t < d; t += 2.5) for (const k of [-1, 1]) pose([A[0] + ux * t - uy * 5.2 * k, A[1] + uy * t + ux * 5.2 * k, Math.atan2(uy, ux) + Math.PI / 2, 5, 2.5]);
    }
    if (out.length < (l * w) / 90) { out.length = 0; for (let v = -w / 2 + 2.6, k = 0; v < w / 2 - 2.4; v += k++ % 2 ? 5 : 11) for (let t = -l / 2 + 1.4; t < l / 2; t += 2.5) pose([cx + c * t - s * v, cy + s * t + c * v, a + Math.PI / 2, 5, 2.5]); }
  }
  return tags.capacity > 0 ? out.slice(0, +tags.capacity) : out;
}
const out = {};
// Ponts routiers au-dessus des rails : rails et ponts tirés des blocs OSM (brut/bloc*.json), identifiants des routes qui enjambent une voie
const croise = (a, c, p, q) => { const D = (c[0] - a[0]) * (q[1] - p[1]) - (c[1] - a[1]) * (q[0] - p[0]); if (Math.abs(D) < 1e-9) return null; const s = ((p[0] - a[0]) * (q[1] - p[1]) - (p[1] - a[1]) * (q[0] - p[0])) / D, t = ((p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0])) / D; return s >= 0 && s <= 1 && t >= 0 && t <= 1 ? s : null; };
const routes = new Map(); // toutes les rues des blocs, pour compléter les rampes
const surRails = new Map(); // id → [lat, lon] du croisement
{
  const rails = new Map(), ponts = new Map();
  for (let i = 0; i < 10; i++) for (const e of JSON.parse(fs.readFileSync(`brut/bloc${i}.json`)).elements) {
    if (e.type !== 'way' || !e.geometry) continue;
    if (e.tags?.railway === 'rail') rails.set(e.id, e); else if (LARG[e.tags?.highway] && e.nodes) { routes.set(e.id, e); if (e.tags.bridge) ponts.set(e.id, e); }
  }
  const P = (p) => [p.lon * KX, p.lat * 110540];
  const R = [...rails.values()].flatMap((r) => { const g = r.geometry.map(P); return g.slice(1).map((q, i) => [g[i], q]); });
  for (const b of ponts.values()) for (let i = 1; i < b.geometry.length; i++) {
    const a = P(b.geometry[i - 1]), c = P(b.geometry[i]);
    for (const [p, q] of R) { if (Math.abs(p[0] - a[0]) > 400 || Math.abs(p[1] - a[1]) > 400) continue; const s = croise(a, c, p, q); if (s !== null && !surRails.has(b.id)) surRails.set(b.id, [(a[1] + (c[1] - a[1]) * s) / 110540, (a[0] + (c[0] - a[0]) * s) / KX]); }
  }
  // ceux qui enjambent notre ligne (à moins de 25 m) : position pour tout le trajet
  const ligne = []; for (let i = 0; i < tr.length; i += 2) ligne.push([tr[i], tr[i + 1]]);
  out.ponts = [...surRails.values()].filter(([la, lo]) => { const e = (lo - L.origin.lon) * KX - (L.origin.e || 0), n = (la - L.origin.lat) * 110540 - (L.origin.n || 0); const x = e * fn - n * fe, z = -(e * fe + n * fn); return dLigne([x, z], ligne) < 12; }).map((p) => p.map((v) => +v.toFixed(6)));
  console.log('ponts sur rails', surRails.size, 'sur notre ligne', out.ponts.length);
}
for (const s of L.stations) {
  const i = Math.round(Math.max(0, s.u - 90) / L.step); const x = tr[2 * i], z = tr[2 * i + 1];
  const la = L.origin.lat + (-x * fe - z * fn) / 110540, lo = L.origin.lon + (x * fn - z * fe) / KX;
  const E = JSON.parse(fs.readFileSync(`brut/abords-${s.name.normalize('NFD').replace(/[^A-Za-z]/g, '')}.json`)).elements;
  { // rues proches des ponts absentes du relevé de la gare
    const ids = new Set(E.map((q) => q.id)); const loin = (p) => Math.hypot((p.lon - lo) * KX, (p.lat - la) * 110540);
    if ([...surRails.values()].some(([a, c]) => loin({ lat: a, lon: c }) < 480)) for (const w of routes.values()) if (!ids.has(w.id) && w.geometry.some((p) => loin(p) < 680)) { E.push({ type: "way", id: w.id, tags: w.tags, nodes: w.nodes }); w.geometry.forEach((p, j) => { if (!ids.has(w.nodes[j])) { ids.add(w.nodes[j]); E.push({ type: "node", id: w.nodes[j], lat: p.lat, lon: p.lon }); } }); }
  }
  const N = new Map(E.filter((q) => q.type === 'node').map((q) => [q.id, q]));
  const xy = (p) => [(p.lon - lo) * KX, (p.lat - la) * 110540]; const pres = ([a, c], r = 330) => Math.abs(a) < r && Math.abs(c) < r;
  const O = { o: [+la.toFixed(6), +lo.toFixed(6)], rues: [], places: [], parkings: [], cases: [], zebres: [], cedez: [], feux: [], lampes: [], arbres: [], bus: [], bancs: [], haies: [], velos: [], magasins: [] };
  const P0 = [...surRails].filter(([id]) => E.some((q) => q.id === id)).map(([, p]) => xy({ lat: p[0], lon: p[1] })).filter((p) => Math.hypot(...p) < 480);
  const zone = (p) => pres(p) || P0.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 190); // rampes des ponts comprises
  const R = []; const usage = new Map();
  for (const q of E) {
    if (q.type !== 'way') continue; const t = q.tags || {}; const g = q.nodes.map((k) => N.get(k)).filter(Boolean); const p = g.map(xy);
    const ferme = q.nodes[0] === q.nodes[q.nodes.length - 1];
    if (t.tunnel === 'yes' || t.tunnel === 'building_passage' || (t.layer && +t.layer < 0)) continue;
    if (ferme && (t.highway === 'pedestrian' || (t.highway === 'footway' && t.area === 'yes') || t['area:highway'] === 'pedestrian')) { if (p.some((v) => pres(v))) O.places.push(plat(p)); continue; }
    if (LARG[t.highway] && t.area !== 'yes' && !/no|private/.test(t.motor_vehicle === 'no' && t.highway !== 'pedestrian' ? 'no' : '')) {
      let w = +t.width || (t.lanes > 2 ? t.lanes * 3.1 : LARG[t.highway]); if (t.oneway === 'yes' && !t.width && w < 7) w = Math.min(w, 4.6); if (t.service === 'parking_aisle') w = 5; if (t.service === 'driveway') w = 3.2;
      // dans la zone seulement (un point de marge)
      let seg = [];
      const pousse = () => { if (seg.length > 1) { R.push({ t: t.highway, s: t.service || '', w, pont: !!t.bridge, rail: surRails.has(q.id), sens: t.oneway === 'yes' ? 1 : t.oneway === '-1' ? -1 : 0, n: seg.map((k) => k.id), g: seg.map(xy) }); } seg = []; };
      g.forEach((k, j) => { const ok = zone(xy(k)) || (j && zone(xy(g[j - 1]))) || (j < g.length - 1 && zone(xy(g[j + 1]))); if (ok) seg.push(k); else pousse(); }); pousse();
    }
    if (/^(hedge|wall|fence)$/.test(t.barrier || '')) { if (p.every((v) => pres(v, 360))) O.haies.push([{ hedge: 0, wall: 1, fence: 2 }[t.barrier], ...plat(p)]); }
    if (t.natural === 'tree_row') for (let j = 1; j < p.length; j++) { const d = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); for (let u = 0; u < d; u += 8) { const v = [p[j - 1][0] + ((p[j][0] - p[j - 1][0]) * u) / d, p[j - 1][1] + ((p[j][1] - p[j - 1][1]) * u) / d]; if (pres(v)) O.arbres.push(dm(v[0]), dm(v[1])); } }
  }
  for (const r of R) for (const k of new Set(r.n)) usage.set(k, (usage.get(k) || 0) + 1);
  const bouts = new Map(); for (const r of R) for (const k of [r.n[0], r.n[r.n.length - 1]]) bouts.set(k, (bouts.get(k) || 0) + 1);
  const CODE = Object.keys(LARG);
  // distance par la route jusqu'au pont sur rails le plus proche : donne la hauteur des rampes
  const dp = new Map(); for (const r of R) if (r.rail) for (const k of r.n) dp.set(k, 0);
  for (let tour = 0, bouge = dp.size > 0; bouge && tour < 200; tour++) { bouge = false; for (const r of R) for (let j = 1; j < r.n.length; j++) { const l = r.rail ? 0 : Math.hypot(r.g[j][0] - r.g[j - 1][0], r.g[j][1] - r.g[j - 1][1]); for (const [a, c] of [[r.n[j - 1], r.n[j]], [r.n[j], r.n[j - 1]]]) { const d = (dp.get(a) ?? 1e9) + l; if (d < 900 && d < (dp.get(c) ?? 1e9) - 0.01) { dp.set(c, d); bouge = true; } } } }
  for (const r of R) {
    // croisement : nœud partagé, sauf simple raccord bout à bout de deux tronçons
    r.x = r.n.map((k, j) => (usage.get(k) > 1 && !(usage.get(k) === 2 && bouts.get(k) === 2) ? j : -1)).filter((j) => j >= 0);
    O.rues.push([CODE.indexOf(r.t), dm(r.w), (r.pont ? 1 : 0) + (r.s === 'parking_aisle' ? 2 : 0) + (r.s === 'driveway' ? 4 : 0) + (r.rail ? 8 : 0), r.sens, r.x, plat(r.g), ...(r.n.some((k) => (dp.get(k) ?? 1e9) < 170) ? [r.n.map((k) => Math.min(9000, dm(dp.get(k) ?? 900)))] : [])]);
  }
  const espaces = [];
  for (const q of E) if (q.type === 'way' && q.tags?.amenity === 'parking_space') { const p = q.nodes.map((k) => N.get(k)).filter(Boolean).map(xy); if (p.length > 3) espaces.push(boite(p)); }
  for (const q of E) if (q.type === 'way' && q.tags?.amenity === 'parking' && !/underground|multi/.test(q.tags.parking || '')) {
    const p = q.nodes.map((k) => N.get(k)).filter(Boolean).map(xy); if (p.length < 4 || !pres(p[0]) || q.nodes[0] !== q.nodes[q.nodes.length - 1]) continue;
    O.parkings.push(plat(p)); const al = R.filter((r) => r.t === 'service' && dans(p, ...r.g[r.g.length >> 1])).map((r) => r.g);
    for (const c of cases(p, q.tags, espaces, al, R)) O.cases.push(dm(c[0]), dm(c[1]), Math.round(c[2] * 100), dm(c[3]), dm(c[4]));
  }
  // direction de la rue en un nœud
  const dir = (id) => { const r = R.find((r) => r.n.includes(id) && r.t !== 'service') || R.find((r) => r.n.includes(id)); if (!r) return null; const j = r.n.indexOf(id); const a = r.g[Math.max(0, j - 1)], c = r.g[Math.min(r.g.length - 1, j + 1)]; return [Math.round(Math.atan2(c[1] - a[1], c[0] - a[0]) * 100), dm(r.w)]; };
  for (const q of E) {
    const t = q.tags || {}; let p;
    if (q.type === 'node') p = xy(q); else if (q.type === 'way') { const g = q.nodes.map((k) => N.get(k)).filter(Boolean).map(xy); p = [g.reduce((s, v) => s + v[0], 0) / g.length, g.reduce((s, v) => s + v[1], 0) / g.length]; if (t.amenity === 'bicycle_parking' && g.length > 3) q.b = boite(g); }
    if (!p || !pres(p)) continue; const P = [dm(p[0]), dm(p[1])];
    if (q.type === 'node') {
      const d = dir(q.id);
      if (t.highway === 'crossing' && d && t['crossing:markings'] !== 'no' && t.crossing !== 'unmarked') O.zebres.push(...P, ...d);
      if (t.highway === 'traffic_signals' && d) O.feux.push(...P, ...d);
      if (/^(give_way|stop)$/.test(t.highway || '') && d) O.cedez.push(...P, d[0] + (t.direction === 'backward' ? 314 : 0), d[1]);
      if (t.highway === 'street_lamp') O.lampes.push(...P);
      if (t.natural === 'tree') O.arbres.push(...P);
      if (t.highway === 'bus_stop') O.bus.push(...P, t.shelter === 'yes' ? 1 : 0);
      if (t.amenity === 'bench') O.bancs.push(...P);
    }
    if (t.amenity === 'bicycle_parking') O.velos.push([...P, q.b ? Math.round(q.b[2] * 100) : 999, q.b ? dm(q.b[3]) : 0, Math.min(60, +t.capacity || 10), t.covered === 'yes' ? 1 : 0]);
    if (t.name && (t.shop || /^(cafe|restaurant|bar|pub|fast_food|pharmacy|bank)$/.test(t.amenity || '')) && t.shop !== 'vacant') O.magasins.push([...P, t.name, t.shop || t.amenity]);
  }
  out[s.name] = O; console.log(s.name, 'rues', O.rues.length, 'ponts', O.rues.filter((r) => r[2] & 1).length, 'places', O.places.length, 'parkings', O.parkings.length, 'cases', O.cases.length / 5, 'zèbres', O.zebres.length / 4, 'lampes', O.lampes.length / 2, 'arbres', O.arbres.length / 2, 'magasins', O.magasins.length);
}
fs.writeFileSync('../assets/abords.json', JSON.stringify(out)); console.log(fs.statSync('../assets/abords.json').size >> 10, 'Ko');
