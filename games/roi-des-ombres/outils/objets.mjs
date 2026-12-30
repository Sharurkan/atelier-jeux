// node objets.mjs <dossier> : range les armes et les coffres sculptés dans assets/objets (rognés, réduits)
import sharp from 'sharp'; import { existsSync } from 'node:fs';
const src = process.argv[2], out = new URL('../assets/objets/', import.meta.url).pathname;
for (const [f, nom, l, h] of [['coffre-0', 'coffre', 400, 400], ['coffre-1', 'coffre-ouvert', 400, 400], ['dore-0', 'dore', 400, 400], ['dore-1', 'dore-ouvert', 400, 400]]) {
  if (existsSync(`${src}/${f}.png`)) await sharp(`${src}/${f}.png`).resize(l, h).webp({ quality: 88 }).toFile(`${out}${nom}.webp`);
}
// la Mimique : ses six gueules puis le vrai coffre plein d'or, sur une planche de 3 × 3, cadrés au plus juste
if (existsSync(`${src}/mimique-g0.png`)) {
  const m = await sharp(`${src}/mimique-g0.png`).metadata(), u = m.width / 460, [L, H] = [336, 312];
  const cases = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => sharp(`${src}/mimique-g${i}.png`).extract({ left: Math.round(52 * u), top: Math.round(106 * u), width: Math.round(354 * u), height: Math.round(329 * u) }).resize(L, H).png().toBuffer()));
  await sharp({ create: { width: L * 3, height: H * 3, channels: 4, background: '#0000' } }).composite(cases.map((input, i) => ({ input, left: (i % 3) * L, top: (i / 3 | 0) * H }))).webp({ quality: 88 }).toFile(`${out}mimique.webp`);
}
if (existsSync(`${src}/marchand-0.png`)) await sharp(await sharp(`${src}/marchand-0.png`).trim().png().toBuffer()).resize({ height: 640 }).webp({ quality: 88 }).toFile(`${out}marchand.webp`);
const BETES = { ...(await import('./arme/betes.mjs')).BETES, ...(await import('./armes/betes.mjs')).BETES };
for (const id of Object.keys(BETES)) if (existsSync(`${src}/${id}-0.png`)) await sharp(`${src}/${id}-0.png`).resize(280, 560).webp({ quality: 88 }).toFile(`${out}arme-${id}.webp`);
