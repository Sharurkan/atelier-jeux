// Compresse des modèles .glb avec gltf-transform (meshopt + textures WebP).
//
// npm run optimiser -- <fichier.glb | dossier> [options]
//   --essai           écrit dans .snaps/optim/ au lieu de remplacer (pour comparer)
//   --textures 1024   taille max des textures (défaut 1024, mobile)
//   --simplifier 0.5  réduit aussi les polygones (garde 50 % des sommets) — à vérifier à l'œil
//   --ktx2            textures KTX2 : fichier un peu plus lourd, mais 4 à 8 fois moins de mémoire graphique.
//                     Le jeu doit charger avec createGLTFLoader(null, { ktx2: createKTX2Loader(renderer) }).
//                     Demande KTX-Software (gratuit, github.com/KhronosGroup/KTX-Software) : dans le PATH, KTX_BIN ou C:\DEV\outils\ktx\bin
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
import { fileURLToPath } from 'node:url';
import { statSync, readdirSync, mkdirSync, renameSync, unlinkSync, existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, basename, dirname, delimiter } from 'node:path';
import { constants, setPriority, tmpdir } from 'node:os';

const args = process.argv.slice(2);
const opt = { essai: false, textures: '1024', simplifier: '', ktx2: false };
const cibles = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (!a.startsWith('--')) cibles.push(a);
  else if (a === '--essai') opt.essai = true;
  else if (a === '--ktx2') opt.ktx2 = true;
  else if (a.slice(2) in opt) opt[a.slice(2)] = args[++i] ?? '';
  else { console.error(`Option inconnue : ${a}`); process.exit(2); }
}
if (!cibles.length) { console.error('Usage : npm run optimiser -- <fichier.glb | dossier> [--essai] [--textures 1024] [--simplifier 0.5] [--ktx2]'); process.exit(2); }
setPriority(constants.priority.PRIORITY_LOW); // passe après tout le reste

if (opt.ktx2) {
  const dossiers = [process.env.KTX_BIN, 'C:/DEV/outils/ktx/bin', ...(process.env.PATH || '').split(delimiter)].filter(Boolean);
  const trouve = dossiers.find((d) => existsSync(join(d, 'ktx.exe')) || existsSync(join(d, 'ktx')));
  if (!trouve) { console.error('KTX-Software introuvable (programme « ktx »). Page officielle : https://github.com/KhronosGroup/KTX-Software/releases'); process.exit(2); }
  process.env.PATH = trouve + delimiter + process.env.PATH;
}

const sauf = (f) => {
  const liste = join(dirname(f), '.optimiser-sauf');
  return existsSync(liste) && readFileSync(liste, 'utf8').split(/\r?\n/).map((l) => l.trim()).includes(basename(f));
};
const fichiers = cibles.flatMap((c) => statSync(c).isDirectory()
  ? readdirSync(c).filter((f) => f.endsWith('.glb')).map((f) => join(c, f))
  : [c]);

const CLI = fileURLToPath(new URL('../node_modules/@gltf-transform/cli/bin/cli.js', import.meta.url));
const gltf = (a) => execFileSync(process.execPath, [CLI, ...a], { stdio: 'pipe' });
// Lumière précalculée (npm run lumiere) : gltf-transform n'en garderait que le rouge, on la convertit donc ici, en couleurs
async function lumiereKTX(f) {
  const { NodeIO } = await import('@gltf-transform/core'), { ALL_EXTENSIONS, KHRTextureBasisu } = await import('@gltf-transform/extensions');
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(f);
  const t = doc.getRoot().listMaterials().find((m) => m.getExtras().lumiere)?.getOcclusionTexture();
  if (!t) return;
  const dossier = mkdtempSync(join(tmpdir(), 'lumiere-')), png = join(dossier, 'l.png'), ktx = join(dossier, 'l.ktx2');
  writeFileSync(png, t.getImage());
  execFileSync('ktx', ['create', '--generate-mipmap', '--encode', 'uastc', '--uastc-quality', '2', '--zstd', '18', '--threads', '2', '--assign-tf', 'srgb', '--format', 'R8G8B8_SRGB', png, ktx], { stdio: 'pipe' });
  t.setImage(readFileSync(ktx)).setMimeType('image/ktx2');
  doc.createExtension(KHRTextureBasisu).setRequired(true);
  await io.write(f, doc);
  rmSync(dossier, { recursive: true });
}
const mo = (o) => (o / 1048576).toFixed(2) + ' Mo';
let avantTotal = 0, apresTotal = 0;
for (const f of fichiers) {
  if (sauf(f)) { console.log(`- ${f} : dans .optimiser-sauf, ignoré`); continue; }
  const avant = statSync(f).size;
  const sortie = opt.essai ? join('.snaps/optim', dirname(f).replace(/[\\/]/g, '_'), basename(f)) : f + '.tmp.glb';
  mkdirSync(dirname(sortie), { recursive: true });
  const cmd = ['optimize', f, sortie,
    '--compress', 'false', '--prune-attributes', 'false', '--prune-solid-textures', 'false', '--texture-compress', opt.ktx2 ? 'false' : 'webp', '--texture-size', opt.textures,
    '--flatten', 'false', '--join', 'false', '--instance', 'false', '--palette', 'false',
    '--simplify', opt.simplifier ? 'true' : 'false'];
  if (opt.simplifier) cmd.push('--simplify-ratio', opt.simplifier, '--simplify-error', '0.001');
  try {
    gltf(cmd);
    if (opt.ktx2) { // KTX part d'images PNG ; deux calculs à la fois au plus
      gltf(['png', sortie, sortie, '--formats', '*']);
      await lumiereKTX(sortie);
      gltf(['resize', sortie, sortie, '--width', opt.textures, '--height', opt.textures]);
      // relief, lumière : qualité haute (UASTC) ; couleurs : plus léger (ETC1S)
      gltf(['uastc', sortie, sortie, '--slots', '{normalTexture,occlusionTexture,metallicRoughnessTexture}', '--level', '2', '--rdo', '--zstd', '18', '--jobs', '2']);
      gltf(['etc1s', sortie, sortie, '--quality', '200', '--jobs', '2']);
    }
  } catch (e) {
    console.error(`✗ ${f} : ${String(e.stderr || e.message).split('\n').slice(-3).join(' ')}`);
    continue;
  }
  const apres = statSync(sortie).size;
  if (!opt.essai) {
    if (apres >= avant && !opt.ktx2) { unlinkSync(sortie); console.log(`= ${f} : déjà optimal, inchangé`); continue; }
    renameSync(sortie, f);
  }
  avantTotal += avant; apresTotal += apres;
  console.log(`✓ ${f} : ${mo(avant)} → ${mo(apres)} (−${Math.round((1 - apres / avant) * 100)} %)`);
}
if (avantTotal) console.log(`\nTotal : ${mo(avantTotal)} → ${mo(apresTotal)}${opt.essai ? ' (essai, dans .snaps/optim/)' : ''}`);
