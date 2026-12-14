// Aucun objet fixe (pont, pile, poteau, bâtiment, escalier…) dans le gabarit des trains, sur toutes les voies, dans les deux sens.
// node games/petit-train/outils/verifier-gabarit.mjs [--u0 0 --u1 49000]   Cible : 0. Code de sortie 1 sinon. Compter plusieurs minutes.
import { createServer } from 'vite';
import { chromium } from 'playwright';
const val = (n) => { const i = process.argv.indexOf(n); return i > 0 ? +process.argv[i + 1] : undefined; };
const serveur = await createServer({ logLevel: 'error', server: { port: 5198, hmr: false } });
await serveur.listen();
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let total = 0;
for (const sens of ['aller', 'retour']) {
  const page = await nav.newPage({ viewport: { width: 320, height: 180 } });
  page.setDefaultTimeout(0);
  await page.goto(`${serveur.resolvedUrls.local[0]}games/petit-train/?test&seed=1&sens=${sens}`);
  await page.waitForFunction(() => window.__game?.ready);
  const { tranches, intrus } = await page.evaluate(async (o) => { window.__game.step(2); return (await import('/games/petit-train/outils/gabarit.js')).gabarit(o); }, { u0: val('--u0'), u1: val('--u1') });
  console.log(`${sens} : ${tranches} tranches contrôlées, ${intrus.length} avec un objet dans le gabarit`);
  for (const i of intrus.slice(0, 40)) console.log('  ', JSON.stringify(i));
  total += intrus.length;
  await page.close();
}
await nav.close();
await serveur.close();
process.exit(total ? 1 : 0);
