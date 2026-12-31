// Un GIF : les six dieux, chacun seul, en train d'attaquer. Depuis la racine : node games/roi-des-ombres/outils/mythes/film.mjs <sortie.gif>
import { createServer } from 'vite'; import { chromium } from 'playwright'; import sharp from 'sharp';
const v = await createServer({ server: { port: 5397, strictPort: true, hmr: false } }); await v.listen();
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 540, height: 960 } }), err = [], N = 34, films = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) err.push(m.text()); }); p.on('pageerror', (e) => err.push(String(e)));
for (const d of ['seraphin', 'sylve', 'abysse', 'brasier', 'faucheuse', 'aurore']) {
  await p.goto(`http://localhost:5397/games/roi-des-ombres/?test&seed=3&portail=22&meilleur=22&niv=60&equipe=${d}:60`); await p.waitForFunction(() => window.__game);
  await p.evaluate(async (d) => { await (await import('/games/roi-des-ombres/pantins-mythes.js')).chargeDieu(d); }, d);
  const pas = (k) => p.evaluate(async (k) => { const { R, M } = await import('/games/roi-des-ombres/etat.js'); if (R.ennemi) { R.ennemi.max = 1e90; R.ennemi.vie = 6e89; } R.vie = M.vieMax(); window.__game.step(k); }, k);
  for (let i = 0; i < 90; i++) { await pas(3); await p.waitForTimeout(3); }
  const im = []; for (let i = 0; i < N; i++) { await pas(4); im.push(await sharp(await p.screenshot({ clip: { x: 0, y: 130, width: 540, height: 380 } })).resize(320, 225).png().toBuffer()); } films.push(im);
}
await b.close(); await v.close(); const im = [];
for (let i = 0; i < N; i++) im.push(await sharp({ create: { width: 640, height: 675, channels: 3, background: '#000' } }).composite(films.map((f, j) => ({ input: f[i], left: (j % 2) * 320, top: (j >> 1) * 225 }))).png().toBuffer());
await sharp(im, { join: { animated: true } }).gif({ delay: im.map(() => 70), colours: 200, effort: 2 }).toFile(process.argv[2]);
console.log('erreurs', err); process.exit(0);
