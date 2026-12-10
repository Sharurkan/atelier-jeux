// Découpe la ligne en blocs (bbox) et télécharge le décor OSM bloc par bloc (requêtes légères, reprises).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { track } from './trace.mjs';
const { pts, KX, KY, LAT0, LON0 } = track;
const N = 10, M = 1500; // 10 blocs, marge 1500 m (bâtiments filtrés plus tard à 500 m)
const per = Math.ceil(pts.length / N);
for (let b = 0; b < N; b++) {
  const f = `brut/bloc${b}.json`;
  if (fs.existsSync(f) && fs.readFileSync(f, 'utf8', { length: 1 })[0] === '{') { console.log('déjà', f); continue; }
  const seg = pts.slice(b * per, (b + 1) * per + 1);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of seg) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const bb = [LAT0 + (y0 - M) / KY, LON0 + (x0 - M) / KX, LAT0 + (y1 + M) / KY, LON0 + (x1 + M) / KX].map((v) => v.toFixed(5)).join(',');
  const q = `[out:json][timeout:300][bbox:${bb}];
(
  way["railway"~"^(rail|platform)$"];
  node["railway"~"^(station|halt|level_crossing|crossing|signal)$"];
  way["building"];
  way["natural"~"^(water|wood|scrub|wetland|spoil_heap)$"];
  relation["natural"="water"];
  way["waterway"~"^(canal|river)$"];
  way["landuse"~"^(forest|farmland|meadow|grass|quarry|industrial|residential|orchard|cemetery|allotments|landfill|retail|commercial)$"];
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified)$"];
  node["man_made"~"^(chimney|tower|mineshaft|water_tower|silo)$"];
  way["man_made"~"^(chimney|tower|mineshaft|silo|works)$"];
);
out geom qt;`;
  let ok = false;
  for (let t = 0, w = 15; t < 8 && !ok; t++, w *= 2) {
    try {
      execFileSync('curl', ['-s', '-m', '400', '-A', 'atelier-jeux/1.0', '--data-urlencode', 'data=' + q, 'https://overpass-api.de/api/interpreter', '-o', f]);
      ok = fs.readFileSync(f, 'utf8').trimStart()[0] === '{';
    } catch (e) { ok = false; }
    if (!ok) { console.log(`bloc ${b} essai ${t} raté, attente ${w}s`); execFileSync('sleep', [String(w)]); }
  }
  console.log(ok ? `bloc ${b} ok ${fs.statSync(f).size}` : `bloc ${b} ÉCHEC`);
}
