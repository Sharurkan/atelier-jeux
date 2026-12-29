// node decoupe.mjs : recadre r0.png et r1.png ensemble et écrit assets/neant.webp et neant-attaque.webp
import sharp from 'sharp';
const A = new URL('../../assets/', import.meta.url).pathname, L = ['r0.png', 'r1.png']; let B = [1e9, 1e9, 0, 0];
for (const f of L) { const { data: d, info: { width: w, height: h } } = await sharp(f).raw().toBuffer({ resolveWithObject: true }); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) B = [Math.min(B[0], x), Math.min(B[1], y), Math.max(B[2], x), Math.max(B[3], y)]; }
const left = Math.max(0, B[0] - 3), top = Math.max(0, B[1] - 3);
for (const [i, f] of L.entries()) { const m = await sharp(f).extract({ left, top, width: B[2] - left + 1, height: B[3] - top + 1 }).resize({ width: 900 }).webp({ quality: 88, alphaQuality: 95 }).toFile(A + ['neant', 'neant-attaque'][i] + '.webp'); console.log(m.width, m.height, m.size); }
