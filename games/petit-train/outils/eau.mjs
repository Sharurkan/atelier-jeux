// Plans d'eau, canaux et ouvrages de la voie (ponts-rails, tunnel) : lit brut/bloc*.json (OpenStreetMap, ODbL) et écrit ../assets/eau.json.
// node eau.mjs   (depuis outils/). Coordonnées : mètres (est, nord) depuis l'origine de la ligne, valables dans les deux sens.
import fs from 'fs';
const L = JSON.parse(fs.readFileSync('../assets/ligne.json')); const b = fs.readFileSync('../assets/ligne.bin');
const T = { Float32Array, Int16Array, Int32Array, Uint8Array };
const lire = (n) => { const e = L.index.find((q) => q.name === n); const K = T[e.type]; return new K(b.buffer.slice(b.byteOffset + e.off, b.byteOffset + e.off + e.len * K.BYTES_PER_ELEMENT)); };
const tr = lire('track'), relief = lire('relief'), prof = lire('profile'); const { fe, fn } = L.rot; const KX = Math.cos((L.origin.lat * Math.PI) / 180) * 111320;
const M = (p) => [(p.lon - L.origin.lon) * KX - L.origin.e, (p.lat - L.origin.lat) * 110540 - L.origin.n];
const ul = ([e, n]) => { const x = e * fn - n * fe, z = -(e * fe + n * fn); let m = 1e18, k = 0; for (let pas = 20, a = 0, c = tr.length / 2 - 1; pas; pas = pas > 1 ? 1 : 0) { for (let i = a; i <= c; i += pas) { const d = (tr[2 * i] - x) ** 2 + (tr[2 * i + 1] - z) ** 2; if (d < m) { m = d; k = i; } } a = Math.max(0, k - 20); c = Math.min(tr.length / 2 - 1, k + 20); } const a = Math.max(0, k - 1), c = Math.min(tr.length / 2 - 1, k + 1); const X = tr[2 * c] - tr[2 * a], Z = tr[2 * c + 1] - tr[2 * a + 1], h = Math.hypot(X, Z); return [k * L.step + ((x - tr[2 * k]) * X + (z - tr[2 * k + 1]) * Z) / h, ((z - tr[2 * k + 1]) * X - (x - tr[2 * k]) * Z) / h]; };
const elev = (u) => { const f = Math.min(prof.length - 1.001, Math.max(0, u / L.profStep)), k = Math.floor(f); return prof[k] + (prof[k + 1] - prof[k]) * (f - k); };
const alt = (p) => { const [u, l] = ul(p); const G = L.relief; const a = Math.min(G.nu - 1, Math.max(0, Math.round(u / G.du))), c = Math.min(G.nl - 1, Math.max(0, Math.round((l + G.half) / G.dl))); return relief[a * G.nl + c] * 0.1 + elev(u); };
const els = new Map(); for (let i = 0; i < 10; i++) for (const e of JSON.parse(fs.readFileSync(`brut/bloc${i}.json`)).elements) if (e.tags && (e.tags.natural === 'water' || /canal|river/.test(e.tags.waterway || '') || (e.tags.railway === 'rail' && (e.tags.bridge || e.tags.tunnel)))) els.set(e.type + e.id, e);
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const aire = (P) => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += (P[j][0] + P[i][0]) * (P[j][1] - P[i][1]); return a / 2; };
function anneaux(segs) { // raccorde les membres d'une relation, dans un sens ou dans l'autre
  const reste = segs.map((s) => s.slice()), out = [];
  while (reste.length) {
    const c = reste.shift();
    for (let ok = true; ok && dist(c[0], c[c.length - 1]) > 0.5;) { ok = false; for (let i = 0; i < reste.length; i++) { const s = reste[i]; const f = c[c.length - 1]; if (dist(s[0], f) < 0.5) c.push(...s.slice(1)); else if (dist(s[s.length - 1], f) < 0.5) c.push(...s.reverse().slice(1)); else continue; reste.splice(i, 1); ok = true; break; } }
    if (c.length > 3) out.push(c);
  }
  return out;
}
function simplifie(P, tol) { const g = new Uint8Array(P.length); g[0] = g[P.length - 1] = 1; const st = [[0, P.length - 1]]; while (st.length) { const [a, c] = st.pop(); let m = 0, k = -1; const X = P[c][0] - P[a][0], Y = P[c][1] - P[a][1], h = Math.hypot(X, Y); for (let i = a + 1; i < c; i++) { const d = h < 0.1 ? dist(P[i], P[a]) : Math.abs(X * (P[i][1] - P[a][1]) - Y * (P[i][0] - P[a][0])) / h; if (d > m) { m = d; k = i; } } if (m > tol) { g[k] = 1; st.push([a, k], [k, c]); } } return P.filter((_, i) => g[i]); }
const demi = (P, ax, v, s) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; const A = (a[ax] - v) * s >= 0, C = (c[ax] - v) * s >= 0; if (A) o.push(a); if (A !== C) { const t = (v - a[ax]) / (c[ax] - a[ax]); o.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); } } return o; };
const bassins = [];
for (const e of els.values()) if (e.tags.natural === 'water') {
  const A = e.type === 'way' ? (e.geometry ? [e.geometry.map(M)] : []) : anneaux((e.members || []).filter((m) => m.role !== 'inner' && m.geometry).map((m) => m.geometry.filter(Boolean).map(M)));
  for (const P of A) if (Math.abs(aire(P)) > 260) bassins.push({ P, canal: /canal|river|lock/.test(e.tags.water || '') });
}
// Haine et dérivations sans polygone : ruban
for (const e of els.values()) if (/canal|river/.test(e.tags.waterway || '') && e.geometry && !e.tags.tunnel) {
  const g = simplifie(e.geometry.map(M), 1.5); const dedans = (p) => bassins.some((q) => { let k = false; const P = q.P; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > p[1] !== P[j][1] > p[1] && p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; });
  if (g.filter(dedans).length > g.length / 2) continue;
  const w = (+e.tags.width || (e.tags.waterway === 'canal' ? 18 : 9)) / 2; const n = g.map((p, i) => { const a = g[Math.max(0, i - 1)], c = g[Math.min(g.length - 1, i + 1)], h = dist(a, c) || 1; return [(-(c[1] - a[1]) / h) * w, ((c[0] - a[0]) / h) * w]; });
  bassins.push({ P: [...g.map((p, i) => [p[0] + n[i][0], p[1] + n[i][1]]), ...g.map((p, i) => [p[0] - n[i][0], p[1] - n[i][1]]).reverse()], canal: true });
}
// découpe en cases de 120 m : le niveau suit les biefs ; garde ce qui est à moins de 1 200 m de la voie
const C = 120, out = []; const fr = (a, v) => Math.abs(a / C - Math.round(a / C)) < 1e-6;
for (const { P: P0, canal } of bassins) {
  const P = simplifie(P0, canal ? 1 : 2); const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  const Z = P0.filter((_, i) => i % Math.max(1, Math.floor(P0.length / 400)) === 0).map((p) => [p, alt(p)]);
  const etang = canal ? 0 : Z.map((z) => z[1]).sort((a, c) => a - c)[Z.length >> 2];
  for (let i = Math.floor(Math.min(...xs) / C); i <= Math.floor(Math.max(...xs) / C); i++) {
    const Q = demi(demi(P, 0, i * C, 1), 0, (i + 1) * C, -1); if (Q.length < 3) continue; const yq = Q.map((p) => p[1]);
    for (let j = Math.floor(Math.min(...yq) / C); j <= Math.floor(Math.max(...yq) / C); j++) {
      const c = [(i + 0.5) * C, (j + 0.5) * C]; const lc = ul(c); if (Math.abs(lc[1]) > 1200) continue;
      let R = demi(demi(Q, 1, j * C, 1), 1, (j + 1) * C, -1); if (R.length < 3 || Math.abs(aire(R)) < 8) continue; if (aire(R) < 0) R = R.reverse();
      let n = etang; if (canal) { for (let r = 250; ; r *= 1.6) { const V = Z.filter(([p]) => dist(p, c) < r).map((z) => z[1]).sort((a, d) => a - d); if (V.length > 5 || r > 4000) { n = V[Math.floor(V.length * 0.2)]; break; } } }
      out.push([Math.round(lc[0]), canal ? 1 : 0, Math.round((n - 0.9) * 10), ...R.flatMap((p) => [Math.round(p[0] * 10), Math.round(p[1] * 10)])]);
    }
  }
}
out.sort((a, c) => a[0] - c[0]);
// ponts et tunnel de notre ligne : [est, nord] des deux bouts
const rails = []; for (const e of els.values()) if (e.tags.railway === 'rail' && e.geometry) { const g = e.geometry.map(M), q = g.map(ul); if (q.some((p) => Math.abs(p[1]) < 2.2 && p[0] > 60 && p[0] < 49600)) { const a = q[0][0], c = q[q.length - 1][0]; if (!rails.some((r) => Math.abs(r.u - (a + c) / 2) < 12)) rails.push({ u: (a + c) / 2, t: e.tags.tunnel ? 1 : 0, p: [...g[0], ...g[g.length - 1]].map((v) => +v.toFixed(1)) }); } }
rails.sort((a, c) => a.u - c.u);
fs.writeFileSync('../assets/eau.json', JSON.stringify({ eau: out, rails: rails.map((r) => [r.t, ...r.p]) }));
console.log('pièces', out.length, fs.statSync('../assets/eau.json').size >> 10, 'Ko', rails.map((r) => `${r.t ? 'tunnel' : 'pont'} ${Math.round(r.u)}`).join(', '));
for (const u of [12887, 19059, 20975, 22963, 27928, 33320, 43060]) console.log(u, elev(u).toFixed(1), out.filter((o) => Math.abs(o[0] - u) < 160).map((o) => o[2] / 10 + ':' + o[1]).join(' '));
