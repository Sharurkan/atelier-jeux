// Le combat d'un dieu à son portail, puis sa victoire, et ses écrans. Depuis la racine : node games/roi-des-ombres/outils/mythes/gardien.mjs <dossier> <id> [combat,ecrans]
import { createServer } from 'vite'; import { chromium } from 'playwright'; import sharp from 'sharp';
const S = process.argv[2], id = process.argv[3], quoi = (process.argv[4] ?? 'combat,ecrans').split(',');
const PORTAIL = { seraphin: 200, sylve: 300, abysse: 400, brasier: 500, faucheuse: 600, aurore: 700 }[id];
const v = await createServer({ server: { port: 5392, strictPort: true, hmr: false } }); await v.listen();
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 1 }); const err = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) err.push(m.text()); }); p.on('pageerror', (e) => err.push(String(e)));
const base = `http://localhost:5392/games/roi-des-ombres/?test&seed=1&portail=${PORTAIL}&meilleur=${PORTAIL}&niv=300`;
const planche = async (im, nom) => sharp({ create: { width: 1620, height: 960 * Math.ceil(im.length / 3), channels: 3, background: '#000' } }).composite(im.map((input, i) => ({ input, left: (i % 3) * 540, top: (i / 3 | 0) * 960 }))).png().toFile(`${S}/${nom}.png`);
const va = async (u) => { await p.goto(u); await p.waitForFunction(() => window.__game); await p.evaluate(async (id) => (await import('/games/roi-des-ombres/pantins-mythes.js')).chargeDieu(id), id); await p.waitForTimeout(400); };
const pas = (n) => p.evaluate(async (k) => { const { R, M } = await import('/games/roi-des-ombres/etat.js'); R.vie = M.vieMax(); window.__game.step(k); }, n);
if (quoi.includes('combat')) {
  await va(base); const im = [];
  await p.evaluate(async () => { const { R, M, S } = await import('/games/roi-des-ombres/etat.js'); S.vita *= 3; S.force *= 2; Object.assign(R, { ennemi: null, vague: M.vagues(), bossOk: true, phase: 'marche', t: 0.1 }); });
  for (const n of [40, 40, 60, 100, 120]) { for (let k = 0; k < n; k += 10) await pas(10); await p.waitForTimeout(60); im.push(await p.screenshot()); }
  console.log(await p.evaluate(async () => { const { R, S } = await import('/games/roi-des-ombres/etat.js'); const e = R.ennemi; const x = { id: e?.id, mythe: e?.mythe, reste: e && e.vie / e.max, phase: R.phase, portail: S.portail, sante: R.vie }; if (e) e.vie = e.max * 1e-9; return x; }));
  for (const n of [30, 170, 200, 260]) { for (let k = 0; k < n; k += 10) await pas(10); await p.waitForTimeout(60); im.push(await p.screenshot()); }
  console.log(await p.evaluate(async () => { const { R, S } = await import('/games/roi-des-ombres/etat.js'); return { portail: S.portail, equipe: S.equipe, phase: R.phase }; }));
  await planche(im, `${id}-gardien`);
}
if (quoi.includes('ecrans')) {
  const im = []; const tous = 'seraphin:210,sylve:210,abysse:210,neant:206,reine:206,rouge:200';
  for (const q of [`&equipe=${tous}&onglet=2`, `&equipe=${tous}&montre=fiche&id=${id}`, `&equipe=${tous}&montre=album`, '&montre=horizon&meilleur=170', '&equipe=seraphin:300,sylve:300,abysse:300,brasier:300,faucheuse:300,aurore:300&onglet=2']) {
    await va(base + q);
    if (q.includes('fiche')) await p.evaluate(async (id) => { (await import('/games/roi-des-ombres/etat.js')).game.ombre = id; }, id);
    if (q.includes('album')) await p.evaluate(async () => { (await import('/games/roi-des-ombres/etat.js')).game.page = 3; });
    await pas(20); await p.waitForTimeout(500); await pas(10); im.push(await p.screenshot());
  }
  await p.evaluate(async () => { const { game } = await import('/games/roi-des-ombres/etat.js'); (await import('/games/roi-des-ombres/navigation.js')).trouve('aurore', 'album'); }); await pas(10); im.push(await p.screenshot());
  await planche(im, `${id}-ecrans`);
}
if (quoi.includes('pouvoirs')) { // les six ensemble contre un chef, puis les lieux lointains
  const im = []; const six = 'seraphin:300,sylve:300,abysse:300,brasier:300,faucheuse:300,aurore:300';
  await va(base.replace(/portail=\d+/, 'portail=35').replace(/meilleur=\d+/, 'meilleur=700') + '&equipe=' + six);
  await p.evaluate(async () => { const { R, M } = await import('/games/roi-des-ombres/etat.js'); for (const x of ['sylve', 'abysse', 'brasier', 'faucheuse', 'aurore']) await (await import('/games/roi-des-ombres/pantins-mythes.js')).chargeDieu(x); Object.assign(R, { ennemi: null, vague: M.vagues(), bossOk: true, phase: 'marche', t: 0.1 }); });
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 9; k++) { await p.evaluate(async (i) => { const { R } = await import('/games/roi-des-ombres/etat.js'); if (R.ennemi && !R.ennemi.vu) { R.ennemi.vu = 1; R.ennemi.max *= 1e60; R.ennemi.vie = R.ennemi.max * 0.95; } R.piege = null; if (R.ennemi && i === 3) R.ennemi.vie = R.ennemi.max * 0.2501; }, i); await pas(i === 3 ? 4 : 10); await p.waitForTimeout(20); }
    im.push(await p.screenshot());
  }
  for (const page of [0, 1]) { await p.evaluate(async (n) => { const { game, S } = await import('/games/roi-des-ombres/etat.js'); (await import('/games/roi-des-ombres/navigation.js')).ouvreEcran('expe'); game.pageExpe = n; }, page); await pas(5); await p.waitForTimeout(500); await pas(5); im.push(await p.screenshot()); }
  await p.evaluate(async () => { const { S } = await import('/games/roi-des-ombres/etat.js'); (await import('/games/roi-des-ombres/navigation.js')).toutEnvoyer(); for (const l of [3, 4, 5]) if (S.missions[l]) S.missions[l].fin = Date.now() - 1000; }); await pas(10); im.push(await p.screenshot());
  await p.evaluate(async () => { const { A } = await import('/games/roi-des-ombres/etat.js'); for (const l of [3, 4, 5]) A.rentre(l); }); await pas(10); im.push(await p.screenshot());
  await p.evaluate(async () => { (await import('/games/roi-des-ombres/navigation.js')).ouvreEcran(null); (await import('/games/roi-des-ombres/navigation.js')).ouvreStats(true); }); await pas(10); im.push(await p.screenshot());
  await planche(im, id + '-pouvoirs');
}
console.log('erreurs', err); await b.close(); await v.close(); process.exit(0);
