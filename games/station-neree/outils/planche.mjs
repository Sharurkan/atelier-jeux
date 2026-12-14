// Planche de plusieurs écrans du jeu côte à côte (contrôle visuel).
// node games/station-neree/outils/planche.mjs <sortie.png> "etape=1" "etape=2&vue=pont" ...
import { createServer } from 'vite';
import { chromium } from 'playwright';

const [sortie, ...vues] = process.argv.slice(2);
const server = await createServer({ logLevel: 'error', server: { port: 5201, hmr: false } });
await server.listen();
const base = server.resolvedUrls.local[0];
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
const images = [];
for (const v of vues) {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log(`[erreur] ${v} : ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && console.log(`[console] ${v} : ${m.text()}`));
  await p.goto(`${base}games/station-neree/?test&touch&seed=3&${v}`);
  await p.waitForFunction(() => window.__game?.ready);
  await p.evaluate(() => window.__game.step(50));
  images.push((await p.screenshot()).toString('base64'));
  await p.close();
}
const p = await nav.newPage({ viewport: { width: 24 + images.length * 460, height: 900 } });
await p.setContent(`<style>body{margin:12px;background:#222;display:flex;gap:12px;align-items:flex-start}img{width:448px;height:auto;flex:none}</style>${images.map((i) => `<img src="data:image/png;base64,${i}">`).join('')}`);
await p.screenshot({ path: sortie, fullPage: true });
await nav.close();
await server.close();
