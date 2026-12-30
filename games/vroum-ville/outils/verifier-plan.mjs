// Vérifie le plan de la ville : aucun obstacle sur les chaussées, départs dégagés. Fait aussi des vues d'en haut.
// Lancer depuis la racine du dépôt :  node games/vroum-ville/outils/verifier-plan.mjs
// Sortie : .snaps/vroum-ville-plan/*.png. Code 1 si une rue ou un départ est bouché.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const outDir = '.snaps/vroum-ville-plan';
mkdirSync(outDir, { recursive: true });
const server = await createServer({ logLevel: 'error', server: { port: 5197, strictPort: false, hmr: false } });
await server.listen();
// GPU=1 : vraie carte graphique (bien moins de processeur que le rendu logiciel)
const browser = await chromium.launch({ args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
page.on('pageerror', (e) => logs.push(e.message));
await page.goto(`${server.resolvedUrls.local[0]}games/vroum-ville/?test&seed=1&reset&veh=sportive`);
await page.waitForFunction(() => window.__game?.ready && window.__vv, null, { timeout: 60000 });

const rep = await page.evaluate(() => {
  const { town } = window.__vv, R = 1.2, out = { rues: [], croisements: town.crossings.length, batiments: town.buildings.length };
  for (const e of town.edges) {
    const L = Math.hypot(e.b.x - e.a.x, e.b.z - e.a.z), ux = (e.b.x - e.a.x) / L, uz = (e.b.z - e.a.z) / L;
    const lim = e.w / 2 - R - 0.1;
    for (let t = 0; t <= L; t += 1) {
      for (let k = -4; k <= 4; k++) {
        const o = (lim * k) / 4, x = e.a.x + ux * t + uz * o, z = e.a.z + uz * t - ux * o;
        if (town.roundabouts.some((q) => Math.hypot(q.x - x, q.z - z) < q.island + R + 0.1)) continue; // terre-plein : voulu
        const p = { x, z };
        if (town.collide(p, R, 0)) out.rues.push([+x.toFixed(1), +z.toFixed(1), e.k]);
      }
    }
  }
  out.poubelles = town.binSpots.length;
  out.poubellesBloquees = town.binSpots.filter((s) => town.blocked(s.x, s.z, 0.8)).length;
  return out;
});
// départs : chaque véhicule ne doit toucher aucun obstacle au premier pas
rep.departs = await Promise.all(['pompier', 'police', 'poubelle', 'camion', 'tracteur', 'cross', 'f1'].map(async (id) => {
  const p = await browser.newPage({ viewport: { width: 320, height: 180 } });
  await p.goto(`${server.resolvedUrls.local[0]}games/vroum-ville/?test&seed=1&reset&veh=${id}`);
  await p.waitForFunction(() => window.__game?.ready && window.__vv, null, { timeout: 60000 });
  const r = await p.evaluate(() => {
    const { player: P, town } = window.__vv, q = { x: P.x, z: P.z };
    return { choc: !!town.collide(q, 1.4, 0), sol: town.surfaceAt(P.x, P.z) };
  });
  await p.close();
  return `${id}:${r.choc ? 'BOUCHÉ' : 'ok'}/${r.sol}`;
}));
console.log(JSON.stringify({ ...rep, rues: rep.rues.length, exemples: rep.rues.slice(0, 12) }, null, 1));

// vues d'en haut
for (const [name, x, y, z, tx, tz] of [['ville', 0, 330, 24, 0, 23], ['centre', 0, 120, 1, 0, 0], ['oblique', 90, 70, 150, 0, 10], ['tout', 0, 640, 1, 0, 0]]) {
  await page.evaluate(([x, y, z, tx, tz]) => {
    const { camera: c, scene } = window.__vv;
    scene.fog = null;
    c.near = 5; // sinon le sol se mélange avec l'herbe lointaine vu de très haut
    c.far = 1500;
    c.updateProjectionMatrix();
    const look = Object.getPrototypeOf(c).lookAt;
    c.lookAt = () => { c.position.set(x, y, z); look.call(c, tx, 0, tz); };
    window.__game.step(1);
  }, [x, y, z, tx, tz]);
  await page.screenshot({ path: `${outDir}/${name}.png` });
}
for (const l of logs) console.log('[erreur]', l);
await browser.close();
await server.close();
process.exit(rep.rues.length || rep.departs.some((d) => d.includes('BOUCHÉ')) || logs.length ? 1 : 0);
