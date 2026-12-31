// Image de départ des vidéos du héros : la tenue, un bâton rose à la place de l'arme, sur un fond uni.
// Le bâton dit où est la main et comment elle tourne : le jeu y pose ensuite l'arme choisie.
// Depuis la racine : node games/roi-des-ombres/outils/heros/film/depart.mjs <tenue> <sortie.png>
import sharp from 'sharp'; import { fileURLToPath } from 'node:url';
export const CADRE = { cote: 1480, x: -330, y: -400, fond: '#a4e2a8' }; // dans l'image de 706 x 1022
export const GRAND = { cote: 1180, x: -237, y: -110, fond: CADRE.fond }; // grands écrans : de plus près
export const BATON = '#ff1fd0', LONG = 400, BATON2 = '#00d8ff', COURT = 230; // les deux dagues : rose à droite, cyan à gauche
// La main avant : c'est elle qui frappe vers la gauche. Dans l'autre, la vidéo fait changer l'arme de main en plein coup.
const MAINS = { 5: { main: [285, 575], pointe: [70, 905], poing: [[256,543],[275,565],[279,576],[285,588],[287,601],[308,597],[316,569],[313,553],[297,566],[289,564],[291,543]] } };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , n, sortie] = process.argv, { main: [mx, my], pointe: [px, py], poing } = MAINS[n], C = CADRE, l = Math.hypot(px - mx, py - my), ux = (px - mx) / l, uy = (py - my) / l;
  const corps = await sharp(fileURLToPath(new URL(`../../../assets/tenues/${n}-corps.webp`, import.meta.url))).png().toBuffer();
  const svg = (s) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="706" height="1022">${s}</svg>`);
  const baton = svg(`<line x1="${mx - ux * 46}" y1="${my - uy * 46}" x2="${mx + ux * LONG}" y2="${my + uy * LONG}" stroke="${BATON}" stroke-width="20" stroke-linecap="round"/>`);
  const main = await sharp(corps).composite([{ input: svg(`<polygon points="${poing.map((p) => p.join()).join(' ')}"/>`), blend: 'dest-in' }]).png().toBuffer();
  const g = await sharp({ create: { width: C.cote, height: C.cote, channels: 3, background: C.fond } }).composite([corps, baton, main].map((input) => ({ input, left: -C.x, top: -C.y }))).png().toBuffer();
  await sharp(g).resize(832, 832).png().toFile(sortie);
}
