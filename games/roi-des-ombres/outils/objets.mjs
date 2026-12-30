// node objets.mjs <dossier> : range les armes et les coffres sculptés dans assets/objets (rognés, réduits)
import sharp from 'sharp'; import { existsSync } from 'node:fs';
const src = process.argv[2], out = new URL('../assets/objets/', import.meta.url).pathname;
for (const [f, nom, l, h] of [['coffre-0', 'coffre', 400, 400], ['coffre-1', 'coffre-ouvert', 400, 400], ['dore-0', 'dore', 400, 400], ['dore-1', 'dore-ouvert', 400, 400]]) {
  if (existsSync(`${src}/${f}.png`)) await sharp(`${src}/${f}.png`).resize(l, h).webp({ quality: 88 }).toFile(`${out}${nom}.webp`);
}
const BETES = { ...(await import('./arme/betes.mjs')).BETES, ...(await import('./armes/betes.mjs')).BETES };
for (const id of Object.keys(BETES)) if (existsSync(`${src}/${id}-0.png`)) await sharp(`${src}/${id}-0.png`).resize(280, 560).webp({ quality: 88 }).toFile(`${out}arme-${id}.webp`);
