// Ajuste l'emprise des bâtiments de ligne.bin pour que deux voisins ne se croisent plus (murs et toits l'un dans l'autre).
//   node emprises.mjs   (depuis outils/, après ligne-reelle.mjs et avant batiments.mjs ; on peut le relancer sans risque)
// ligne-reelle.mjs entoure chaque bâtiment OpenStreetMap d'un rectangle : trop grand pour une forme en L ou de biais.
//   1. chaque rectangle se resserre sur le corps principal du vrai contour ;
//   2. les rectangles qui se croisent encore reculent jusqu'au mur commun, du côté qui perd le moins de vraie surface ;
//   3. une maison qui déborde sur la chaussée recule jusqu'au bord de la rue (après abords-compacts.mjs) ;
//   4. un bâtiment presque entièrement dans un autre disparaît (hauteur 0). L'ordre et le nombre ne changent pas.
// Un rectangle ne fait que rétrécir : voies, quais et gares restent dégagés.
import fs from 'node:fs';
import { coins, aire, coupe, croisement, Cases, chaussees } from './rect.mjs';
const TOL = 0.25, MINI = 1.8; // m : croisement toléré, plus petit côté
const els = new Map();
for (const f of fs.readdirSync('brut').filter((f) => /^(bloc\d|abords-).*json$/.test(f))) {
  const E = JSON.parse(fs.readFileSync('brut/' + f)).elements, N = new Map(E.filter((e) => e.type === 'node').map((e) => [e.id, e]));
  for (const e of E) { if (e.type !== 'way' || !e.tags?.building) continue; const g = e.geometry || e.nodes?.map((k) => N.get(k)).filter(Boolean); if (g?.length > 3 && !(els.get(e.id)?.length >= g.length)) els.set(e.id, g); }
}
const abords = JSON.parse(fs.readFileSync('../assets/abords.json'));
const com = JSON.parse(fs.readFileSync('../assets/commerces.json')).liste;
for (const nom of ['ligne', 'ligne-retour']) {
  const L = JSON.parse(fs.readFileSync(`../assets/${nom}.json`)), b = fs.readFileSync(`../assets/${nom}.bin`), e = L.index.find((q) => q.name === 'buildings');
  const brut = `brut/emprises-${nom}.bin`; // rectangles d'origine
  if (!L.emprises || !fs.existsSync(brut)) { if (L.emprises) throw new Error(`${brut} absent : relancer ligne-reelle.mjs`); fs.writeFileSync(brut, b.subarray(e.off, e.off + e.len * 4)); }
  const raw = fs.readFileSync(brut), B = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), NB = B.length / 8;
  const O = L.origin, { fe, fn } = L.rot, KX = Math.cos((O.lat * Math.PI) / 180) * 111320;
  const W = (p) => { const E = (p.lon - O.lon) * KX - (O.e || 0), n = (p.lat - O.lat) * 110540 - (O.n || 0); return [E * fn - n * fe, -(E * fe + n * fn)]; };
  const osm = new Map();
  for (const g of els.values()) { let P = g.map(W); const f = P[0], l = P[P.length - 1]; if (Math.hypot(f[0] - l[0], f[1] - l[1]) < 0.01) P = P.slice(0, -1); if (P.length < 3) continue; if (aire(P) < 0) P.reverse(); const m = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]), k = Math.floor(m[0] / 30) * 100003 + Math.floor(m[1] / 30); if (!osm.has(k)) osm.set(k, []); osm.get(k).push({ P, m }); }
  const boutique = new Set(com.map((c) => c[nom === 'ligne' ? 2 : 3]));
  const R = [], s0 = [];
  let serres = 0;
  for (let i = 0; i < NB; i++) {
    const [, x, z, w, d, ang] = B.subarray(i * 8, i * 8 + 8), c = Math.cos(ang), s = Math.sin(ang);
    const r = { i, x0: x, z0: z, c, s, ang, b: [-w / 2, w / 2, -d / 2, d / 2], h: B[i * 8 + 6], P: null };
    let m = 1e9;
    for (let a = -1; a < 2; a++) for (let q = -1; q < 2; q++) for (const o of osm.get((Math.floor(x / 30) + a) * 100003 + Math.floor(z / 30) + q) || []) {
      if (Math.abs(o.m[0] - x) > 14 || Math.abs(o.m[1] - z) > 14) continue;
      const Q = o.P.map((p) => [(p[0] - x) * c + (p[1] - z) * s, -(p[0] - x) * s + (p[1] - z) * c]), xs = Q.map((p) => p[0]), zs = Q.map((p) => p[1]);
      const v = Math.abs(Math.min(...xs) + w / 2) + Math.abs(Math.max(...xs) - w / 2) + Math.abs(Math.min(...zs) + d / 2) + Math.abs(Math.max(...zs) - d / 2);
      if (v < m) { m = v; r.P = Q; }
    }
    if (m > 3) r.P = null;
    s0.push(w * d);
    if (r.P && r.P.length > 4 && aire(r.P) / (w * d) < 0.95) { // resserré sur le corps principal
      const cand = (k, bas, haut) => { const v = [...new Set(r.P.map((p) => Math.round(p[k] * 5) / 5))].filter((q) => q > bas + 0.3 && q < haut - 0.3).sort((p, q) => p - q); while (v.length > 8) v.splice(1 + (v.length >> 1), 1); return v; };
      const X = [-w / 2, ...cand(0, -w / 2, w / 2), w / 2], Z = [-d / 2, ...cand(1, -d / 2, d / 2), d / 2];
      let best = -1e9, bb = r.b;
      for (let a = 0; a < X.length; a++) for (let a2 = a + 1; a2 < X.length; a2++) for (let q = 0; q < Z.length; q++) for (let q2 = q + 1; q2 < Z.length; q2++) {
        const A = (X[a2] - X[a]) * (Z[q2] - Z[q]);
        if (A < best || X[a2] - X[a] < Math.min(3, w) - 0.01 || Z[q2] - Z[q] < Math.min(3, d) - 0.01) continue;
        const n = aire(coupe(r.P, [[X[a], Z[q]], [X[a2], Z[q]], [X[a2], Z[q2]], [X[a], Z[q2]]])), v = n - 0.9 * (A - n);
        if (v > best) { best = v; bb = [X[a], X[a2], Z[q], Z[q2]]; }
      }
      if (bb !== r.b) { r.b = bb.slice(); serres++; }
    }
    R.push(r);
  }
  const rect = (r) => { const [a0, a1, b0, b1] = r.b, a = (a0 + a1) / 2, q = (b0 + b1) / 2; return { x: r.x0 + r.c * a - r.s * q, z: r.z0 + r.s * a + r.c * q, w: a1 - a0, d: b1 - b0, ang: r.ang }; };
  for (const s of L.stations || []) if (s.bat && s.name !== 'Mons') R.push({ i: -1, fixe: true, x0: s.bat.x, z0: s.bat.z, c: Math.cos(s.bat.ang), s: Math.sin(s.bat.ang), ang: s.bat.ang, b: [-s.bat.w / 2, s.bat.w / 2, -s.bat.d / 2, s.bat.d / 2], h: 9, P: null });
  const G = new Cases(30);
  R.forEach((r, k) => { r.k = k; r.r = rect(r); G.mettre(r.r, k); });
  const vrai = (r, b) => { const A = (b[1] - b[0]) * (b[3] - b[2]); return r.P ? aire(coupe(r.P, [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]])) + 0.15 * A : A; };
  let rues = 0, caches0 = 0;
  for (let t = 0, n = 1; n && t < 5; t++) {
    n = 0;
    for (const c of chaussees(abords, L)) for (const k of G.voisins(c)) {
      const r = R[k];
      if (r.fixe || r.mort || croisement(r.r, c) <= 0.1) continue;
      const I = coupe(coins(r.r), coins(c));
      if (I.length < 3) continue;
      const J = I.map(([x, z]) => [(x - r.x0) * r.c + (z - r.z0) * r.s, -(x - r.x0) * r.s + (z - r.z0) * r.c]), v0 = vrai(r, r.b);
      let o = null;
      for (let q = 0; q < 4; q++) { const v = J.map((m) => m[q >> 1]), b2 = r.b.slice(); b2[q] = q & 1 ? Math.min(...v) : Math.max(...v); if (b2[1] - b2[0] < MINI || b2[3] - b2[2] < MINI) continue; const p = v0 - vrai(r, b2); if (!o || p < o.p) o = { p, b2 }; }
      if (!o) { r.mort = true; caches0++; continue; } // plus rien hors de la rue
      r.b = o.b2; r.r = rect(r); rues++; n++;
    }
  }
  const file = R.map((r) => r.k);
  let reculs = 0, caches = 0;
  const cacher = (r) => { r.mort = true; caches++; };
  for (let t = 0; t < file.length && t < 4e6; t++) {
    const p = R[file[t]];
    if (p.mort) continue;
    for (const k of G.voisins(p.r)) {
      const q = R[k];
      if (p.mort) break;
      if (q === p || q.mort || (p.fixe && q.fixe) || croisement(p.r, q.r) <= TOL) continue;
      const I = coupe(coins(p.r), coins(q.r));
      if (I.length < 3) continue;
      const opt = [];
      for (const r of [p, q]) {
        if (r.fixe) continue;
        const w = r.b[1] - r.b[0], d = r.b[3] - r.b[2], J = I.map(([x, z]) => [(x - r.x0) * r.c + (z - r.z0) * r.s, -(x - r.x0) * r.s + (z - r.z0) * r.c]), v0 = vrai(r, r.b), poids = boutique.has(r.i) ? 4 : 1;
        for (let c = 0; c < 4; c++) { const v = J.map((m) => m[c >> 1]), b2 = r.b.slice(); b2[c] = c & 1 ? Math.min(...v) : Math.max(...v); const ap = [b2[1] - b2[0], b2[3] - b2[2]]; if (ap[0] < Math.min(MINI, w) || ap[1] < Math.min(MINI, d)) continue; const perte = v0 - vrai(r, b2); opt.push({ r, b2, perte: perte * poids, part: perte / (v0 || 1) }); }
        opt.push({ r, b2: null, perte: v0 * 1.15 * poids + 2, part: 1 });
      }
      opt.sort((a, c) => a.perte - c.perte);
      const o = opt[0];
      if (!o.b2) { cacher(o.r); continue; }
      o.r.b = o.b2; o.r.r = rect(o.r); reculs++;
      file.push(o.r.k, p.k, q.k);
    }
  }
  const out = B.slice();
  let sA = 0, s1 = 0;
  for (let i = 0; i < NB; i++) { const r = R[i]; sA += s0[i]; if (r.mort) { out[i * 8 + 6] = 0; out[i * 8 + 3] = out[i * 8 + 4] = 0.1; continue; } out[i * 8 + 1] = r.r.x; out[i * 8 + 2] = r.r.z; out[i * 8 + 3] = r.r.w; out[i * 8 + 4] = r.r.d; s1 += r.r.w * r.r.d; }
  let reste = 0;
  for (const r of R) if (!r.mort) for (const k of G.voisins(r.r)) if (k > r.k && !R[k].mort && croisement(r.r, R[k].r) > TOL) reste++;
  Buffer.from(out.buffer).copy(b, e.off);
  fs.writeFileSync(`../assets/${nom}.bin`, b);
  fs.writeFileSync(`../assets/${nom}.json`, JSON.stringify({ ...L, emprises: 1 }));
  console.log(nom, NB, 'contours', R.filter((r) => r.P).length, 'resserrés', serres, 'reculs rue', rues, 'sur la rue', caches0, 'reculs', reculs, 'retirés', caches, 'boutiques retirées', [...boutique].filter((i) => R[i]?.mort).length, 'croisements restants', reste, `surface ${Math.round((100 * s1) / sA)} %`);
}
