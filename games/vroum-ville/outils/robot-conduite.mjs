// Pilote de test : conduit vraiment (flèches et pédale, 65 % de la vitesse, sans téléportation) et mesure le temps qu'il lui faut.
// Lancer depuis la racine :  node games/vroum-ville/outils/robot-conduite.mjs [mission...]   Sortie : temps mis / temps donné, r = reculs automatiques.
import { createServer } from 'vite'; import { chromium } from 'playwright';
const server = await createServer({ logLevel: 'error', server: { port: 5241, hmr: false } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'] });
const only = process.argv.slice(2); const cases = [['course','f1'],['course','sportive'],['course','moto'],['taxi','supercar'],['livraison','camion'],['depannage','camion'],['poubelles','poubelle'],['chat','pompier'],['gare','train'],['course','berlinette'],['taxi','hyper'],['rival','taureau'],['foin','tracteur'],
  ['vaches','tracteur'],['sauvetage','pompier'],['herbes','pompier'],['feu','pompier'],['perdu','police'],['demenagement','camion'],['troupeau','train'],['vitesse','supercar'],['vitesse','sportive'],['vitesse','hyper'],['vitesse','moto']];
for (const [mi, veh] of cases.filter((c) => !only.length || only.includes(c[0]))) {
  const p = await browser.newPage({ viewport: { width: 640, height: 400 } }); p.on('pageerror', e => console.log('ERR', e.message));
  const res = [];
  for (const seed of [1,2,3]) {
    await p.goto(`${server.resolvedUrls.local[0]}games/vroum-ville/?test&seed=${seed}&reset&veh=${veh}&mission=${mi}`);
    await p.waitForFunction(() => window.__game?.ready && window.__vv, null, { timeout: 60000 });
    res.push(await p.evaluate((mi) => {
      const G = __game, V = __vv, P = V.player, T = V.town, held = {};
      const key = (a, on) => { if (!!held[a] !== on) { on ? G.press(a) : G.release(a); held[a] = on; } };
      const path = (tx, tz) => { const rue = (x, z) => T.nodes.reduce((m, n) => (n.z < -220 && z > -217 ? m : !m || Math.hypot(n.x - x, n.z - z) < Math.hypot(m.x - x, m.z - z) ? n : m), null); /* glissière entre les prés et l'autoroute */ const A = rue(P.x, P.z), B0 = rue(tx, tz), d0 = Math.hypot(B0.x - tx, B0.z - tz); /* entre deux carrefours : celui du côté du pilote */ const B = T.nodes.filter((n) => Math.hypot(n.x - tx, n.z - tz) < d0 + 1).reduce((m, n) => (Math.hypot(n.x - P.x, n.z - P.z) < Math.hypot(m.x - P.x, m.z - P.z) ? n : m), B0), prev = new Map([[A, null]]), D = new Map([[A, 0]]), open = [A];
        while (open.length) { open.sort((a, b) => D.get(a) - D.get(b)); const n = open.shift(); if (n === B) break; for (const l of n.links) { const d = D.get(n) + Math.hypot(l.x - n.x, l.z - n.z); if (!(D.get(l) <= d)) { D.set(l, d); prev.set(l, n); open.push(l); } } }
        const r = []; for (let n = B; n; n = prev.get(n)) r.unshift(n); return r; };
      const lim0 = G.state().missionTime, done0 = G.state().done; window.__b = undefined; let tgKey = '', route = [], t = 0;
      while (t < 150 * 60) {
        if (V.game.mission) V.game.mTime = V.game.mMax * 0.6; const m = V.game.mission, s = G.state(); if (s.done > done0) return `${(t / 60).toFixed(0)}s/${lim0.toFixed(0)}s r${s.backs}`; if (s.failed) return `RATÉ (${lim0} s) ${JSON.stringify(s.mi)} à ${Math.round(Math.hypot(P.x-(s.target?.x??P.x),P.z-(s.target?.z??P.z)))} m, reculs ${s.backs}`;
        const tg = m?.target; if (mi === 'troupeau') { const g = m.next() ? m.gap(m.next()) : 0; key('up', g > 25 && P.speed < P.veh.maxSpeed * 0.8); key('action', m.wants() && t % 40 < 8); G.step(4); t += 4; continue; } if (P.veh.rail) { const g = m.gap(); key('up', !(m.phase === 1) && !(g > -60 && g < 9) && P.speed < P.veh.maxSpeed * 0.8); G.step(4); t += 4; continue; }
        if (mi === 'chat') key('action', m.phase === 0 && m.near()); const eau = ['sauvetage', 'herbes', 'feu'].includes(mi); if (eau) key('action', m.wants());
        if (!tg) { key('up', false); G.step(4); t += 4; continue; }
        const k = tg.x.toFixed(0) + ',' + tg.z.toFixed(0); if (k !== tgKey && Math.hypot(P.x - tg.x, P.z - tg.z) > 3) { tgKey = k; route = path(tg.x, tg.z); if (route.length > 1 && T.surfaceAt(P.x, P.z) === 'road' && Math.hypot(route[1].x - P.x, route[1].z - P.z) < Math.hypot(route[1].x - route[0].x, route[1].z - route[0].z)) route.shift(); }
        const dT = Math.hypot(tg.x - P.x, tg.z - P.z); let w = tg, last = true;
        if (route.length && dT > 22) { while (route.length && Math.hypot(route[0].x - P.x, route[0].z - P.z) < 9) route.shift(); if (route.length) { w = route[0]; last = false; } }
        const d = Math.hypot(w.x - P.x, w.z - P.z); let e = Math.atan2(w.x - P.x, w.z - P.z) - P.a; e = Math.atan2(Math.sin(e), Math.cos(e));
        const free = P.backT > 0 || t - (window.__b ?? -999) < 100; if (P.backT > 0) window.__b = t; key('left', !free && e > 0.1); key('right', !free && e < -0.1);
        const near = mi === 'poubelles' ? m.near : mi === 'livraison' && m.phase !== 0 ? m.list.some((o) => !o.got && Math.hypot(Math.max(0, Math.abs(P.x - o.h.x) - o.h.w / 2), Math.max(0, Math.abs(P.z - o.h.z) - o.h.d / 2)) < 7.5) : false;
        const busy = eau && m.wants() || m.phase === 1 && (mi === 'taxi' || mi === 'chat' || mi === 'perdu') || m.lifting || near; const race = mi === 'course';
        const cap = mi === 'vitesse' && m.on() && Math.abs(e) < 0.4 ? 999 : Math.abs(e) > 0.5 && !free ? 5 : Math.min(P.veh.maxSpeed * 0.65, 5 + d * 0.7);
        key('up', !busy && P.speed < cap && (race || mi === 'vitesse' || !last || d > (mi === 'chat' && m.phase === 0 ? 11 : 3.4)));
        G.step(4); t += 4;
      } { const s = G.state(); return `BLOQUÉ ${s.label} (${s.x},${s.z})→(${s.target?.x},${s.target?.z}) r${s.backs} ${JSON.stringify(s.mi)}`; }
    }, mi));
  }
  console.log(mi, veh, '|', res.join(' | ')); await p.close();
}
await browser.close(); await server.close(); process.exit(0);
