// Ce que chaque jeu demande à la tablette (docs/performance.md) : mémoire graphique et fluidité.
// Le poids à télécharger est affiché pour information : pas de plafond.
//
// npm run poids              tous les jeux
// npm run poids -- <slug>    un seul jeu, avec la liste de ses 10 plus gros fichiers
// --strict                   code de sortie 1 si un budget est dépassé
//
// Mémoire, appels et triangles viennent de la dernière capture tablette : npm run snap -- <slug> --mobile
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const BUDGET = {
  vram: [300, 'Mo de mémoire graphique', 'textures en KTX2 (npm run optimiser -- <fichier> --ktx2), images plus petites, moins d\'images à la fois'],
  calls: [150, 'appels de dessin', 'InstancedMesh, fusion du décor fixe'],
  tris: [500000, 'triangles', 'npm run optimiser -- <fichier> --simplifier 0.5, versions lointaines, quality.density'],
};

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const slugs = args.filter((a) => !a.startsWith('--'));
const jeux = slugs.length ? slugs : readdirSync('games').filter((g) => existsSync(`games/${g}/index.html`));
const mo = (o) => (o / 1048576).toFixed(2).padStart(6) + ' Mo';

const HORS_JEU = new Set(['outils', 'blender']); // ateliers de fabrication, jamais mis en ligne
function fichiers(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return HORS_JEU.has(e.name) ? [] : fichiers(p);
    return [{ p, o: statSync(p).size }];
  });
}

let depasse = false;
for (const slug of jeux) {
  const dir = `games/${slug}`;
  if (!existsSync(dir)) { console.error(`✗ jeu introuvable : ${dir}`); process.exit(2); }
  const fs = fichiers(dir).sort((a, b) => b.o - a.o);
  const total = fs.reduce((s, f) => s + f.o, 0);
  const rapport = `.snaps/${slug}/rapport-mobile.json`;
  const mesures = existsSync(rapport) ? JSON.parse(readFileSync(rapport, 'utf8')).resultats : [];
  const pire = {};
  for (const r of mesures) for (const k of Object.keys(BUDGET)) {
    const v = k === 'vram' ? r.vram?.total : r.debugInfo?.[k];
    if (v > 0) pire[k] = Math.max(pire[k] ?? 0, v);
  }
  const alertes = Object.entries(pire).filter(([k, v]) => v > BUDGET[k][0]);
  depasse ||= alertes.length > 0;
  const detail = Object.keys(pire).length ? Object.entries(pire).map(([k, v]) => `${Math.round(v).toLocaleString('fr')} ${BUDGET[k][1]}`).join(', ') : 'pas encore mesuré : npm run snap -- ' + slug + ' --mobile';
  console.log(`${alertes.length ? '⚠' : '✓'} ${slug.padEnd(16)} ${mo(total)} de fichiers | tablette : ${detail}`);
  if (slugs.length) for (const f of fs.slice(0, 10)) console.log(`    ${mo(f.o)}  ${f.p}`);
  for (const [k, v] of alertes) console.log(`    ⚠ ${Math.round(v).toLocaleString('fr')} ${BUDGET[k][1]}, budget ${BUDGET[k][0].toLocaleString('fr')} → ${BUDGET[k][2]}`);
}
if (strict && depasse) process.exit(1);
