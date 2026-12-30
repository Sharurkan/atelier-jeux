// node planche.mjs <dossier> <sortie.png> [taille] : tout ce qui est sculpté, sur une image
import sharp from 'sharp'; import { existsSync } from 'node:fs'; import { BETES } from './betes.mjs';
const [,, D, out, T = '360'] = process.argv, t = +T; const N = Object.keys(BETES).filter((n) => existsSync(`${D}/${n}-0.png`)); const R = Math.ceil(N.length / 6);
const I = await Promise.all(N.map(async (n, i) => ({ input: await sharp(`${D}/${n}-0.png`).resize(t, t, { fit: 'contain', background: '#0000' }).png().toBuffer(), left: (i % 6) * t, top: (i / 6 | 0) * t })));
await sharp({ create: { width: 6 * t, height: R * t, channels: 3, background: '#3a3f66' } }).composite(I).png().toFile(out);
