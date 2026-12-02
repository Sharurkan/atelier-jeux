// Compresse des modèles .glb avec gltf-transform (meshopt + textures WebP).
//
// npm run optimiser -- <fichier.glb | dossier> [options]
//   --essai           écrit dans .snaps/optim/ au lieu de remplacer (pour comparer)
//   --textures 1024   taille max des textures (défaut 1024, mobile)
//   --simplifier 0.5  réduit aussi les polygones (garde 50 % des sommets) — à vérifier à l'œil
//
// Réglages prudents (testés sur turbo-dino et vroum-ville) : pas de quantification de la
// géométrie (casse le code qui relit les sommets), pas de fusion d'objets, attributs gardés.
// Le gain vient surtout des textures (WebP, 1024 max) et du nettoyage.
// Limite connue : deux matériaux identiques sont fusionnés et l'un perd son nom. Si le code
// cherche un matériau par son nom (ex : 'peinture' des karts), lister le fichier dans
// <dossier>/.optimiser-sauf (un nom de fichier par ligne) : il ne sera pas touché.
// Les jeux doivent charger les modèles avec createGLTFLoader() de @kit/three.js
// (il sait lire la compression meshopt).
//
// Toujours vérifier après : npm run snap -- <slug> et regarder les captures.
import { execFileSync } from 'node:child_process';
import { statSync, readdirSync, mkdirSync, renameSync, unlinkSync, existsSync, readFileSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';

const args = process.argv.slice(2);
const opt = { essai: false, textures: '1024', simplifier: '' };
const cibles = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (!a.startsWith('--')) cibles.push(a);
  else if (a === '--essai') opt.essai = true;
  else if (a.slice(2) in opt) opt[a.slice(2)] = args[++i] ?? '';
  else { console.error(`Option inconnue : ${a}`); process.exit(2); }
}
if (!cibles.length) { console.error('Usage : npm run optimiser -- <fichier.glb | dossier> [--essai] [--textures 1024] [--simplifier 0.5]'); process.exit(2); }

const sauf = (f) => {
  const liste = join(dirname(f), '.optimiser-sauf');
  return existsSync(liste) && readFileSync(liste, 'utf8').split(/\r?\n/).map((l) => l.trim()).includes(basename(f));
};
const fichiers = cibles.flatMap((c) => statSync(c).isDirectory()
  ? readdirSync(c).filter((f) => f.endsWith('.glb')).map((f) => join(c, f))
  : [c]);

const mo = (o) => (o / 1048576).toFixed(2) + ' Mo';
let avantTotal = 0, apresTotal = 0;
for (const f of fichiers) {
  if (sauf(f)) { console.log(`- ${f} : dans .optimiser-sauf, ignoré`); continue; }
  const avant = statSync(f).size;
  const sortie = opt.essai ? join('.snaps/optim', dirname(f).replace(/[\\/]/g, '_'), basename(f)) : f + '.tmp.glb';
  mkdirSync(dirname(sortie), { recursive: true });
  const cmd = ['gltf-transform', 'optimize', f, sortie,
    '--compress', 'false', '--prune-attributes', 'false', '--prune-solid-textures', 'false', '--texture-compress', 'webp', '--texture-size', opt.textures,
    '--flatten', 'false', '--join', 'false', '--instance', 'false', '--palette', 'false',
    '--simplify', opt.simplifier ? 'true' : 'false'];
  if (opt.simplifier) cmd.push('--simplify-ratio', opt.simplifier, '--simplify-error', '0.001');
  try {
    execFileSync('npx', cmd, { stdio: 'pipe', shell: process.platform === 'win32' });
  } catch (e) {
    console.error(`✗ ${f} : ${String(e.stderr || e.message).split('\n').slice(-3).join(' ')}`);
    continue;
  }
  const apres = statSync(sortie).size;
  if (!opt.essai) {
    if (apres >= avant) { unlinkSync(sortie); console.log(`= ${f} : déjà optimal, inchangé`); continue; }
    renameSync(sortie, f);
  }
  avantTotal += avant; apresTotal += apres;
  console.log(`✓ ${f} : ${mo(avant)} → ${mo(apres)} (−${Math.round((1 - apres / avant) * 100)} %)`);
}
if (avantTotal) console.log(`\nTotal : ${mo(avantTotal)} → ${mo(apresTotal)}${opt.essai ? ' (essai, dans .snaps/optim/)' : ''}`);
