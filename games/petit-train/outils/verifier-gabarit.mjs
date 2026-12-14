// Aucun objet fixe (pont, pile, poteau, bâtiment, escalier…) dans le gabarit des trains, sur toutes les voies, dans les deux sens.
// Et pas d'herbe devant les magasins, rien de planté ou garé dans une maison, passages à niveau à fleur des rails et barrières à leur place. Seulement ces contrôles-là : --sans-gabarit
// node games/petit-train/outils/verifier-gabarit.mjs [--sens retour] [--u0 0 --u1 49000]   Cible : 0. Code de sortie 1 sinon. Compter plusieurs minutes.
import { createServer } from 'vite';
import { chromium } from 'playwright';
const val = (n) => { const i = process.argv.indexOf(n); return i > 0 ? +process.argv[i + 1] : undefined; };
const serveur = await createServer({ logLevel: 'error', server: { port: 5198, hmr: false } });
await serveur.listen();
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let total = 0;
const seul = process.argv[process.argv.indexOf('--sens') + 1];
for (const sens of process.argv.includes('--sens') ? [seul] : ['aller', 'retour']) {
  const page = await nav.newPage({ viewport: { width: 320, height: 180 } });
  page.setDefaultTimeout(0);
  await page.goto(`${serveur.resolvedUrls.local[0]}games/petit-train/?test&seed=1&sens=${sens}`);
  await page.waitForFunction(() => window.__game?.ready);
  const { tranches, intrus } = await page.evaluate(async (o) => { window.__game.step(2); if (o.sans) return { tranches: 0, intrus: [] }; return (await import('/games/petit-train/outils/gabarit.js')).gabarit(o); }, { u0: val('--u0'), u1: val('--u1'), sans: process.argv.includes('--sans-gabarit') });
  console.log(`${sens} : ${tranches} tranches contrôlées, ${intrus.length} avec un objet dans le gabarit`);
  for (const i of intrus.slice(0, 40)) console.log('  ', JSON.stringify(i));
  total += intrus.length;
  // herbe devant les magasins, voitures, arbres et rues dans les maisons (defauts.js)
  const d = await page.evaluate(async () => { const m = await import('/games/petit-train/outils/defauts.js'); const p = await m.passages(); return { ...(await m.herbe()), ...m.dedans(), pn: p.passages, passages: p.fautes }; });
  console.log(`${sens} : ${d.magasins} magasins contrôlés, ${d.herbes.length} avec de l'herbe devant ; ${d.vus.voitures} voitures garées, ${d.vus.velos} vélos, ${d.vus.arbres} arbres, ${d.vus.rues} points de rue`);
  for (const h of d.herbes.slice(0, 20)) console.log('   herbe', JSON.stringify(h));
  for (const [k, v] of Object.entries(d.fautes)) console.log('  ', k, v.length, JSON.stringify(v.slice(0, 10)));
  console.log(`${sens} : ${d.pn} passages à niveau contrôlés, ${Object.values(d.passages).reduce((t, v) => t + v.length, 0)} défaut(s)`);
  for (const [k, v] of Object.entries(d.passages)) console.log('  ', k, v.length, JSON.stringify(v.slice(0, 10)));
  total += Object.values(d.passages).reduce((t, v) => t + v.length, 0);
  total += d.herbes.length + Object.values(d.fautes).reduce((t, v) => t + v.length, 0);
  await page.close();
}
await nav.close();
await serveur.close();
process.exit(total ? 1 : 0);
