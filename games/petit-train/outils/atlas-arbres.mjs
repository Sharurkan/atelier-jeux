// Range les photos d'arbres (blender/arbres.py) dans un atlas, avec les deux sapins Poly Haven déjà présents.
//   node games/petit-train/outils/atlas-arbres.mjs  ->  assets/arbres.webp (PC), arbres-leger.webp (tablette), arbres.json
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const sharp = createRequire(import.meta.url)('sharp');
sharp.concurrency(2);
const B = (f) => fileURLToPath(new URL('./brut/arbres/' + f, import.meta.url)), A = (f) => fileURLToPath(new URL('../assets/' + f, import.meta.url));
const mes = JSON.parse(fs.readFileSync(B('mesures.json'))), vieux = JSON.parse(fs.readFileSync(B('ancien.json')));
const L = [];
for (const n of Object.keys(mes)) for (let v = 0; v < 8; v++) { const m = await sharp(B(`${n}_${v}.png`)).metadata(); L.push({ n, v, w: m.width, h: m.height, src: B(`${n}_${v}.png`) }); }
for (const n of ['sapin_a', 'sapin_b']) {
  const s = vieux.sprites[n];
  mes[n] = { largeur: s.largeur, hauteur: s.hauteur, bas: s.bas, rayon: s.rayon };
  for (let v = 0; v < 8; v++) {
    const [x, y, w, h] = s.vues[v], W = 2048, r = { left: Math.round(x * W), top: Math.round((1 - y - h) * W), width: Math.round(w * W), height: Math.round(h * W) };
    const f = B(`${n}_${v}.png`);
    await sharp(B('ancien.webp')).extract(r).modulate({ saturation: 0.62, brightness: 0.92 }).png().toFile(f);
    L.push({ n, v, w: r.width, h: r.height, src: f, fixe: 1 });
  }
}
// rangées par hauteur ; plus grande échelle qui tient dans 4096
const T = 4096, M = 6;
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
// vide entre les arbres : brun moyen
for (let i = 0; i < px.length; i += 4) if (!px[i + 3] && !(px[i] | px[i + 1] | px[i + 2])) { px[i] = 84; px[i + 1] = 76; px[i + 2] = 64; }
const im = () => sharp(px, { raw: { width: T, height: T, channels: 4 } });
const a = await im().webp({ quality: 72, alphaQuality: 80, exact: true, effort: 5 }).toFile(A('arbres.webp'));
const b = await im().resize(2048, 2048, { kernel: 'cubic' }).webp({ quality: 70, alphaQuality: 75, exact: true, effort: 5 }).toFile(A('arbres-leger.webp'));
fs.writeFileSync(A('arbres.json'), JSON.stringify({ sprites: mes }));
console.log(Math.round(a.size / 1024), 'Ko', Math.round(b.size / 1024), 'Ko');
await im().flatten({ background: '#c4ccd4' }).resize(1600).jpeg().toFile(B('planche.jpg'));
