// Abords des 12 gares (OpenStreetMap, ODbL) : escaliers, parkings, magasins, feux, passages piétons, parkings vélos, rues.
// node abords.mjs : télécharge dans brut/abords-*.json (une fois), puis écrit un résumé dans brut/abords.json
import fs from 'fs';
const L = JSON.parse(fs.readFileSync('../assets/ligne.json')); const b = fs.readFileSync('../assets/ligne.bin');
const tr = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + L.index[0].len * 4));
const { fe, fn } = L.rot; const KX = Math.cos((L.origin.lat * Math.PI) / 180) * 111320;
const R = 330; const out = {};
for (const s of L.stations) {
  const i = Math.round(Math.max(0, s.u - 90) / L.step); const x = tr[2 * i], z = tr[2 * i + 1];
  const e = x * fn - z * fe, n = -x * fe - z * fn; const lat = L.origin.lat + n / 110540, lon = L.origin.lon + e / KX;
  const f = `brut/abords-${s.name.normalize('NFD').replace(/[^A-Za-z]/g, '')}.json`;
  if (!fs.existsSync(f)) {
    const bb = [lon - R / KX, lat - R / 110540, lon + R / KX, lat + R / 110540].map((v) => v.toFixed(5)).join(',');
    const r = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${bb}`, { headers: { 'User-Agent': 'atelier-jeux/1.0' } });
    if (!r.ok) { console.log(s.name, r.status, (await r.text()).slice(0, 100)); continue; }
    fs.writeFileSync(f, await r.text()); await new Promise((k) => setTimeout(k, 2000));
  }
  const E = JSON.parse(fs.readFileSync(f)).elements; const N = new Map(E.filter((q) => q.type === 'node').map((q) => [q.id, q]));
  const geo = (q) => (q.type === 'node' ? [[q.lat, q.lon]] : q.nodes.map((k) => N.get(k)).filter(Boolean).map((p) => [p.lat, p.lon]));
  const O = { esc: [], asc: [], souterrain: [], parking: [], velo: [], magasin: [], feu: [], zebre: [], rue: [], abri: [] };
  for (const q of E) {
    const t = q.tags || {}; if (q.type === 'relation') continue; const g = geo(q); const p = { t, g };
    if (t.highway === 'steps') O.esc.push(p);
    else if (t.highway === 'elevator') O.asc.push(p);
    else if (/footway|path|cycleway|pedestrian/.test(t.highway || '') && (t.tunnel || t.bridge)) O.souterrain.push(p);
    else if (t.highway === 'traffic_signals') O.feu.push(p);
    else if (t.highway === 'crossing' || (t.highway === 'footway' && t.footway === 'crossing')) { if (q.type === 'node') O.zebre.push(p); }
    else if (q.type === 'way' && /^(primary|secondary|tertiary|residential|unclassified|trunk|service|living_street|pedestrian)(_link)?$/.test(t.highway || '')) O.rue.push(p);
    if (t.amenity === 'parking') O.parking.push(p);
    if (t.amenity === 'bicycle_parking') O.velo.push(p);
    if (t.name && (t.shop || /^(cafe|restaurant|bar|pub|fast_food|pharmacy|bank)$/.test(t.amenity || ''))) O.magasin.push(p);
    if (/shelter/.test(t.amenity || '') || /roof/.test(t.building || '')) O.abri.push(p);
  }
  out[s.name] = O; console.log(s.name, Object.entries(O).map(([k, v]) => k + ' ' + v.length).join(', '));
}
fs.writeFileSync('brut/abords.json', JSON.stringify(out));
