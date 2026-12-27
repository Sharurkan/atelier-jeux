// Planche de contrôle : node planche.mjs sortie.png
import sharp from 'sharp'; import { readdirSync } from 'node:fs'; const A = new URL('../../assets/palais/', import.meta.url).pathname;
const l = readdirSync(A).filter((f) => /-[012]\.webp|gravats/.test(f)).sort(); const o = []; for (const [k, f] of l.entries()) o.push({ input: await sharp(A + f).resize(190, 240, { fit: 'inside' }).toBuffer(), left: (k % 9) * 196, top: Math.floor(k / 9) * 246 });
await sharp({ create: { width: 1764, height: Math.ceil(l.length / 9) * 246, channels: 3, background: '#3a3356' } }).composite(o).png().toFile(process.argv[2]);
