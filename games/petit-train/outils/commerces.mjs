// Commerces et services le long de la ligne (OpenStreetMap, ODbL) : node commerces.mjs (depuis outils/) → brut/commerces.json
import fs from 'node:fs';
const L = JSON.parse(fs.readFileSync('../assets/ligne.json')), b = fs.readFileSync('../assets/ligne.bin');
const P = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + L.index[0].len * 4)), O = L.origin, { fe, fn } = L.rot, KX = Math.cos((O.lat * Math.PI) / 180) * 111320;
const N = P.length / 2, vus = new Map(), zones = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [0, 1, 2, 3, 4]; // zones à reprendre après un échec du serveur
if (process.argv.length > 2) JSON.parse(fs.readFileSync('brut/commerces.json')).forEach((e, i) => vus.set('a' + i, e));
for (const s of zones) {
  let la0 = 99, la1 = 0, lo0 = 99, lo1 = 0;
  for (let i = Math.floor((s * N) / 5); i < Math.floor(((s + 1) * N) / 5); i += 20) { const x = P[2 * i], z = P[2 * i + 1], e = x * fn - z * fe + (O.e || 0), n = -x * fe - z * fn + (O.n || 0), la = O.lat + n / 110540, lo = O.lon + e / KX; la0 = Math.min(la0, la); la1 = Math.max(la1, la); lo0 = Math.min(lo0, lo); lo1 = Math.max(lo1, lo); }
  const bb = [la0 - 0.004, lo0 - 0.006, la1 + 0.004, lo1 + 0.006].map((v) => v.toFixed(5)).join(',');
  const q = `[out:json][timeout:120][bbox:${bb}];(nwr[shop];nwr[amenity~"^(restaurant|cafe|bar|pub|fast_food|pharmacy|bank|fuel|post_office|ice_cream|library|townhall)$"];nwr[craft];nwr[highway=bus_stop];nwr[amenity~"^(bench|waste_basket|recycling|post_box)$"];);out center tags;`;
  for (let k = 0; k < 4; k++) {
    const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'User-Agent': 'atelier-jeux/1.0', 'Content-Type': 'application/x-www-form-urlencoded' } });
    if (r.ok) { for (const e of (await r.json()).elements) vus.set(e.type + e.id, { la: e.lat ?? e.center?.lat, lo: e.lon ?? e.center?.lon, t: e.tags }); console.log(s, 'ok'); break; }
    console.log(s, r.status); await new Promise((z) => setTimeout(z, 20000 * (k + 1)));
  }
  await new Promise((z) => setTimeout(z, 4000));
}
fs.writeFileSync('brut/commerces.json', JSON.stringify([...vus.values()]));
const c = {}; for (const v of vus.values()) { const k = v.t.shop ? 'shop' : v.t.amenity || v.t.highway || 'craft'; c[k] = (c[k] || 0) + 1; } console.log(vus.size, c);
