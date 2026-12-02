// Poids des jeux et de leurs fichiers, avec alertes selon le budget tablette (docs/performance.md).
//
// npm run poids              tous les jeux
// npm run poids -- <slug>    un seul jeu, avec la liste de ses 10 plus gros fichiers
// --strict                   code de sortie 1 si un budget est dépassé
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const BUDGET = { jeu: 25, modele: 2, texture: 1, son: 1 }; // en Mo
const TYPE = { '.glb': 'modele', '.gltf': 'modele', '.png': 'texture', '.jpg': 'texture', '.jpeg': 'texture', '.webp': 'texture', '.mp3': 'son', '.ogg': 'son', '.wav': 'son' };

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const slugs = args.filter((a) => !a.startsWith('--'));
const jeux = slugs.length ? slugs : readdirSync('games').filter((g) => existsSync(`games/${g}/index.html`));
const mo = (o) => (o / 1048576).toFixed(2).padStart(6) + ' Mo';

function fichiers(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? fichiers(p) : [{ p, o: statSync(p).size }];
  });
}

let depasse = false;
for (const slug of jeux) {
  const dir = `games/${slug}`;
  if (!existsSync(dir)) { console.error(`✗ jeu introuvable : ${dir}`); process.exit(2); }
  const fs = fichiers(dir).sort((a, b) => b.o - a.o);
  const total = fs.reduce((s, f) => s + f.o, 0);
  const alertes = fs.filter((f) => {
    const t = TYPE[extname(f.p).toLowerCase()];
    return t && f.o > BUDGET[t] * 1048576;
  });
  const trop = total > BUDGET.jeu * 1048576;
  depasse ||= trop || alertes.length > 0;
  console.log(`${trop || alertes.length ? '⚠' : '✓'} ${slug.padEnd(16)} ${mo(total)}  (budget ${BUDGET.jeu} Mo)`);
  if (slugs.length) for (const f of fs.slice(0, 10)) console.log(`    ${mo(f.o)}  ${f.p}`);
  for (const f of alertes) {
    const t = TYPE[extname(f.p).toLowerCase()];
    console.log(`    ⚠ ${f.p} : ${mo(f.o).trim()} > ${BUDGET[t]} Mo (${t})${t === 'modele' ? ' → npm run optimiser -- ' + f.p + ' (déjà fait ? essayer --simplifier 0.5)' : ''}`);
  }
}
if (strict && depasse) process.exit(1);
