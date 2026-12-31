// Les six dieux dans l'équipe, en plein combat. Depuis la racine : node games/roi-des-ombres/outils/mythes/six.mjs <dossier> [images] [gif] [dieux séparés par +]
import { createServer } from 'vite'; import { chromium } from 'playwright'; import sharp from 'sharp';
const S = process.argv[2], quoi = process.argv[3] ?? 'images', dieux = (process.argv[4] ?? 'seraphin+sylve+abysse+brasier+faucheuse+aurore').split('+');
const v = await createServer({ server: { port: 5394, strictPort: true, hmr: false } }); await v.listen();
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 540, height: 960 } }), err = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) err.push(m.text()); }); p.on('pageerror', (e) => err.push(String(e)));
await p.goto('http://localhost:5394/games/roi-des-ombres/?test&seed=3&portail=22&meilleur=22&niv=60&equipe=' + (process.argv[5] ? [...dieux, ...process.argv[5].split('+')] : dieux).map((d) => d + ':60').join()); await p.waitForFunction(() => window.__game);
await p.evaluate(async (l) => { const P = await import('/games/roi-des-ombres/pantins-mythes.js'); for (const d of l) await P.chargeDieu(d); }, dieux);
const solide = () => p.evaluate(async () => { const { R, M } = await import('/games/roi-des-ombres/etat.js'); if (R.ennemi) { R.ennemi.max = 1e90; R.ennemi.vie = 6e89; } R.vie = M.vieMax(); }); // l'ennemi ne meurt pas : on regarde les coups
for (let i = 0; i < (dieux.length > 1 ? 160 : 100); i++) { await solide(); await p.evaluate(() => window.__game.step(3)); await p.waitForTimeout(4); }
const im = [], n = quoi.includes('gif') ? 60 : 12, pas = quoi.includes('gif') ? 5 : 9;
for (let i = 0; i < n; i++) { await solide(); await p.evaluate((k) => window.__game.step(k), pas); im.push(await p.screenshot({ clip: { x: 0, y: 60, width: 540, height: 470 } })); }
const nom = dieux.length > 5 ? 'six' : dieux.join('-') + (process.argv[5] ? '-mixte' : '');
const vues = quoi.includes('gif') ? im.filter((_, i) => i % 5 === 0) : im;
await sharp({ create: { width: 1620, height: 1880, channels: 3, background: '#000' } }).composite(vues.map((input, i) => ({ input, left: (i % 3) * 540, top: (i / 3 | 0) * 470 }))).png().toFile(`${S}/${nom}.png`);
if (quoi.includes('gif')) { const r = []; for (const x of im) r.push(await sharp(x).resize(432).png().toBuffer()); await sharp(r, { join: { animated: true } }).gif({ delay: r.map(() => 83), colours: 180, effort: 1 }).toFile(`${S}/${nom}.gif`); }
console.log('erreurs', err); await b.close(); await v.close(); process.exit(0);
