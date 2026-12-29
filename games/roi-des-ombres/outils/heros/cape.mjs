// Le bord de la cape du Roi s'effaçait (fin de la capture d'écran) : il devient déchiré. À relancer seulement si roi-corps.webp est remplacé,
// puis `node detourer.mjs 5` et `6`, qui reprennent cette cape.
import sharp from 'sharp'; import * as P from './pieces.mjs';
const { L } = P, b = await P.charge('roi-corps.webp');
const DENTS = [[340, 40], [352, 14], [368, 30], [384, 8], [402, 34], [414, 20], [436, 58], [450, 16], [472, 10], [488, 40], [502, 22], [524, 62], [540, 18], [566, 30], [590, 12], [660, 12]];
for (let y = 340; y < 660; y++) {
  const i = DENTS.findIndex((d) => d[0] > y), [y0, x0] = DENTS[i - 1], [y1, x1] = DENTS[i], bord = x0 + (x1 - x0) * (y - y0) / (y1 - y0);
  for (let x = 0; x < 64; x++) { const k = (y * L + x) * 4 + 3, plein = Math.min(255, b[k] / Math.max(.04, Math.min(1, x / 40))); b[k] = Math.max(0, Math.min(1, (x - bord) / 1.6 + .5)) * plein; }
}
await P.png(b).webp({ quality: 92, alphaQuality: 97 }).toFile(new URL('../../assets/roi-corps.webp', import.meta.url).pathname);
