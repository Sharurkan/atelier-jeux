// Range les photos d'arbres (outils/arbres_ete.py) dans un atlas de 2048 px, bords colorés pour éviter les liserés.
//   node games/vroum-ville/outils/atlas-arbres.mjs  ->  assets/arbres.webp, arbres.json
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const sharp = createRequire(import.meta.url)('sharp');
sharp.concurrency(2);
const B = (f) => '.snaps/arbres-brut/' + f, A = (f) => fileURLToPath(new URL('../assets/' + f, import.meta.url));
const mes = JSON.parse(fs.readFileSync(B('mesures.json')));
const L = [];
for (const n of Object.keys(mes)) for (let v = 0; v < 8; v++) { const m = await sharp(B(`${n}_${v}.png`)).metadata(); L.push({ n, v, w: m.width, h: m.height, src: B(`${n}_${v}.png`) }); }
// rangées par hauteur ; plus grande échelle qui tient dans 2048
const T = 2048, M = 6;
function poser(k) {
  const P = L.map((e) => ({ ...e, W: Math.round(e.w * (e.fixe ? 1 : k)), H: Math.round(e.h * (e.fixe ? 1 : k)) })).sort((a, b) => b.H - a.H || a.n.localeCompare(b.n) || a.v - b.v);
  let x = M, y = M, hr = 0;
  for (const p of P) { if (x + p.W + M > T) { x = M; y += hr + M; hr = 0; } p.x = x; p.y = y; x += p.W + M; hr = Math.max(hr, p.H); }
  return [P, y + hr + M];
}
let k = 1; while (poser(k)[1] > T) k -= 0.005;
const [P, bas] = poser(k);
console.log('échelle', k.toFixed(3), 'rempli', bas);
const px = Buffer.alloc(T * T * 4);
for (const p of P) {
  const d = await sharp(p.src).ensureAlpha().resize(p.W, p.H, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer();
  // couleur moyenne sous les pixels vides : pas de liseré sombre de loin
  let s = [0, 0, 0], n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; }
  s = s.map((v) => v / Math.max(1, n));
  for (let y = 0; y < p.H; y++) for (let x = 0; x < p.W; x++) {
    const i = (y * p.W + x) * 4, o = ((p.y + y) * T + p.x + x) * 4, a = d[i + 3];
    const t = Math.min(1, a / 160);
    for (let c = 0; c < 3; c++) px[o + c] = s[c] + (d[i + c] - s[c]) * t;
    px[o + 3] = a;
  }
  (mes[p.n].vues ||= [])[p.v] = [p.x / T, 1 - (p.y + p.H) / T, p.W / T, p.H / T].map((v) => +v.toFixed(6));
}
// vide entre les arbres : vert moyen
for (let i = 0; i < px.length; i += 4) if (!px[i + 3] && !(px[i] | px[i + 1] | px[i + 2])) { px[i] = 84; px[i + 1] = 112; px[i + 2] = 52; }
const im = () => sharp(px, { raw: { width: T, height: T, channels: 4 } });
const a = await im().webp({ quality: 72, alphaQuality: 80, exact: true, effort: 5 }).toFile(A('arbres.webp'));
fs.writeFileSync(A('arbres.json'), JSON.stringify({ sprites: mes }));
console.log(Math.round(a.size / 1024), 'Ko');
await im().flatten({ background: '#c4ccd4' }).resize(1600).jpeg().toFile(B('planche.jpg'));
