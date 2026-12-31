// Le mouvement et l'attaque de chaque dieu, image par image (une ligne par dieu). Depuis la racine : node games/roi-des-ombres/outils/mythes/coups.mjs <sortie.png> [dieux séparés par +]
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { writeFileSync } from 'node:fs';
const dieux = (process.argv[3] ?? 'seraphin+sylve+abysse+brasier+faucheuse+aurore').split('+');
const v = await createServer({ server: { port: 5395, strictPort: true, hmr: false } }); await v.listen();
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage(), err = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) err.push(m.text()); }); p.on('pageerror', (e) => err.push(String(e)));
await p.goto('http://localhost:5395/games/roi-des-ombres/?test&seed=1&portail=13&niv=40'); await p.waitForFunction(() => window.__game);
const r = await p.evaluate(async (dieux) => {
  const g0 = '/games/roi-des-ombres/', M = await import(g0 + 'mythes.js'), P = await import(g0 + 'pantins-mythes.js'), C = await import(g0 + 'combat.js'), B = await import(g0 + 'boss.js'), { ESP } = await import(g0 + 'donnees.js');
  const U = [null, -0.7, -0.35, -0.1, 0.05, 0.2, 0.4, 0.7], L = 300, H = 290, c = document.createElement('canvas'); c.width = L * U.length; c.height = H * dieux.length; const g = c.getContext('2d');
  for (const [j, id] of dieux.entries()) { await P.chargeDieu(id); const e = ESP[id], type = C.typeDe(e);
    for (const [i, u] of U.entries()) { const X = i * L, Y = j * H; g.save(); g.beginPath(); g.rect(X, Y, L, H); g.clip(); const d = g.createLinearGradient(0, Y, 0, Y + H); d.addColorStop(0, '#33466e'); d.addColorStop(1, '#7f96bf'); g.fillStyle = d; g.fillRect(X, Y, L, H);
      const k = 0.5; g.translate(X + 100, Y + 262); g.scale(k, k); const m = { ...C.mouvement(type, u) }, k2 = 0.95, cx = 330, px = m.a * (cx - 110);
      g.fillStyle = '#3a2f55'; g.beginPath(); g.ellipse(cx, -70, 36, 70, 0, 0, 7); g.fill();
      g.save(); g.globalAlpha = m.alpha; g.translate(px, -m.h); g.scale(-k2 * m.sx, k2 * m.sy); g.rotate(-m.rot); M.dessineMythe(g, e, { t: 2 + (u ?? -1) * 0.5, u, pose: 1, ombre: true, forme: 0, echelle: 1 / 1.5 * 1.55 }); g.restore();
      if (u !== null) { const [tx, ty] = B.gueule(id, u); C.effet(g, type, u, px - tx * k2, -m.h - ty * k2, cx - 14, -80, '#a58cff', 2 + u * 0.5, 0.95, 0, 0); } g.restore(); } }
  return c.toDataURL('image/png');
}, dieux);
writeFileSync(process.argv[2], Buffer.from(r.split(',')[1], 'base64')); console.log('erreurs', err); await b.close(); await v.close(); process.exit(0);
