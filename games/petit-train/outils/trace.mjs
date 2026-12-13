// Étape 1 : tracé réel de la voie (OSM) Mons -> Tournai, en mètres locaux.
import fs from 'node:fs';
const dir = 'brut';
export const RET = process.env.SENS === 'retour'; // sens Tournai -> Mons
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
let A = near(50.4536, 3.9425), B = near(50.6136, 3.3972);
if (RET) [A, B] = [B, A];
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
// ---------- Affinage : passer par la voie à quai réellement utilisée (iRail) dans chaque gare ----------
// Graphe de toutes les voies (blocs OSM), Dijkstra sur arcs orientés sans rebroussement, de gare en gare.
const QF = RET ? '/irail-quais-retour.json' : '/irail-quais.json';
export const refine = { used: false, stations: [], switches: [] };
const QUAIS = fs.existsSync(dir + QF) ? JSON.parse(fs.readFileSync(dir + QF, 'utf8')).quais : null;
const blocs = fs.readdirSync(dir).filter((f) => /^bloc\d+\.json$/.test(f));
if (QUAIS && blocs.length) {
  const els = new Map();
  for (const f of blocs) for (const e of JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8')).elements) if (e.tags && (e.tags.railway === 'rail' || e.tags.railway === 'switch' || /station|halt/.test(e.tags.railway || '') || e.tags.railway === 'platform' || e.tags.public_transport === 'platform')) els.set(e.type + e.id, e);
  const rails = [...els.values()].filter((e) => e.type === 'way' && e.tags.railway === 'rail' && e.geometry);
  for (const w of j.elements.filter((e) => e.type === 'way')) if (!els.has('way' + w.id)) rails.push(w);
  const G = new Map(), GP = new Map(), GW = new Map();
  for (const w of rails) w.nodes.forEach((id, i) => {
    GP.set(id, P(w.geometry[i].lat, w.geometry[i].lon));
    if (i) { const a = w.nodes[i - 1]; for (const [p, q] of [[a, id], [id, a]]) { if (!G.has(p)) G.set(p, []); G.get(p).push(q); } GW.set(a + ':' + id, w); GW.set(id + ':' + a, w); }
  });
  const switchNodes = new Set([...els.values()].filter((e) => e.type === 'node' && e.tags.railway === 'switch').map((e) => e.id));
  const cost = (w) => { const t = w.tags; if (t.usage === 'main') return 1; if (t.service === 'crossover') return 1.6; if (t.service === 'siding') return 4; if (t.service === 'yard') return 8; return 3; };
  // gares et voie choisie
  const NAMES = ['Mons', 'Jemappes', 'Quaregnon', 'Saint-Ghislain', 'Ville-Pommerœul', 'Harchies', 'Blaton', 'Péruwelz', 'Callenelle', 'Maubray', 'Antoing', 'Tournai'];
  if (RET) NAMES.reverse();
  const norm = (s) => s.replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  const stNodes = [...els.values()].filter((e) => e.type === 'node' && /station|halt/.test(e.tags.railway || ''));
  const wps = [];
  for (const name of NAMES) {
    const q = QUAIS[name] || {}; const quai = Object.entries(q).sort((a, b) => b[1] - a[1] || isNaN(a[0]) - isNaN(b[0]))[0]?.[0] || '1';
    const sn = stNodes.find((n) => norm(n.tags.name || '').startsWith(norm(name)));
    if (!sn) { refine.stations.push({ name, quai, ok: false }); continue; }
    const [sx, sy] = P(sn.lat, sn.lon);
    // voie dont railway:track_ref = quai, la plus proche de la gare
    let best = null, bd = 1e18, how = 'track_ref';
    for (const w of rails) {
      const refs = String(w.tags['railway:track_ref'] || '').split(';');
      if (!refs.includes(quai)) continue;
      for (const id of w.nodes) { const [x, y] = GP.get(id); const d = (x - sx) ** 2 + (y - sy) ** 2; if (d < bd && d < 450 ** 2) { bd = d; best = id; } }
    }
    if (best == null) {
      // repli : voie principale la plus proche du quai OSM portant ce numéro, sinon la plus proche de la gare
      how = 'quai OSM';
      const pl = [...els.values()].filter((e) => e.type === 'way' && (e.tags.railway === 'platform' || e.tags.public_transport === 'platform') && String(e.tags.ref || '').split(';').includes(quai));
      let px = sx, py = sy, pd = 1e18;
      for (const w of pl) for (const p of w.geometry) { const [x, y] = P(p.lat, p.lon); const d = (x - sx) ** 2 + (y - sy) ** 2; if (d < pd && d < 500 ** 2) { pd = d; px = x; py = y; } }
      if (pd === 1e18) how = 'gare (estimé)';
      const cand = [];
      for (const [id, [x, y]] of GP) { const ws = (G.get(id) || []).map((m) => GW.get(id + ':' + m)); if (!ws.some((w) => w.tags.usage === 'main')) continue; const d = (x - px) ** 2 + (y - py) ** 2; if (d < 60 ** 2) cand.push([d, id]); }
      cand.sort((a, b) => a[0] - b[0]);
      // une voie par direction : on garde des candidats sur des voies différentes
      const seenW = new Set(); best = [];
      for (const [, id] of cand) { const w = GW.get(id + ':' + G.get(id)[0]); if (seenW.has(w.id)) continue; seenW.add(w.id); best.push(id); }
      if (!best.length) best = null;
    }
    wps.push(best); refine.stations.push({ name, quai, how, node: best });
  }
  // Dijkstra orienté (tas binaire) entre waypoints consécutifs
  const ang = (p, n, m) => { const [x0, y0] = GP.get(p), [x1, y1] = GP.get(n), [x2, y2] = GP.get(m); const ax = x1 - x0, ay = y1 - y0, bx = x2 - x1, by = y2 - y1; return (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) + 1e-9); };
  function leg(A, B, dirHint) {
    const heap = []; const push = (it) => { heap.push(it); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const dist = new Map(), prev = new Map();
    for (const m of G.get(A) || []) {
      if (dirHint) { const [x0, y0] = GP.get(A), [x1, y1] = GP.get(m); if ((x1 - x0) * dirHint[0] + (y1 - y0) * dirHint[1] < 0) continue; }
      const k = A + '>' + m; const [x0, y0] = GP.get(A), [x1, y1] = GP.get(m); const d = Math.hypot(x1 - x0, y1 - y0) * cost(GW.get(A + ':' + m)); dist.set(k, d); push([d, A, m]);
    }
    while (heap.length) {
      const [d, p, n] = pop(); const k = p + '>' + n; if (d > dist.get(k)) continue;
      if (n === B) { const out = [n]; let kk = k; while (kk) { const [pp] = kk.split('>').map(Number); out.unshift(pp); kk = prev.get(kk); } return out; }
      for (const m of G.get(n) || []) {
        if (m === p || ang(p, n, m) < 0.72) continue;
        const [x1, y1] = GP.get(n), [x2, y2] = GP.get(m); const nk = n + '>' + m;
        const nd = d + Math.hypot(x2 - x1, y2 - y1) * cost(GW.get(n + ':' + m));
        if (nd < (dist.get(nk) ?? 1e18)) { dist.set(nk, nd); prev.set(nk, k); push([nd, n, m]); }
      }
    }
    return null;
  }
  let full = [], ok = wps.every((w) => w != null);
  const C = wps.map((w) => (Array.isArray(w) ? w : [w]));
  let from = C[0][0];
  for (let i = 1; ok && i < C.length; i++) {
    let L = null;
    for (const to of C[i]) {
      const [ax, ay] = GP.get(from), [bx, by] = GP.get(to);
      const hint = full.length > 1 ? (() => { const [x0, y0] = GP.get(full[full.length - 2]), [x1, y1] = GP.get(full[full.length - 1]); return [x1 - x0, y1 - y0]; })() : [bx - ax, by - ay];
      L = leg(from, to, hint);
      if (L) { refine.stations[i].node = to; break; }
    }
    if (!L) { console.error('pas de chemin', refine.stations[i - 1].name, '->', refine.stations[i].name); ok = false; break; }
    full = full.concat(full.length ? L.slice(1) : L);
    from = full[full.length - 1];
  }
  if (ok) {
    // prolongement : du point de départ de la voie actuelle jusqu'à Mons n'est pas nécessaire (on part de Mons)
    path = full; refine.used = true;
    // prolongement le long des voies réelles : 600 m avant le départ, 800 m après le terminus
    const prolonger = (a, b, but) => { // a -> b : sens de sortie ; renvoie les nœuds suivants
      const out = []; let L = 0;
      while (L < but) {
        let best = null, bc = 0.9;
        for (const m of G.get(b) || []) { if (m === a) continue; const c = ang(a, b, m) - (GW.get(b + ':' + m).tags.usage === 'main' ? 0 : 0.004); if (c > bc) { bc = c; best = m; } }
        if (best == null) break;
        const [x1, y1] = GP.get(b), [x2, y2] = GP.get(best); L += Math.hypot(x2 - x1, y2 - y1); out.push(best); a = b; b = best;
      }
      return out;
    };
    const apres = prolonger(path[path.length - 2], path[path.length - 1], 800);
    const avant = prolonger(path[1], path[0], 600).reverse();
    refine.avant = avant.length;
    path = avant.concat(path, apres);
    // aiguillages franchis : nœuds switch du chemin où l'on change de voie (way différent avant/après)
    for (let i = 1; i < path.length - 1; i++) {
      const w1 = GW.get(path[i - 1] + ':' + path[i]), w2 = GW.get(path[i] + ':' + path[i + 1]);
      if (switchNodes.has(path[i]) || (w1 && w2 && w1.id !== w2.id && (G.get(path[i]) || []).length > 2)) refine.switches.push(i);
    }
    pos.clear(); for (const [id, p] of GP) pos.set(id, p);
    wayOf.clear(); for (const [k, w] of GW) wayOf.set(k, w);
    refine.pathEdges = new Set(); for (let i = 1; i < path.length; i++) { refine.pathEdges.add(path[i - 1] + ':' + path[i]); refine.pathEdges.add(path[i] + ':' + path[i - 1]); }
    refine.switchNodes = refine.switches.map((i) => path[i]);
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
// lissage (moyenne glissante +-30 m, 2 passes ; +-10 m autour des aiguillages pris en déviation)
let s = out;
const fen = new Array(out.length).fill(6);
{
  let L = 0; const cum = [0];
  for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(L); }
  for (const i of refine.switches) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const d = Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])));
    if (d < 0.025) continue;
    const k = Math.round(cum[i] / STEP);
    for (let j = Math.max(0, k - 14); j <= Math.min(out.length - 1, k + 14); j++) fen[j] = Math.min(fen[j], 2 + Math.max(0, Math.round((Math.abs(j - k) - 8) / 1.5)));
  }
}
for (let pass = 0; pass < 2; pass++) {
  const n = [];
  for (let i = 0; i < s.length; i++) {
    const r = Math.min(fen[i], i, s.length - 1 - i);
    let sx = 0, sy = 0, c = 0;
    for (let k = -r; k <= r; k++) { const p = s[Math.min(s.length - 1, Math.max(0, i + k))]; sx += p[0]; sy += p[1]; c++; }
    n.push([sx / c, sy / c]);
  }
  s = n;
}
export const track = { pts: s, maxspeed: outV, step: STEP, LAT0, LON0, KX, KY, nodePos: pos, noeuds: path };
if (process.argv.includes('--noeuds')) fs.writeFileSync(process.argv[process.argv.indexOf('--noeuds') + 1], JSON.stringify(path));
else if ((process.argv[1] || '').endsWith('trace.mjs')) {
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
