// Prépare l'image de départ de chaque vidéo : le dieu déjà détouré, sur un fond uni facile à retirer, avec la place de lever son arme et d'ouvrir ses ailes.
// Depuis la racine : node games/roi-des-ombres/outils/mythes/marges.mjs : écrit outils/mythes/sources/large/<nom>.png et affiche le cadre de la vidéo dans l'image de 1024 (à mettre dans planche-film.mjs)
import sharp from 'sharp'; import { mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const ICI = fileURLToPath(new URL('./', import.meta.url)), A = ICI + '../../assets/mythes/'; mkdirSync(ICI + 'sources/large', { recursive: true });
// cote : côté du cadre, dans l'image de 1024 ; x, y : son coin ; fond : la couleur la plus loin de celles du dieu
export const CADRES = {
  air: { cote: 1560, x: -230, y: -390, fond: '#a4e2a8', bras: [[0, 400]] },
  terre: { cote: 1340, x: -190, y: -270, fond: '#7aa8ee', bras: [[80, 0]] },
  eau: { cote: 1400, x: -250, y: -300, fond: '#98e09a', bras: [[0, 384]] },
  feu: { cote: 1360, x: -160, y: -280, fond: '#b0dcba', bras: [[512, 370, 2], [0, 384]] },
  mort: { cote: 1400, x: -230, y: -300, fond: '#a4e2a8', bras: [[16, 0]] },
  vie: { cote: 1360, x: -190, y: -280, fond: '#6f9fe0', bras: [[96, 0]] },
};
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [id, C] of Object.entries(CADRES)) {
  const p = [{ input: `${A}${id}.webp`, left: -C.x, top: -C.y }, ...C.bras.map(([x, y, n]) => ({ input: `${A}${id}-bras${n ?? ''}.webp`, left: x - C.x, top: y - C.y }))];
  const g = await sharp({ create: { width: C.cote, height: C.cote, channels: 3, background: C.fond } }).composite(p).png().toBuffer();
  await sharp(g).resize(832, 832).png().toFile(`${ICI}sources/large/${id}.png`);
}
