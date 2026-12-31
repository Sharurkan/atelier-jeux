// Les six dieux côte à côte, comme ombres puis comme gardiens. Depuis la racine : node games/roi-des-ombres/outils/mythes/planche.mjs <sortie.png>
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { writeFileSync } from 'node:fs';
const v = await createServer({ server: { port: 5392, strictPort: true, hmr: false } }); await v.listen();
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage(), err = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) err.push(m.text()); }); p.on('pageerror', (e) => err.push(String(e)));
await p.goto('http://localhost:5392/games/roi-des-ombres/?test&seed=1&portail=13&niv=40'); await p.waitForFunction(() => window.__game);
const r = await p.evaluate(async () => {
  const M = await import('/games/roi-des-ombres/mythes.js'), P = await import('/games/roi-des-ombres/pantins-mythes.js'), { ESP, MYTHES } = await import('/games/roi-des-ombres/donnees.js');
  const c = document.createElement('canvas'); c.width = 1980; c.height = 1500; const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 750); d.addColorStop(0, '#33466e'); d.addColorStop(1, '#8fa6cf');
  g.fillStyle = d; g.fillRect(0, 0, 1980, 750); g.translate(0, 750); g.fillRect(0, 0, 1980, 750); g.translate(0, -750);
  for (const [i, id] of MYTHES.entries()) { await P.chargeDieu(id); for (const l of [0, 1]) { g.save(); g.translate(170 + i * 328, 640 + l * 750); M.dessineMythe(g, ESP[id], { t: 1.3 + i, u: null, ombre: !l, forme: 0, echelle: 0.9 }); g.restore(); } }
  return c.toDataURL('image/png');
});
writeFileSync(process.argv[2], Buffer.from(r.split(',')[1], 'base64')); console.log('erreurs', err); await b.close(); await v.close(); process.exit(0);
