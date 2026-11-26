// Crée un jeu depuis un gabarit.
// Usage : npm run new -- <slug> <2d|3d> "Titre du jeu"
import { cpSync, existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';

const [rawSlug, tpl = '2d', ...titleParts] = process.argv.slice(2);
if (!rawSlug) {
  console.error('Usage : npm run new -- <slug> <2d|3d> "Titre du jeu"');
  process.exit(2);
}
if (!['2d', '3d'].includes(tpl)) {
  console.error(`Gabarit inconnu : ${tpl} (choix : 2d, 3d)`);
  process.exit(2);
}

const slug = rawSlug
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');
const title = titleParts.join(' ').trim() || rawSlug;
const dest = `games/${slug}`;

if (existsSync(dest)) {
  console.error(`✗ ${dest} existe déjà`);
  process.exit(1);
}

cpSync(`templates/${tpl}`, dest, { recursive: true });

const html = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const json = JSON.stringify(title).slice(1, -1);
const date = new Date().toISOString().slice(0, 10);

for (const f of readdirSync(dest)) {
  if (!/\.(html|js|json|md)$/.test(f)) continue;
  const p = `${dest}/${f}`;
  const out = readFileSync(p, 'utf8')
    .replaceAll('__TITLE_HTML__', html)
    .replaceAll('__TITLE_JSON__', json)
    .replaceAll('__TITLE_MD__', title)
    .replaceAll('__SLUG__', slug)
    .replaceAll('__DATE__', date);
  writeFileSync(p, out);
}

console.log(`✓ ${dest} créé (gabarit ${tpl})`);
console.log(`  Jouer   : npm run dev  puis  http://localhost:5173/games/${slug}/`);
console.log(`  Capture : npm run snap -- ${slug}`);
