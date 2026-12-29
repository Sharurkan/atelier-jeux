// Icône du jeu : le visage du roi (assets/roi-corps.webp) devant des rayons violets. Sortie dans public/icons/roi-*.png. node games/roi-des-ombres/outils/icone/icone.mjs [planche.png]
import { chromium } from 'playwright'; import sharp from 'sharp'; import { fileURLToPath } from 'node:url';
const SORT = fileURLToPath(new URL('../../../../public/icons/', import.meta.url));
const ROI = fileURLToPath(new URL('../../assets/roi-corps.webp', import.meta.url));
const roi = 'data:image/png;base64,' + (await sharp(ROI).extract({ left: 90, top: 0, width: 600, height: 620 }).resize({ width: 1800, kernel: 'lanczos3' }).sharpen({ sigma: 2.2, m1: 0.6, m2: 2.2 }).png().toBuffer()).toString('base64');
const lueur = (x, y, r, c, o = 1) => `<div style="position:absolute;left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;background:radial-gradient(circle,${c},transparent 68%);opacity:${o};mix-blend-mode:screen"></div>`;
const rayons = (x, y, c, n = 22) => `<svg style="position:absolute;inset:0" width="1024" height="1024">${Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + 0.1 * Math.sin(i * 7), d = 0.035 + 0.03 * Math.abs(Math.sin(i * 3.1)), p = (k) => `${x + 1500 * Math.cos(k)},${y + 1500 * Math.sin(k)}`; return `<path d="M${x},${y} L${p(a - d)} L${p(a + d)} Z" fill="${c}"/>`; }).join('')}</svg>`;
const contour = [['5px', 0], ['-5px', 0], [0, '-5px']].map(([x, y]) => `drop-shadow(${x} ${y} 0 #d9b8ff)`).join(' ');
// k : taille du roi, (x, y) : le point de l'image mis au centre
const page = (k, x, y) => `<body style="margin:0;width:1024px;height:1024px;overflow:hidden;position:relative;background:radial-gradient(circle at 50% 42%,#7a3dff,#1a0b46 72%)">${rayons(560, 420, '#b58cff22')}${lueur(560, 400, 560, '#9a5cff')}
<div style="position:absolute;left:0;top:0;transform-origin:0 0;transform:translate(512px,512px) scale(${k}) translate(${-x}px,${-y}px);width:1024px;height:1024px"><img src="${roi}" style="position:absolute;left:-425px;top:-20px;width:2150px;filter:${contour} drop-shadow(0 0 40px #b06bff) brightness(1.12)">${lueur(471, 496, 75, '#ff2a4a', 0.8)}${lueur(561, 463, 75, '#ff2a4a', 0.8)}</div>
<div style="position:absolute;inset:0;background:linear-gradient(transparent 68%,#05030c 100%)"></div>`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
const rend = async (...q) => { await p.setContent(page(...q)); await p.waitForFunction(() => document.images[0].complete); return p.screenshot(); };
const coupe = (im, r) => sharp(im).composite([{ input: Buffer.from(`<svg width="1024" height="1024"><rect width="1024" height="1024" rx="${r}"/></svg>`), blend: 'dest-in' }]).png().toBuffer();
const entier = await rend(1, 512, 512); const sur = await rend(0.76, 530, 470); const serre = await rend(1.42, 530, 400); await b.close(); // sur : zone sûre des icônes découpées d'Android
const coins = await coupe(entier, 210); const petit = await coupe(serre, 210);
const sorties = [['16', petit, 16], ['32', petit, 32], ['48', petit, 48], ['192', coins, 192], ['512', coins, 512], ['maskable-192', sur, 192], ['maskable-512', sur, 512], ['apple-180', entier, 180], ['1024', entier, 1024]];
for (const [n, i, t] of sorties) await sharp(i).resize(t, t, { kernel: 'lanczos3' }).png({ compressionLevel: 9, palette: t > 100, quality: 92 }).toFile(`${SORT}roi-${n}.png`);
if (process.argv[2]) { const o = []; let x = 10; for (const [i, t] of [[coins, 420], [sur, 192], [coins, 96], [petit, 48], [petit, 32], [petit, 16]]) { o.push({ input: await sharp(i).resize(t, t).toBuffer(), left: x, top: 10 }); x += t + 16; } o.push({ input: await sharp(await coupe(sur, 512)).resize(192, 192).toBuffer(), left: 446, top: 220 }); await sharp({ create: { width: 900, height: 440, channels: 3, background: '#c8ccd8' } }).composite(o).png().toFile(process.argv[2]); }
