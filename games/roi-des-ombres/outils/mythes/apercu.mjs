// Montre un dieu en images : poses, arrivée, combat, et « film » pour deux GIF. Depuis la racine : node games/roi-des-ombres/outils/mythes/apercu.mjs <dossier> <id> [poses,arrivee,combat,film]
import { createServer } from 'vite'; import { chromium } from 'playwright';
const S = process.argv[2], id = process.argv[3], quoi = (process.argv[4] ?? 'poses,arrivee,combat').split(',');
const v = await createServer({ server: { port: 5391, strictPort: true, hmr: false } }); await v.listen();
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 1 }); const err = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) err.push(m.text()); }); p.on('pageerror', (e) => err.push(String(e)));
const u = 'http://localhost:5391/games/roi-des-ombres/?test&seed=1&portail=13&niv=40&mythe=' + id;
if (quoi.includes('poses')) {
  await p.goto(u); await p.waitForFunction(() => window.__game); 
  const r = await p.evaluate(async (id) => {
    const M = await import('/games/roi-des-ombres/mythes.js'), P = await import('/games/roi-des-ombres/pantins-mythes.js'), { ESP } = await import('/games/roi-des-ombres/donnees.js');
    await P.chargeDieu(id); const c = document.createElement('canvas'); c.width = 1800; c.height = 1300; const g = c.getContext('2d'); g.fillStyle = '#2c2148'; g.fillRect(0, 0, 1800, 1300);
    [[0, null], [0.85, null], [1.7, null], [2.5, null], [3, -0.3], [3.2, 0.02], [3.3, 0.16], [3.5, 0.4]].forEach(([t, u], i) => { g.save(); g.translate(230 + (i % 4) * 450, 590 + (i / 4 | 0) * 640); M.dessineMythe(g, ESP[id], { t, u, pose: u === null ? 0 : 1, echelle: 0.95 }); g.restore(); });
    const e = document.createElement('canvas').getContext('2d'); e.canvas.width = e.canvas.height = 600; const t0 = performance.now(); for (let i = 0; i < 100; i++) { e.save(); e.translate(300, 500); P.dessineDieu(e, id, { t: i, u: null }); e.restore(); } e.getImageData(0, 0, 1, 1);
    return [c.toDataURL('image/png'), (performance.now() - t0) / 100];
  }, id);
  (await import('node:fs')).writeFileSync(S + '/' + id + '-poses.png', Buffer.from(r[0].split(',')[1], 'base64')); console.log('ms par dieu', r[1]);
}
if (quoi.includes('arrivee')) {
  await p.goto(u + '&montre=mythe&quoi=' + id); await p.waitForFunction(() => window.__game); await p.waitForTimeout(500);
  const im = []; let n = 0; for (const t of [100, 155, 172, 200, 250, 330]) { await p.evaluate((k) => window.__game.step(k), t - n); n = t; await p.waitForTimeout(60); im.push(await p.screenshot()); }
  const sharp = (await import('sharp')).default; await sharp({ create: { width: 1620, height: 1920, channels: 3, background: '#000' } }).composite(im.map((input, i) => ({ input, left: (i % 3) * 540, top: (i / 3 | 0) * 960 }))).png().toFile(S + '/' + id + '-arrivee.png');
}
if (quoi.includes('combat')) {
  await p.goto(u); await p.waitForFunction(() => window.__game); await p.waitForTimeout(400); const im = [];
  for (let i = 0; i < 6; i++) { for (let k = 0; k < (i ? 5 : 60); k++) { await p.evaluate(() => window.__game.step(3)); await p.waitForTimeout(8); } im.push(await p.screenshot()); }
  const sharp = (await import('sharp')).default; await sharp({ create: { width: 1620, height: 1920, channels: 3, background: '#000' } }).composite(im.map((input, i) => ({ input, left: (i % 3) * 540, top: (i / 3 | 0) * 960 }))).png().toFile(S + '/' + id + '-combat.png');
}
if (quoi.includes('coup')) { // vingt-quatre images serrées à partir de son attaque
  await p.goto(u); await p.waitForFunction(() => window.__game); await p.evaluate(async (id) => (await import('/games/roi-des-ombres/pantins-mythes.js')).chargeDieu(id), id); await p.evaluate(async () => { const { anim, R, S } = await import('/games/roi-des-ombres/etat.js'), i = S.equipe.indexOf(new URLSearchParams(location.search).get('mythe')); let n = 0; do { window.__game.step(1); if (R.ennemi) R.ennemi.vie = R.ennemi.max = 1e30; } while ((!(anim.uo[i] < 0) || anim.uo[i] < -0.5 || n < 120) && ++n < 900); }); const im = []; // un ennemi qui tient debout
  for (let i = 0; i < 60; i++) { await p.evaluate(() => window.__game.step(2)); im.push(await p.screenshot({ clip: { x: 0, y: 60, width: 540, height: 460 } })); }
  const sharp = (await import('sharp')).default, m = await Promise.all(im.slice(0, 24).map((i) => sharp(i).resize(330).png().toBuffer())); await sharp({ create: { width: 1980, height: 1124, channels: 3, background: '#000' } }).composite(m.map((input, i) => ({ input, left: (i % 6) * 330, top: (i / 6 | 0) * 281 }))).png().toFile(S + '/' + id + '-coup.png');
  await sharp(im, { join: { animated: true } }).gif({ delay: im.map(() => 50), colours: 160, effort: 3 }).toFile(S + '/' + id + '-coup.gif');
}
if (quoi.includes('film') || quoi.includes('film-arrivee') || quoi.includes('film-combat')) {
  const sharp = (await import('sharp')).default;
  for (const [nom, url, n, haut] of [['arrivee', u + '&montre=mythe&quoi=' + id, 70, 960], ['combat', u, 60, 550]]) {
    if (!quoi.includes('film') && !quoi.includes('film-' + nom)) continue;
    await p.goto(url); await p.waitForFunction(() => window.__game); await p.evaluate(async (id) => (await import('/games/roi-des-ombres/pantins-mythes.js')).chargeDieu(id), id); await p.waitForTimeout(500);
    if (nom === 'combat') for (let k = 0; k < 60; k++) { await p.evaluate(() => window.__game.step(3)); await p.waitForTimeout(8); }
    const im = []; for (let i = 0; i < n; i++) { await p.evaluate(() => window.__game.step(5)); im.push(await sharp(await p.screenshot({ clip: { x: 0, y: 0, width: 540, height: haut } })).resize(400).png().toBuffer()); }
    await sharp(im, { join: { animated: true } }).gif({ delay: im.map(() => 83), colours: 200, effort: 1 }).toFile(S + '/' + id + '-' + nom + '.gif');
  }
}
console.log('erreurs', err); await b.close(); await v.close(); process.exit(0);
