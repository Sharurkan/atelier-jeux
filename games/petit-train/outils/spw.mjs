// Télécharge le couloir de la ligne dans les services d'images du SPW (licence CC-BY 4.0, voir assets/CREDITS.txt) :
// photo aérienne (ortho printemps 2025) et photo infrarouge. Le relief vient des fichiers laser (laser.mjs).
// Peu de grandes images, une à la fois, gardées dans outils/brut/spw/ (pas dans le dépôt).
//   node games/petit-train/outils/spw.mjs
import fs from 'node:fs';
const B = 'https://geoservices.wallonie.be/arcgis/rest/services/';
const ICI = new URL('./brut/spw/', import.meta.url);
fs.mkdirSync(ICI, { recursive: true });
export const PX = 1.5, N = 2048; // mètres par pixel, taille d'une image
export const MLAT = 111200, LAT0 = 50.53, MLON = 111320 * Math.cos((LAT0 * Math.PI) / 180);
export const DLA = (N * PX) / MLAT, DLO = (N * PX) / MLON; // taille d'une image en degrés
const COUCHES = {
  ortho: ['IMAGERIE/ORTHO_2025_PRINTEMPS', 'jpgpng'], ir: ['IMAGERIE/ORTHO_2025_PRINTEMPS_IR', 'jpgpng'],
};
export function liste(points) { // points : [lat, lon] le long de la voie
  const S = new Set();
  for (const [la, lo] of points) for (const a of [-700, 0, 700]) for (const b of [-700, 0, 700]) S.add(`${Math.floor((la + a / MLAT) / DLA)}_${Math.floor((lo + b / MLON) / DLO)}`);
  return [...S].sort();
}
// le serveur garde des degrés carrés : l'image déborde au nord et au sud de la zone demandée
export const cadreImage = (t) => { const [i, j] = t.split('_').map(Number), m = (i + 0.5) * DLA; return [j * DLO, m - DLO / 2, (j + 1) * DLO, m + DLO / 2]; };
export const cadre = (t) => { const [i, j] = t.split('_').map(Number); return [j * DLO, i * DLA, (j + 1) * DLO, (i + 1) * DLA]; };
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const chemin = JSON.parse(fs.readFileSync(new URL('./brut/spw/chemin.json', import.meta.url)));
  const L = liste(chemin);
  console.log(L.length, 'zones');
  for (const c of Object.keys(COUCHES)) for (const t of L) {
    const [s, format] = COUCHES[c], f = new URL(`${c}-${t}.png`, ICI);
    if (fs.existsSync(f)) continue;
    const P = new URLSearchParams({ bbox: cadre(t).join(), bboxSR: 4326, imageSR: 4326, size: `${N},${N}`, format, f: 'image', transparent: 'false' });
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
