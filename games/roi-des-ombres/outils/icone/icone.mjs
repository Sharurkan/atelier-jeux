// Icône du jeu : dessinée en code, sortie dans public/icons/roi-*.png. node games/roi-des-ombres/outils/icone/icone.mjs [planche.png]
import { chromium } from 'playwright'; import sharp from 'sharp'; import { fileURLToPath } from 'node:url';
const SORT = fileURLToPath(new URL('../../../../public/icons/', import.meta.url));
const miroir = (d) => `<path d="${d}"/><path d="${d}" transform="matrix(-1 0 0 1 1024 0)"/>`;
const flamme = (x, y, h, l, p) => `M${x},${y} C${x - l},${y - h * 0.35} ${x + p},${y - h * 0.55} ${x + p * 1.6},${y - h} C${x + p + l * 0.9},${y - h * 0.55} ${x + l * 1.1},${y - h * 0.35} ${x + l},${y} Z`;
// Couronne : cinq lames, la plus haute au centre.
const COURONNE = 'M286,452 L238,214 L352,338 L396,150 L462,316 L512,70 L562,316 L628,150 L672,338 L786,214 L738,452 Q512,392 286,452 Z';
const CASQUE = 'M290,440 Q512,376 734,440 L752,560 L716,716 L618,812 L560,900 L512,936 L464,900 L406,812 L308,716 L272,560 Z';
const OEIL = 'M322,592 L484,652 L462,694 Q382,700 338,652 Z';
const svg = (fond, k, dy = 0) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>
<radialGradient id="f" cx=".5" cy=".52" r=".72"><stop offset="0" stop-color="#5b2be0"/><stop offset=".42" stop-color="#2a1277"/><stop offset=".78" stop-color="#0d0730"/><stop offset="1" stop-color="#050312"/></radialGradient>
<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9f6ff"/><stop offset=".35" stop-color="#6fb4ff"/><stop offset="1" stop-color="#5a22d8"/></linearGradient>
<linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1246"/><stop offset=".6" stop-color="#0a0620"/><stop offset="1" stop-color="#03020b"/></linearGradient>
<linearGradient id="a" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7a2bff"/><stop offset=".6" stop-color="#4a7bff"/><stop offset="1" stop-color="#7ff0ff"/></linearGradient>
<filter id="b1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="46"/></filter><filter id="b2" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="20"/></filter><filter id="b3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter></defs>
${fond}<g transform="translate(512 ${512 + dy}) scale(${k}) translate(-512 -512)">
<g fill="url(#a)" opacity=".55" filter="url(#b1)">${miroir(flamme(250, 900, 760, 120, -30))}<circle cx="512" cy="560" r="300"/></g>
<g fill="url(#a)" opacity=".92" filter="url(#b3)">${miroir(flamme(216, 1120, 800, 92, -40))}${miroir(flamme(320, 1120, 640, 90, -110))}${miroir(flamme(110, 1140, 560, 72, -6))}</g>
<g fill="#160a3c">${miroir('M60,1700 L170,1040 L236,800 L330,760 L420,860 L512,960 L512,1700 Z')}</g><g fill="none" stroke="#6f7dff" stroke-width="12" stroke-linejoin="round">${miroir('M66,1700 L176,1040 L240,806 L330,764 L420,862')}</g>
<path d="${CASQUE}" fill="#7a3dff" filter="url(#b2)"/><path d="${CASQUE}" fill="url(#k)" stroke="#8f6bff" stroke-width="12" stroke-linejoin="round"/>
<g fill="#2b1a6b">${miroir('M300,470 L344,566 L330,700 L402,792 L312,708 L286,560 Z')}${miroir('M512,470 L494,640 L472,780 L512,900 Z')}</g>
<g fill="none" stroke="#4e36b8" stroke-width="9" stroke-linecap="round">${miroir('M512,470 L492,650 L470,780 L512,900')}${miroir('M420,770 L456,800 M428,810 L458,834')}</g>
<g fill="#3fd8ff" filter="url(#b2)" opacity=".95">${miroir(OEIL)}</g><g fill="#5a5cff" filter="url(#b1)" opacity=".8">${miroir(OEIL)}</g><g fill="#eafcff" stroke="#59e2ff" stroke-width="9" stroke-linejoin="round">${miroir(OEIL)}</g>
<path d="${COURONNE}" fill="#4f7dff" filter="url(#b2)" opacity=".9"/><path d="${COURONNE}" fill="url(#c)" stroke="#120a34" stroke-width="16" stroke-linejoin="round"/>
<g fill="#2c1590" opacity=".55"><path d="M512,70 L562,316 L628,150 L672,338 L786,214 L738,452 Q630,420 512,418 Z" opacity=".55"/></g>
<path d="M286,452 Q512,392 738,452 L742,486 Q512,424 282,486 Z" fill="#cfe9ff" stroke="#120a34" stroke-width="12" stroke-linejoin="round"/><path d="M512,392 L546,436 L512,486 L478,436 Z" fill="#a34dff" stroke="#120a34" stroke-width="12"/><path d="M512,408 L530,434 L512,440 L494,434 Z" fill="#f0dcff"/>
</g></svg>`;
const plein = '<rect width="1024" height="1024" fill="url(#f)"/>'; const rond = '<rect width="1024" height="1024" rx="210" fill="url(#f)"/>';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
const rend = async (s) => { await p.setContent(`<body style="margin:0;background:transparent">${s}`); return p.screenshot({ omitBackground: true }); };
const masque = '<style>svg{clip-path:inset(0 round 210px)}</style>';
const [coins, entier, sur, petit] = [await rend(masque + svg(rond, 1.02, 14)), await rend(svg(plein, 0.96, 8)), await rend(svg(plein, 0.76, 4)), await rend(masque + svg(rond, 1.3, 40))]; await b.close(); // sur : zone sûre des icônes découpées d'Android
const sorties = [['16', petit, 16], ['32', petit, 32], ['48', petit, 48], ['192', coins, 192], ['512', coins, 512], ['maskable-192', sur, 192], ['maskable-512', sur, 512], ['apple-180', entier, 180], ['1024', entier, 1024]];
for (const [n, i, t] of sorties) await sharp(i).resize(t, t, { kernel: 'lanczos3' }).png({ compressionLevel: 9, palette: t > 100, quality: 92 }).toFile(`${SORT}roi-${n}.png`);
if (process.argv[2]) { const o = []; let x = 10; for (const [i, t] of [[coins, 420], [sur, 192], [coins, 96], [petit, 48], [petit, 32], [petit, 16]]) { o.push({ input: await sharp(i).resize(t, t).toBuffer(), left: x, top: 10 }); x += t + 16; } const m = await sharp(sur).resize(192, 192).composite([{ input: Buffer.from('<svg width="192" height="192"><circle cx="96" cy="96" r="96"/></svg>'), blend: 'dest-in' }]).png().toBuffer(); o.push({ input: m, left: 446, top: 220 }); await sharp({ create: { width: 900, height: 440, channels: 3, background: '#c8ccd8' } }).composite(o).png().toFile(process.argv[2]); }
