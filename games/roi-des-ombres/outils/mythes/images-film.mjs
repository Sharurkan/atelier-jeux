// Sort toutes les images d'une vidéo (16 images par seconde) et une planche pour les regarder.
// Depuis la racine : node games/roi-des-ombres/outils/mythes/images-film.mjs <video.mp4> <dossier>
import { chromium } from 'playwright'; import sharp from 'sharp'; import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
const [, , video, dossier, ips = '16'] = process.argv; mkdirSync(dossier, { recursive: true });
let nav; for (const channel of ['msedge', 'chrome']) { try { nav = await chromium.launch({ channel }); break; } catch { /* l'autre navigateur */ } }
if (!nav) throw new Error('Il faut Edge ou Chrome pour lire la vidéo');
const page = await nav.newPage();
const n = await page.evaluate(async ([b64, ips]) => {
  const v = window.v = document.createElement('video'); v.muted = true; v.src = 'data:video/mp4;base64,' + b64;
  await new Promise((ok, non) => { v.onloadeddata = ok; v.onerror = () => non(new Error('vidéo illisible')); });
  window.c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
  return Math.round(v.duration * ips);
}, [readFileSync(video).toString('base64'), +ips]);
const I = [];
for (let i = 0; i < n; i++) {
  const d = await page.evaluate(async (t) => { await new Promise((ok) => { v.onseeked = ok; v.currentTime = t; }); c.getContext('2d').drawImage(v, 0, 0); return c.toDataURL('image/png').split(',')[1]; }, (i + 0.5) / ips);
  const b = Buffer.from(d, 'base64'); writeFileSync(`${dossier}/${String(i).padStart(3, '0')}.png`, b); I.push(b);
}
await nav.close();
const col = 7, T = 270, li = Math.ceil(n / col);
await sharp({ create: { width: col * T, height: li * T, channels: 3, background: '#000' } }).composite(await Promise.all(I.map(async (b, i) => ({ input: await sharp(b).resize(T, T).toBuffer(), left: (i % col) * T, top: Math.floor(i / col) * T })))).png().toFile(`${dossier}/planche.png`);
console.log(n, 'images');
