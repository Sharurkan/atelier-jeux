// Démarrage de session Claude Code : installe les dépendances si besoin.
// Sur le PC, ne fait rien si node_modules existe déjà (rapide).
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const dir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
if (!existsSync(`${dir}/node_modules/.package-lock.json`)) {
  try {
    execSync('npm ci --no-audit --no-fund', { cwd: dir, stdio: 'ignore' });
    console.log('Dépendances installées (npm ci).');
  } catch {
    console.log('npm ci a échoué : lancer `npm ci` à la main.');
  }
}
// Sessions cloud : snap.mjs utilise le Chromium préinstallé si celui de Playwright manque.
