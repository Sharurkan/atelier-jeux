// Lumière précalculée : ombres douces et lumière renvoyée, calculées une fois dans Blender et peintes sur le décor.
//
// npm run lumiere -- <decor.glb | decor.blend> <sortie.glb> [options]
//   --ao                 seulement les ombres de contact (garde l'éclairage normal du jeu)
//   --taille 1024        côté de l'image de lumière (1024 pour un petit monde, 2048 au plus)
//   --qualite 128        rayons par point (32 pour un essai rapide)
//   --soleil 50,45,2.8    hauteur du soleil, direction (degrés), force. Ignoré si le .blend a ses lampes
//   --ciel "#bcd8f0,0.55"   couleur et force du ciel (accordé aux lampes de createThree). Ignoré si le .blend a ses lampes
//   --sauf roue,porte    objets qui bougent (début du nom) : ni calculés, ni ombre portée
//   --ktx2               textures compressées pour la carte graphique (voir npm run optimiser)
//   --coeurs 2           processeur utilisé (2 par défaut : le PC reste libre)
//
// Dans le jeu : const { scene } = await loader.loadAsync(url); applyBaked(scene); three.scene.add(scene);
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { constants, setPriority } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), opt = { ao: false, taille: 1024, qualite: 128, soleil: '50,45,2.8', ciel: '#bcd8f0,0.55', sauf: '', ktx2: false, coeurs: 2 }, fichiers = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i], k = a.slice(2);
  if (!a.startsWith('--')) fichiers.push(a);
  else if (k === 'ao' || k === 'ktx2') opt[k] = true;
  else if (k in opt) opt[k] = typeof opt[k] === 'number' ? +args[++i] : args[++i];
  else { console.error(`Option inconnue : ${a}`); process.exit(2); }
}
const [entree, sortie] = fichiers;
if (!entree || !sortie || !existsSync(entree)) { console.error('Usage : npm run lumiere -- <decor.glb | decor.blend> <sortie.glb> [--ao] [--taille 1024] [--qualite 128] [--ktx2]'); process.exit(2); }

function blender() {
  if (process.env.BLENDER) return process.env.BLENDER;
  const base = 'C:/Program Files/Blender Foundation';
  if (existsSync(base)) {
    const v = readdirSync(base).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })).map((d) => join(base, d, 'blender.exe')).filter(existsSync).at(-1);
    if (v) return v;
  }
  return ['/Applications/Blender.app/Contents/MacOS/Blender', '/usr/bin/blender'].find(existsSync) || 'blender';
}

const ici = fileURLToPath(new URL('.', import.meta.url));
const p = spawn(blender(), ['-b', '--factory-startup', '-noaudio', '-t', String(opt.coeurs), '--python-exit-code', '1',
  '--python', join(ici, 'blender', 'lumiere.py'), '--', JSON.stringify({ ...opt, entree: resolve(entree), sortie: resolve(sortie) })], { stdio: ['ignore', 'pipe', 'pipe'] });
p.on('error', () => { console.error('Blender introuvable : l\'installer (blender.org) ou donner son chemin dans la variable BLENDER.'); process.exit(2); });
if (p.pid) setPriority(p.pid, constants.priority.PRIORITY_LOW); // passe après tout le reste
let journal = '';
const lire = (d) => { const t = String(d); journal += t; for (const l of t.split(/\r?\n/)) if (l.startsWith('>> ')) console.log(l.slice(3)); };
p.stdout.on('data', lire);
p.stderr.on('data', lire);
p.on('close', (code) => {
  if (code || !existsSync(sortie)) { console.error(journal.split(/\r?\n/).slice(-25).join('\n')); console.error(`✗ Blender a échoué (code ${code})`); process.exit(1); }
  // lumière en WebP (ou KTX2) : même outil que pour les autres modèles
  execFileSync(process.execPath, [join(ici, 'optimiser-glb.mjs'), sortie, '--textures', String(Math.max(1024, opt.taille)), ...(opt.ktx2 ? ['--ktx2'] : [])], { stdio: 'inherit' });
  console.log(`✓ ${sortie} : ${(statSync(sortie).size / 1048576).toFixed(2)} Mo`);
});
