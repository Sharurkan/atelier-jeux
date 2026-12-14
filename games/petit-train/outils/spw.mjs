// Télécharge le couloir de la ligne dans les services d'images du SPW (licence CC-BY 4.0, voir assets/CREDITS.txt) :
// hauteur du sol (MNT), hauteur avec arbres et toits (MNS), photo aérienne (ortho printemps 2025).
// Peu de grandes images, une à la fois, gardées dans outils/brut/spw/ (pas dans le dépôt).
//   node games/petit-train/outils/spw.mjs
import fs from 'node:fs';
const B = 'https://geoservices.wallonie.be/arcgis/rest/services/';
const ICI = new URL('./brut/spw/', import.meta.url);
fs.mkdirSync(ICI, { recursive: true });
export const PX = 1.5, N = 2048; // mètres par pixel, taille d'une image
export const MLAT = 111200, LAT0 = 50.53, MLON = 111320 * Math.cos((LAT0 * Math.PI) / 180);
export const DLA = (N * PX) / MLAT, DLO = (N * PX) / MLON; // taille d'une image en degrés
// hauteurs en classes de 0,5 m : classe i = i / 2 + 5 m (couleur rouge = i)
const classes = Array.from({ length: 251 }, (_, i) => ({ classMaxValue: 5 + i / 2 + 0.25, symbol: { type: 'esriSFS', style: 'esriSFSSolid', color: [i, 255 - i, 128, 255] } }));
const hauteurs = JSON.stringify([{ id: 0, source: { type: 'mapLayer', mapLayerId: 0 }, drawingInfo: { renderer: { type: 'classBreaks', field: 'Value', minValue: -50, classBreakInfos: classes } } }]);
const COUCHES = {
  mnt: ['RELIEF/WALLONIE_MNT_2021_2022', 'png24', hauteurs], mns: ['RELIEF/WALLONIE_MNS_2021_2022', 'png24', hauteurs],
  ortho: ['IMAGERIE/ORTHO_2025_PRINTEMPS', 'jpgpng', null], ir: ['IMAGERIE/ORTHO_2025_PRINTEMPS_IR', 'jpgpng', null],
};
// images qui touchent le couloir (700 m de chaque côté)
export function tuiles() {
  const l = JSON.parse(fs.readFileSync(new URL('../assets/ligne.json', import.meta.url)));
  const T = new Float32Array(fs.readFileSync(new URL('../assets/ligne.bin', import.meta.url)).buffer.slice(0));
  return { l, T };
}
export function liste(points) { // points : [lat, lon] le long de la voie
  const S = new Set();
  for (const [la, lo] of points) for (const a of [-700, 0, 700]) for (const b of [-700, 0, 700]) S.add(`${Math.floor((la + a / MLAT) / DLA)}_${Math.floor((lo + b / MLON) / DLO)}`);
  return [...S].sort();
}
export const cadre = (t) => { const [i, j] = t.split('_').map(Number); return [j * DLO, i * DLA, (j + 1) * DLO, (i + 1) * DLA]; };
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const chemin = JSON.parse(fs.readFileSync(new URL('./brut/spw/chemin.json', import.meta.url)));
  const L = liste(chemin);
  console.log(L.length, 'zones');
  for (const c of Object.keys(COUCHES)) for (const t of L) {
    const [s, format, dyn] = COUCHES[c], f = new URL(`${c}-${t}.png`, ICI);
    if (fs.existsSync(f)) continue;
    const P = new URLSearchParams({ bbox: cadre(t).join(), bboxSR: 4326, imageSR: 4326, size: `${N},${N}`, format, f: 'image', transparent: 'false' });
    if (dyn) P.set('dynamicLayers', dyn);
    for (let k = 0; k < 4; k++) {
      const r = await fetch(B + s + '/MapServer/export', { method: 'POST', body: P }).catch((e) => ({ ok: false, statusText: e.message }));
      const type = r.ok && r.headers.get('content-type');
      if (type && type.startsWith('image')) { const b = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(f, b); console.log(c, t, type, Math.round(b.length / 1024), 'Ko'); break; }
      console.log('!!', c, t, r.status, r.ok ? (await r.text()).slice(0, 120) : r.statusText);
      await new Promise((z) => setTimeout(z, 4000 * (k + 1)));
    }
    await new Promise((z) => setTimeout(z, 1200));
  }
}
