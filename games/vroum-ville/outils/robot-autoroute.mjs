// Pilote de test de l'autoroute : un tour complet à 300 km/h, puis la pédale seule (sans tourner), et les sorties vers la ville.
// Lancer depuis la racine :  node games/vroum-ville/outils/robot-autoroute.mjs [--images]   Captures : .snaps/vroum-ville-autoroute/
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { mkdirSync } from 'node:fs';
const dir = '.snaps/vroum-ville-autoroute'; mkdirSync(dir, { recursive: true });
const server = await createServer({ logLevel: 'error', server: { port: 5251, hmr: false } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } }), err = [];
p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
await p.goto(`${server.resolvedUrls.local[0]}games/vroum-ville/?test&seed=1&reset&veh=f1`);
await p.waitForFunction(() => window.__game?.ready && window.__vv, null, { timeout: 60000 });
const r = await p.evaluate(() => {
  const G = __game, V = __vv, P = V.player, A = V.town.autoroute, o = {}, out = {}, held = {};
  const key = (a, on) => { if (!!held[a] !== on) { on ? G.press(a) : G.release(a); held[a] = on; } };
  const rien = () => { V.game.mTime = V.game.mMax; }, max0 = P.veh.maxSpeed, acc0 = P.veh.accel;
  P.veh.maxSpeed = 84; P.veh.accel = 30;
  // 1. un tour en tenant sa voie
  V.tp(-1400, -225, Math.PI / 2); let s = 100, tour = 0, t = 0, pire = 0, somme = 0;
  while (tour < A.longueur && t < 60 * 200) {
    rien(); key('up', true);
    A.point(s + 30, o); const tx = o.x - o.dz * 6, tz = o.z + o.dx * 6; let e = Math.atan2(tx - P.x, tz - P.z) - P.a; e = Math.atan2(Math.sin(e), Math.cos(e));
    key('left', e > 0.03); key('right', e < -0.03); const x = P.x, z = P.z; G.step(1); t++;
    const d = Math.hypot(P.x - x, P.z - z); s += d; tour += d; pire = Math.max(pire, Math.abs(A.ecart(P.x, P.z))); somme += P.speed;
  }
  out.tour = { secondes: +(t / 60).toFixed(1), kmh: Math.round((somme / t) * 3.6), chocs: G.state().bumps, ecartMax: +pire.toFixed(1) };
  // 2. pédale seule, sans tourner : les glissières doivent suffire à ramener dans le sens de la route
  key('left', false); key('right', false); out.pedale = [];
  for (const [x, z, a] of [[-1400, -231, 1.57], [-1400, -231, 1.3], [-1400, -231, 1.9], [1200, -231, 1.57], [-1200, -411, -1.57], [0, -411, -0.9]]) {
    V.tp(x, z, a); const b0 = G.state().backs; let hors = 0, chemin = 0;
    for (let i = 0; i < 60 * 40; i++) { rien(); const x0 = P.x, z0 = P.z; G.step(1); chemin += Math.hypot(P.x - x0, P.z - z0); if (Math.abs(A.ecart(P.x, P.z)) > A.g && Math.abs(P.x) > 309) hors++; }
    out.pedale.push({ depart: [x, z, a], km: +(chemin / 1000).toFixed(2), hors, reculs: G.state().backs - b0, fin: [Math.round(P.x), Math.round(P.z)] });
  }
  // 3. sorties : de l'autoroute vers chaque route de campagne, et retour
  out.sorties = [];
  for (const x of [-276, -24, 228]) for (const [z, a] of [[-231, 0], [-195, Math.PI]]) {
    V.tp(x, z, a); P.veh.maxSpeed = 20; let i = 0; for (; i < 400 && Math.abs(P.z - z) < 30; i++) { rien(); G.step(1); }
    out.sorties.push(`${x}:${a ? 'entrée' : 'sortie'} ${i < 400 ? 'ok' : 'BLOQUÉ ' + P.z.toFixed(0)}`);
  }
  key('up', false); P.veh.maxSpeed = max0; P.veh.accel = acc0;
  return out;
});
console.log(JSON.stringify(r, null, 1));
if (process.argv.includes('--images')) for (const [nom, x, z, a, q] of [['droite', -1290, -225, 1.57], ['virage', 1505, -225, 1.75], ['ville', -120, -225, 1.57], ['carrefour', -24, -200, 3.14], ['retour', 700, -417, -1.57], ['haut', 1420, -321, 1.57, 1]]) {
  await p.evaluate(([x, z, a, q]) => {
    const V = __vv, G = __game; V.tp(x, z, a); V.game.mission?.stop(); V.game.mission = null; V.game.between = 1e6; G.step(90);
    if (q) { const c = V.camera; c.far = 2500; c.updateProjectionMatrix(); V.scene.fog = null; const look = Object.getPrototypeOf(c).lookAt; c.lookAt = () => { c.position.set(x - 160, 170, z + 60); look.call(c, x + 60, 0, z); }; G.step(1); }
  }, [x, z, a, q]);
  await p.screenshot({ path: `${dir}/${nom}.png` });
  console.log(nom, JSON.stringify(await p.evaluate(() => __game.debugInfo())));
}
for (const e of err) console.log('[erreur]', e.slice(0, 600));
await browser.close(); await server.close();
process.exit(err.length || r.tour.chocs || r.pedale.some((q) => q.hors) || r.sorties.some((q) => q.includes('BLOQ')) ? 1 : 0);
