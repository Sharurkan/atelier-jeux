// Étape 1 : tracé réel de la voie (OSM) Mons -> Tournai, en mètres locaux.
import fs from 'node:fs';
const dir = 'brut';
const j = JSON.parse(fs.readFileSync(`${dir}/voie.json`, 'utf8'));
export const LAT0 = 50.4536, LON0 = 3.9425;
const KX = Math.cos((LAT0 * Math.PI) / 180) * 111320, KY = 110540;
const P = (lat, lon) => [(lon - LON0) * KX, (lat - LAT0) * KY];
const pos = new Map(), adj = new Map(), wayOf = new Map();
for (const w of j.elements.filter((e) => e.type === 'way')) {
  w.nodes.forEach((id, i) => {
    pos.set(id, P(w.geometry[i].lat, w.geometry[i].lon));
    if (i) {
      const a = w.nodes[i - 1];
      for (const [p, q] of [[a, id], [id, a]]) {
        if (!adj.has(p)) adj.set(p, []);
        adj.get(p).push(q);
      }
      wayOf.set(a + ':' + id, w); wayOf.set(id + ':' + a, w);
    }
  });
}
const near = (lat, lon) => {
  const [x, y] = P(lat, lon); let b = null, bd = 1e18;
  for (const [id, [px, py]] of pos) { const d = (px - x) ** 2 + (py - y) ** 2; if (d < bd) { bd = d; b = id; } }
  return b;
};
const A = near(50.4536, 3.9425), B = near(50.6136, 3.3972);
// Dijkstra simple, puis on coupe les boucles (demi-tours aux bifurcations)
const dist = new Map([[A, 0]]), prev = new Map(), done = new Set();
const q = [[0, A]];
while (q.length) {
  let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i;
  const [d, n] = q.splice(bi, 1)[0];
  if (done.has(n)) continue; done.add(n);
  if (n === B) break;
  for (const m of adj.get(n) || []) {
    const [x1, y1] = pos.get(n), [x2, y2] = pos.get(m);
    const nd = d + Math.hypot(x2 - x1, y2 - y1);
    if (nd < (dist.get(m) ?? 1e18)) { dist.set(m, nd); prev.set(m, n); q.push([nd, m]); }
  }
}
let path = [];
for (let n = B; n !== undefined; n = prev.get(n)) path.unshift(n);
// boucle : un point revient à moins de 40 m d'un point bien antérieur (> 600 m de parcours plus tôt)
for (let changed = true; changed; ) {
  changed = false;
  const cum = [0];
  for (let i = 1; i < path.length; i++) { const [x1, y1] = pos.get(path[i - 1]), [x2, y2] = pos.get(path[i]); cum.push(cum[i - 1] + Math.hypot(x2 - x1, y2 - y1)); }
  outer: for (let i = 0; i < path.length; i++) {
    for (let k = path.length - 1; k > i; k--) {
      if (cum[k] - cum[i] < 600) break;
      const [x1, y1] = pos.get(path[i]), [x2, y2] = pos.get(path[k]);
      if (Math.hypot(x2 - x1, y2 - y1) < 40) { path = path.slice(0, i + 1).concat(path.slice(k)); changed = true; break outer; }
    }
  }
}
const pts = path.map((n) => pos.get(n));
const maxsp = [];
for (let i = 1; i < path.length; i++) maxsp.push(+(wayOf.get(path[i - 1] + ':' + path[i])?.tags.maxspeed || 0));
// rééchantillonnage tous les 5 m
const STEP = 5;
const out = [pts[0].slice()]; const outV = [maxsp[0]];
let acc = 0;
for (let i = 1; i < pts.length; i++) {
  const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
  const L = Math.hypot(x2 - x1, y2 - y1);
  let t = STEP - acc;
  while (t <= L) { out.push([x1 + ((x2 - x1) * t) / L, y1 + ((y2 - y1) * t) / L]); outV.push(maxsp[i - 1]); t += STEP; }
  acc = L - (t - STEP);
}
// lissage (moyenne glissante +-30 m, 2 passes)
let s = out;
for (let pass = 0; pass < 2; pass++) {
  const r = 6; const n = [];
  for (let i = 0; i < s.length; i++) {
    let sx = 0, sy = 0, c = 0;
    for (let k = -r; k <= r; k++) { const p = s[Math.min(s.length - 1, Math.max(0, i + k))]; sx += p[0]; sy += p[1]; c++; }
    n.push([sx / c, sy / c]);
  }
  s = n;
}
export const track = { pts: s, maxspeed: outV, step: STEP, LAT0, LON0, KX, KY };
if ((process.argv[1] || '').endsWith('trace.mjs')) {
  const L = (s.length - 1) * STEP;
  const [ex, ey] = s[s.length - 1];
  const ax = ex / Math.hypot(ex, ey), ay = ey / Math.hypot(ex, ey);
  let minC = 1, at = 0, maxLat = 0;
  for (let i = 1; i < s.length; i++) {
    const dx = s[i][0] - s[i - 1][0], dy = s[i][1] - s[i - 1][1];
    const c = (dx * ax + dy * ay) / Math.hypot(dx, dy);
    if (c < minC) { minC = c; at = i * STEP; }
    maxLat = Math.max(maxLat, Math.abs(s[i][0] * -ay + s[i][1] * ax));
  }
  console.log({ nodes: path.length, longueur: Math.round(L), fin: [Math.round(ex), Math.round(ey)], cosMin: minC.toFixed(3), a: at, maxLat: Math.round(maxLat) });
}
