// Rattache chaque commerce réel (brut/commerces.json) à son bâtiment : node commerces-compacts.mjs → ../assets/commerces.json
// { types: [...], liste: [[nom, type, bâtiment à l'aller, au retour]] } ; -1 : hors du décor de ce sens
import fs from 'node:fs';
const D = JSON.parse(fs.readFileSync('brut/commerces.json')), liste = new Map();
const SENS = ['ligne', 'ligne-retour'].map((nom) => {
  const L = JSON.parse(fs.readFileSync(`../assets/${nom}.json`)), b = fs.readFileSync(`../assets/${nom}.bin`), e = L.index.find((q) => q.name === 'buildings');
  const B = new Float32Array(b.buffer.slice(b.byteOffset + e.off, b.byteOffset + e.off + e.len * 4)), O = L.origin, { fe, fn } = L.rot, KX = Math.cos((O.lat * Math.PI) / 180) * 111320;
  const I = fs.readFileSync(`../assets/batiments${nom === 'ligne' ? '' : '-retour'}.bin`), G = new Map();
  for (let i = 0; i < B.length / 8; i++) { if (!B[i * 8 + 6]) continue; const k = `${Math.floor(B[i * 8 + 1] / 60)},${Math.floor(B[i * 8 + 2] / 60)}`; if (!G.has(k)) G.set(k, []); G.get(k).push(i); }
  return (la, lo) => {
    const E = (lo - O.lon) * KX - (O.e || 0), n = (la - O.lat) * 110540 - (O.n || 0), x = E * fn - n * fe, z = -(E * fe + n * fn);
    let m = 9, r = -1;
    for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const i of G.get(`${Math.floor(x / 60) + a},${Math.floor(z / 60) + c}`) || []) {
      const [, bx, bz, w, d, an] = B.subarray(i * 8), C = Math.cos(an), S = Math.sin(an), dx = x - bx, dz = z - bz, p = Math.max(0, Math.abs(dx * C + dz * S) - w / 2), q = Math.max(0, Math.abs(-dx * S + dz * C) - d / 2);
      const v = Math.hypot(p, q) + (w * d < 30 ? 6 : 0) + (I[i * 8 + 3] & 8 ? 0 : 2);
      if (v < m) { m = v; r = i; }
    }
    return r;
  };
});
// un seul commerce par bâtiment : le plus parlant d'abord
const POIDS = { supermarket: 9, fuel: 8, pharmacy: 8, bakery: 8, butcher: 7, cafe: 7, pub: 7, bar: 7, fast_food: 7, restaurant: 6, bank: 6, florist: 6, convenience: 6, vacant: 0 };
const types = [], vus = [new Map(), new Map()];
const C = D.filter((e) => e.la && (e.t.shop || e.t.craft || /^(restaurant|cafe|bar|pub|fast_food|pharmacy|bank|fuel|post_office|ice_cream)$/.test(e.t.amenity || ''))).map((e) => { const t = e.t.shop === 'yes' ? 'divers' : e.t.shop || e.t.amenity || 'artisan'; return { e, t, v: (POIDS[t] ?? 4) + (e.t.name ? 1 : 0) }; }).sort((a, b) => b.v - a.v);
for (const { e, t } of C) {
  const ids = SENS.map((f, k) => { const i = f(e.la, e.lo); return i >= 0 && !vus[k].has(i) ? i : -1; });
  if (ids[0] < 0 && ids[1] < 0) continue;
  ids.forEach((i, k) => i >= 0 && vus[k].set(i, 1));
  if (!types.includes(t)) types.push(t);
  const nom = t === 'vacant' ? '' : (e.t.name || '').slice(0, 34);
  liste.set(liste.size, [nom, types.indexOf(t), ...ids]);
}
fs.writeFileSync('../assets/commerces.json', JSON.stringify({ types, liste: [...liste.values()] }));
console.log(liste.size, fs.statSync('../assets/commerces.json').size, types.length, types.join(' '));
