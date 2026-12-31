// Peint les zones qui bougent d'un dieu (ailes, cheveux, tissu, bras armé…), adoucies, dans une petite image lue par pantins-mythes.js.
// node outils/mythes/masques.mjs air [apercu.png]. Trois cases de 256 px côte à côte, une zone par couleur : 9 zones.
import sharp from 'sharp'; import { fileURLToPath } from 'node:url';
const DEST = fileURLToPath(new URL('../../assets/mythes/', import.meta.url));
const T = 1024, C = 256;
// chaque zone : contour, flou (px), et au besoin un dégradé [x0, y0, x1, y1] de 0 à 1 le long duquel elle bouge de plus en plus
const ZONES = { air: [
  { p: '0,0 330,0 400,190 432,285 400,330 330,330 230,290 0,190', f: 14, d: [425, 285, 300, 190] },
  { p: '0,700 0,420 170,310 290,285 370,335 402,350 385,430 335,520 250,560 110,700', f: 12, d: [410, 360, 290, 380] },
  { p: '1024,0 1024,330 860,320 730,330 640,340 600,300 640,120 720,0', f: 14, d: [610, 300, 740, 190] },
  { p: '600,340 700,335 722,215 790,205 900,280 1000,480 1000,700 850,920 690,930 760,600 770,480 640,470 600,400', f: 12, d: [600, 370, 760, 400] },
  { p: '500,150 600,150 710,200 710,330 560,340 520,290 520,230', f: 10, d: [515, 220, 690, 250] },
  { p: '545,510 700,540 810,540 810,680 740,700 740,880 540,840 480,700 400,720 360,690 380,560 430,520', f: 14, d: [470, 520, 690, 760] },
  { p: '345,420 425,420 412,470 405,500 300,640 230,860 0,920 0,860 150,640 300,560 335,520', f: 9, d: [424, 380, 385, 470] },
  { p: '380,20 570,20 570,150 700,170 720,340 560,330 505,262 470,262 430,240 400,160', f: 10, d: [495, 275, 490, 225] },
  { p: '340,0 700,0 700,360 640,420 640,600 560,590 540,440 420,440 395,540 330,540 330,300', f: 26, d: [480, 480, 480, 300] },
] };
const id = process.argv[2], out = Buffer.alloc(C * 3 * C * 3);
for (const [n, z] of ZONES[id].entries()) {
  const [a, b, c, d] = z.d, m = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${a}" y1="${b}" x2="${c}" y2="${d}"><stop offset="0" stop-color="#000"/><stop offset=".5" stop-color="#777"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><rect width="${T}" height="${T}"/><polygon points="${z.p}" fill="url(#g)"/></svg>`)).blur(z.f).resize(C, C).removeAlpha().extractChannel(0).raw().toBuffer();
  for (let i = 0; i < C * C; i++) out[((i / C | 0) * C * 3 + (i % C) + C * (n / 3 | 0)) * 3 + n % 3] = m[i];
}
const im = sharp(out, { raw: { width: C * 3, height: C, channels: 3 } });
await im.clone().webp({ lossless: true }).toFile(`${DEST}${id}-zones.webp`);
if (process.argv[3]) await im.png().toFile(process.argv[3]);
