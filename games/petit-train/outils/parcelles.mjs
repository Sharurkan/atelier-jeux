// Vraies parcelles agricoles le long de la ligne : « Parcellaire agricole anonyme 2022 » du SPW (CC-BY 4.0, voir assets/CREDITS.txt).
//   node games/petit-train/outils/parcelles.mjs      (après outils/spw.mjs : même découpage)
import fs from 'node:fs';
import { liste, cadre } from './spw.mjs';
const S = 'https://geoservices.wallonie.be/arcgis/rest/services/AGRICULTURE/SIGEC_PARC_AGRI_ANON__2022/MapServer/0/query';
const L = liste(JSON.parse(fs.readFileSync(new URL('./brut/spw/chemin.json', import.meta.url))));
const tout = new Map();
for (const t of L) for (let off = 0; ; ) {
  const P = new URLSearchParams({ geometry: cadre(t).join(), geometryType: 'esriGeometryEnvelope', inSR: 4326, outSR: 4326, spatialRel: 'esriSpatialRelIntersects', outFields: '*', returnGeometry: 'true', geometryPrecision: 6, maxAllowableOffset: 0.00001, resultOffset: off, f: 'json' });
  const r = await (await fetch(S, { method: 'POST', body: P })).json();
  if (r.error) { console.log(t, r.error); break; }
  for (const f of r.features) tout.set(f.attributes.OBJECTID, f);
  off += r.features.length;
  if (!r.exceededTransferLimit || !r.features.length) { console.log(t, off); break; }
  await new Promise((z) => setTimeout(z, 600));
}
fs.writeFileSync(new URL('./brut/spw/parcelles.json', import.meta.url), JSON.stringify([...tout.values()]));
console.log(tout.size, 'parcelles');
const h = {};
for (const f of tout.values()) { const k = Object.entries(f.attributes).filter(([n]) => /CULT|NOM|CODE/i.test(n)).map((e) => e[1]).join(' '); h[k] = (h[k] || 0) + 1; }
console.log(Object.entries(h).sort((a, b) => b[1] - a[1]).slice(0, 60));
console.log([...tout.values()][0].attributes);
