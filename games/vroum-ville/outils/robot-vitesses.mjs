// Mesure chaque véhicule sur l'autoroute : pointe atteinte, temps pour y arriver, arrêt pédale lâchée, virage pédale à fond, chocs contre un poteau.
// Lancer depuis la racine :  node games/vroum-ville/outils/robot-vitesses.mjs [véhicule...]
import { createServer } from 'vite'; import { chromium } from 'playwright';
export async function mesurer(p, url, only = []) {
  let faux = 0;
  await p.goto(`${url}games/vroum-ville/?test&seed=1&reset&veh=f1`);
  await p.waitForFunction(() => window.__game?.ready && window.__vv, null, { timeout: 60000 });
  const ids = (await p.evaluate(() => __vv.vehicles)).filter((id) => id !== 'train' && (!only.length || only.includes(id)));
  for (const id of ids) {
    const r = await p.evaluate((id) => {
      const G = __game, V = __vv, P = V.player; V.use(id); const v = P.veh, o = {};
      const seul = () => { V.game.mission?.stop(); V.game.mission = null; V.game.between = 1e6; }; seul();
      V.tp(-1400, -225, Math.PI / 2); G.press('up'); let t = 0, m = 0, t100 = 0;
      while (t < 60 * 40 && P.speed < v.top * 0.985) { G.step(1); t++; m = Math.max(m, P.speed); if (!t100 && P.speed >= 100 / 3.6) t100 = t; }
      o.prevu = Math.round(v.top * 3.6); o.pointe = Math.round(m * 3.6); o.s = +(t / 60).toFixed(1); o.s100 = +(t100 / 60).toFixed(1); o.m = Math.round(P.x + 1400);
      const x = P.x, z = P.z; G.release('up'); t = 0; while (P.speed !== 0 && t < 300) { G.step(1); t++; } o.arret = `${(t / 60).toFixed(2)} s ${Math.round(Math.hypot(P.x - x, P.z - z))} m`; o.stop = t / 60;
      // pédale à fond, sans tourner : fin de la ligne droite et virage
      const b = G.state(); V.tp(300, -225, Math.PI / 2); G.press('up'); let vv = 0; for (let i = 0; i < 60 * 25; i++) { G.step(1); if (P.x > 1500) vv = vv || P.speed; } o.virage = `entrée ${Math.round(vv * 3.6)}, reculs ${G.state().backs - b.backs}, chocs ${G.state().bumps - b.bumps}`; o.reculs = G.state().backs - b.backs;
      G.release('up');
      // poteau très fin à pleine vitesse : il doit arrêter la voiture, pas la laisser passer au travers
      const veut = P.veh.top; V.tp(0, -225, Math.PI / 2); G.step(1); P.speed = veut; G.press('up'); const pot = { x: 30, z: -225, r: 0.1 }; V.game.mission = { key: 'essai', obstacles: [pot], update() {}, label: () => '', stop() {}, target: null }; let passe = false;
      for (let i = 0; i < 40; i++) { G.step(1); if (P.x > 31.5 && Math.abs(P.z + 225) < 0.9) passe = true; } o.poteau = passe ? 'TRAVERSÉ' : 'ok'; V.game.mission = null; G.release('up');
      return o;
    }, id);
    const bad = r.pointe < r.prevu * 0.97 || r.stop > 0.85 || r.poteau !== 'ok' || r.reculs; if (bad) faux++;
    console.log(`${bad ? '✗' : '✓'} ${id.padEnd(11)} prévu ${r.prevu} | pointe ${r.pointe} en ${r.s} s et ${r.m} m | 100 en ${r.s100} s | arrêt ${r.arret} | virage : ${r.virage} | poteau ${r.poteau}`);
  }
  return faux;
}
if (process.argv[1]?.endsWith('robot-vitesses.mjs')) {
  const server = await createServer({ logLevel: 'error', server: { port: 5264, hmr: false } }); await server.listen();
  const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 400 } }); p.on('pageerror', (e) => console.log('[erreur]', e.message));
  const faux = await mesurer(p, server.resolvedUrls.local[0], process.argv.slice(2));
  await b.close(); await server.close(); process.exit(faux ? 1 : 0);
}
