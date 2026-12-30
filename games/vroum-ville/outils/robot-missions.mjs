// Robot de test : joue chaque type de mission jusqu'à « réussie » (en trichant avec la téléportation).
// Lancer depuis la racine du dépôt :  node games/vroum-ville/outils/robot-missions.mjs [mission...] [--level 3] [--mobile]
// Sortie : .snaps/vroum-ville-robot/<mission>.png + résumé dans la console. Code 1 si une mission échoue ou s'il y a une erreur.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const CASES = {
  feu: 'pompier', chat: 'pompier', poursuite: 'police', radar: 'police', poubelles: 'poubelle', nettoyage: 'poubelle',
  moisson: 'tracteur', foin: 'tracteur', course: 'f1', rival: 'sportive', taxi: 'supercar', sauts: 'cross',
  livraison: 'camion', depannage: 'camion', gare: 'train',
  sauvetage: 'pompier', herbes: 'pompier', labour: 'tracteur', semis: 'tracteur', vaches: 'tracteur', perdu: 'police',
  demenagement: 'camion', troupeau: 'train', vitesse: 'supercar',
};
const args = process.argv.slice(2);
const level = args.includes('--level') ? +args[args.indexOf('--level') + 1] : 0;
const mobile = args.includes('--mobile');
const only = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--level');
const list = only.length ? only : Object.keys(CASES);
// cas spécial « rival-perd » : on ne bouge pas, le rival doit gagner (échec attendu)
const outDir = '.snaps/vroum-ville-robot';
mkdirSync(outDir, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 5198, strictPort: false, hmr: false } });
await server.listen();
const base = server.resolvedUrls.local[0];
// GPU=1 : vraie carte graphique (bien moins de processeur que le rendu logiciel)
const browser = await chromium.launch({ args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

// Code exécuté dans la page : une stratégie par mission, appelée à chaque pas.
function robotInPage() {
  const g = window.__game, v = window.__vv, P = v.player, ms = v.missions;
  const tp = (x, z, a) => v.tp(x, z, a ?? P.a);
  let pressing = false;
  const hold = (on) => {
    if (on && !pressing) g.press('action');
    if (!on && pressing) g.release('action');
    pressing = on;
  };
  let shot = false, wrongFlash = false;
  const S = {
    course(m) { const t = m.target; tp(t.x, t.z); },
    rival(m) { if (m.count <= 0) { const t = m.target; tp(t.x, t.z); } shot ||= m.count <= 0 && m.d > 15; },
    'rival-perd'(m) { shot ||= m.d > 30; },
    poubelles(m) {
      if (m.lifting) { shot = true; return; }
      const t = m.target;
      if (t) tp(t.x + 2.3, t.z, 0);
    },
    nettoyage(m) { const t = m.target; if (t) tp(t.x, t.z); shot ||= m.got > 4; },
    feu(m) {
      const h = m.house;
      if (Math.hypot(P.x - (h.x + h.w / 2 + 7), P.z - h.z) > 1) tp(h.x + h.w / 2 + 7, h.z, -Math.PI / 2);
      hold(true);
      shot ||= m.hp < m.max * 0.6;
    },
    chat(m) {
      if (m.phase === 0) {
        const t = m.target;
        if (Math.hypot(P.x - t.x, P.z - t.z) > 6) tp(t.x + (t.x > 0 ? 3 : -3), t.z + (t.z > 0 ? 3 : -3));
        hold(true);
        shot ||= m.ext > 0.7;
      } else if (m.phase === 2) {
        hold(false);
        tp(m.spot.x + 2, m.spot.z);
      } else hold(false);
    },
    poursuite(m) { const t = m.target; tp(t.x, t.z); },
    radar(m) {
      if (m.phase === 0 || !m.inZone()) { tp(m.zx, m.zz); return; }
      if (!m.car || m.judged) return;
      const pu = (P.x - m.seg.a.x) * m.ux + (P.z - m.seg.a.z) * m.uz;
      if (Math.abs(m.carT - pu) < 3) {
        if (m.fast || !wrongFlash) {
          wrongFlash ||= !m.fast; // une erreur volontaire pour tester la pénalité
          g.tap('action');
          shot ||= m.fast && m.got >= 1;
        }
      }
    },
    champ(m) {
      const c = v.town.fieldCells.find((q) => !q.cut), z = m === ms.moisson ? P.veh.len / 2 + 0.8 : -P.veh.len / 2 - 1;
      if (c) tp(c.x, c.z - z, 0);
      P.speed = 5;
      shot ||= m.got > 45 || m.got > m.need * 0.85;
    },
    labour(m) { S.champ(m); },
    semis(m) { S.champ(m); },
    moisson(m) { S.champ(m); },
    sauvetage(m) {
      if (m.phase === 1) return S.feu(ms.feu);
      if (Math.hypot(P.x - m.spot.x, P.z - m.spot.z) > 2) tp(m.spot.x, m.spot.z);
      hold(true);
      shot ||= m.got === 1 && m.ext > 0.8;
    },
    herbes(m) {
      const t = m.target;
      if (t && Math.hypot(P.x - t.x, P.z - t.z) > 9) tp(t.x + (P.x > t.x ? 6 : -6), t.z - 5, 0.8);
      hold(true);
      shot ||= m.got === 1 && m.cur?.hp < 0.6;
    },
    vaches(m) { const t = m.target; if (t) tp(t.x + 1, t.z, 0); shot ||= m.got > 0 && m.got === m.n && m.end < 0.8; },
    perdu(m) {
      if (m.phase === 0) tp(m.a.x + 3, m.a.z);
      else if (m.phase === 2) tp(m.b.x + 4, m.b.z);
      shot ||= m.phase === 4;
    },
    demenagement(m) {
      const t = m.phase === 0 ? m.A : m.B;
      if (Math.hypot(P.x - t.x, P.z - t.z) > 7) tp(t.x + 5, t.z - 1);
      shot ||= m.phase === 1 && m.got === 1;
    },
    troupeau(m) {
      if (!m.next()) return;
      const g0 = m.gap(m.next());
      if (g0 > 15) P.s += Math.min(1.5, g0 - 14);
      else g.tap('action');
      shot ||= g0 < 40 && m.got === 1;
    },
    vitesse(m) {
      const [x0, z0, x1, z1] = m.info().droite, X = x1 - x0 > z1 - z0;
      if (!m.on()) tp(X ? 0 : (x0 + x1) / 2, X ? (z0 + z1) / 2 : 0, X ? Math.PI / 2 : 0);
      P.speed = P.veh.top ?? P.veh.maxSpeed;
      shot ||= m.hold > m.need / 2;
    },
    foin(m) { const t = m.target; if (t) tp(t.x + (m.carry ? 0 : 0.5), t.z); shot ||= m.got >= 1 && !!m.carry; },
    livraison(m) {
      if (m.phase === 0) return tp(v.town.depot.x, v.town.depot.z);
      const o = m.list.find((q) => !q.got && Math.hypot(q.x - (m.target?.x ?? 0), q.z - (m.target?.z ?? 0)) < 1);
      if (o) tp(o.h.x + o.h.w / 2 + 3.5, o.h.z, 0);
      shot ||= m.got >= 1;
    },
    depannage(m) {
      if (m.phase === 0) { const t = m.target; tp(t.x + Math.sin(m.a) * 5, t.z + Math.cos(m.a) * 5, m.a); return; }
      // on remorque vers le garage
      const dx = m.drop.x - P.x, dz = m.drop.z - P.z, d = Math.hypot(dx, dz);
      shot ||= d < 60;
      // en ligne droite on bute sur les maisons : on saute dans la rue, 12 m au sud des portes, puis on roule doucement
      if (d > 12.5) tp(m.drop.x, m.drop.z + 12, Math.PI);
      else if (d > 3) tp(P.x + (dx / d) * Math.min(d, 0.25), P.z + (dz / d) * Math.min(d, 0.25), Math.atan2(dx, dz));
    },
    taxi(m) {
      if (m.phase === 0) tp(m.pick.x + 2.5, m.pick.z);
      else if (m.phase === 2) { tp(m.dest.x + 2.5, m.dest.z); shot ||= m.k >= 1; }
      if (m.phase === 0 && Math.hypot(P.x - m.pick.x, P.z - m.pick.z) < 4) shot = true;
    },
    sauts(m) {
      const s = m.ramp && m.target;
      tp(s.x, s.z);
      P.y = 2.4;
    },
    gare(m) {
      // le train glisse jusqu'à la gare puis s'arrête
      const L = v.town.rail.length;
      let gap = (((m.st.s - P.s) % L) + L) % L;
      if (gap > L / 2) gap -= L;
      if (Math.abs(gap) > 1) P.s += Math.sign(gap) * Math.min(Math.abs(gap), 1.2);
      P.speed = 0;
      shot ||= m.phase === 1 && m.alightLeft === 0 && m.crowd.some((p) => p.on && p.mode === 1);
    },
  };
  window.__robot = {
    tick(key, k) {
      const m = v.game.mission;
      if (m) (S[key] ?? S[m.key])(m);
      g.step(k);
      const s = g.state();
      const r = { done: s.done, failed: s.failed, label: s.label, mi: s.mi, mission: s.mission, shot };
      if (shot) shot = false;
      return r;
    },
    release() { hold(false); },
  };
}

let bad = false;
for (const key of list) {
  const mission = key === 'rival-perd' ? 'rival' : key;
  const veh = CASES[mission];
  const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => {
    if (m.text().includes('GL Driver Message')) return;
    if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`);
  });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  await page.goto(`${base}games/vroum-ville/?test&seed=1&reset&veh=${veh}&mission=${mission}${mobile ? '&touch' : ''}`);
  await page.waitForFunction(() => window.__game?.ready && window.__vv, null, { timeout: 30000 });
  if (level) {
    await page.evaluate((lv) => {
      const v = window.__vv;
      v.game.levels[v.player.id] = lv;
      v.game.mission.stop();
      v.game.mission = null;
      v.game.between = 0.01;
    }, level);
    await page.evaluate(() => window.__game.step(2));
  }
  await page.evaluate(robotInPage);
  const start = await page.evaluate(() => window.__game.state());
  let r = null, frames = 0, shotTaken = false, lastLabel = '';
  const labels = new Set();
  for (; frames < 60 * 240; frames += 4) {
    r = await page.evaluate(([k]) => window.__robot.tick(k, 4), [key]);
    if (r.label && r.label !== lastLabel) {
      lastLabel = r.label;
      if (labels.size < 14) labels.add(r.label);
    }
    if (r.shot && !shotTaken) {
      await page.screenshot({ path: `${outDir}/${mobile ? 'mobile-' : ''}${key}.png` });
      shotTaken = true;
    }
    if (r.done > start.done || r.failed > start.failed) break;
  }
  await page.evaluate(() => window.__robot.release());
  await page.evaluate(() => window.__game.step(30));
  if (!shotTaken) await page.screenshot({ path: `${outDir}/${mobile ? 'mobile-' : ''}${key}.png` });
  const end = await page.evaluate(() => window.__game.state());
  const expectFail = key === 'rival-perd';
  const ok = expectFail ? r.failed > start.failed : r.done > start.done;
  const errs = logs.filter((l) => !l.startsWith('[warning]'));
  if (!ok || errs.length) bad = true;
  console.log(`${ok && !errs.length ? '✓' : '✗'} ${key} (${veh}, niv. ${level + 1}) en ${(frames / 60).toFixed(1)} s de jeu · temps donné ${start.missionTime} s · fin : ${JSON.stringify(r.mi)}`);
  console.log(`    textes : ${[...labels].join(' | ')}`);
  console.log(`    après : mission=${end.mission} niveau=${end.level} étoiles=${end.stars}`);
  for (const l of logs) console.log(`    ${l}`);
  await ctx.close();
}
await browser.close();
await server.close();
process.exit(bad ? 1 : 0);
