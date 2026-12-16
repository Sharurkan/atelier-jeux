// Joue un jeu en headless (mode ?test), fait des captures, sort l'état et les erreurs.
//
// npm run snap -- <slug> [options]
//   --actions "right*30,action,wait*60"  touches tenues N frames, wait = attendre N frames
//   --frames 120      frames avant chaque capture (défaut 120)
//   --shots 3         nombre de captures (défaut 1)
//   --seed 1          graine (défaut 1)
//   --mobile          écran de téléphone (390x844, tactile)
//   --title           rester sur l'écran titre
//   --look b          variante visuelle
//   --variants "a,b,c"  une capture par look + planche comparative (planche.png)
//   --cover           copie la capture dans games/<slug>/cover.png (vignette galerie)
//   --perf            mesure le temps par frame (moyenne, p95)
//   --all             tous les jeux
//   --query "a=1&b=2"  paramètres d'URL en plus (lus par le jeu via params.get)
//
// Sorties : .snaps/<slug>/*.png et .snaps/<slug>/rapport.json. Code de sortie 1 si erreur.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, readdirSync, existsSync, writeFileSync, copyFileSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = { frames: 120, shots: 1, seed: 1, actions: '', look: '', variants: '', mobile: false, title: false, cover: false, perf: false, all: false, query: '' };
const games = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (!a.startsWith('--')) games.push(a);
  else {
    const k = a.slice(2);
    if (typeof opt[k] === 'boolean') opt[k] = true;
    else if (k in opt) opt[k] = args[++i] ?? '';
    else {
      console.error(`Option inconnue : ${a}`);
      process.exit(2);
    }
  }
}
opt.frames = +opt.frames;
opt.shots = +opt.shots;
opt.seed = +opt.seed;

if (opt.all && existsSync('games')) {
  games.push(...readdirSync('games').filter((g) => existsSync(`games/${g}/index.html`)));
}
if (!games.length) {
  console.error(opt.all ? 'Aucun jeu dans games/.' : 'Usage : npm run snap -- <slug> [options]');
  process.exit(opt.all ? 0 : 2);
}

const server = await createServer({ logLevel: 'error', server: { port: 5199, strictPort: false, hmr: false } });
await server.listen();
const base = server.resolvedUrls.local[0];
// Navigateur : celui de Playwright, sinon CHROMIUM_PATH ou le Chromium préinstallé des sessions cloud.
const launchArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: launchArgs }).catch((e) => {
  const path = process.env.CHROMIUM_PATH || (existsSync('/opt/pw-browsers/chromium') && '/opt/pw-browsers/chromium');
  if (!path) throw e;
  return chromium.launch({ args: launchArgs, executablePath: path });
});

async function run(slug, look, outDir) {
  const ctxOpts = opt.mobile
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 720 } };
  const context = await browser.newContext(ctxOpts);
  const page = await context.newPage();
  await page.addInitScript({ path: new URL('./memoire-gpu.js', import.meta.url).pathname.replace(/^\/(\w:)/, '$1') });
  const logs = [];
  page.on('console', (m) => {
    if (m.text().includes('GL Driver Message')) return; // bruit du rendu logiciel headless
    if (m.location()?.url?.endsWith('/favicon.ico')) return; // pas une erreur du jeu
    const where = m.text().startsWith('Failed to load resource') && m.location()?.url ? ` : ${m.location().url.replace(base, '/')}` : '';
    if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}${where}`);
  });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

  const q = ['test', `seed=${opt.seed}`];
  if (opt.title) q.push('screen=title');
  if (opt.mobile) q.push('touch');
  if (look) q.push(`look=${encodeURIComponent(look)}`);
  if (opt.query) q.push(opt.query);
  const prefix = `${opt.mobile ? 'mobile-' : ''}${look ? `${look}-` : ''}`;
  const shots = [];
  let state = null;
  let perf = null;
  let debugInfo = null;
  let vram = null;

  try {
    await page.goto(`${base}games/${slug}/?${q.join('&')}`);
    await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60000 });
    for (const item of opt.actions.split(',').map((s) => s.trim()).filter(Boolean)) {
      const [action, n = '1'] = item.split('*');
      if (action === 'wait') await page.evaluate((k) => window.__game.step(k), +n);
      else await page.evaluate(([a, k]) => window.__game.hold(a, k), [action, +n]);
    }
    for (let i = 0; i < opt.shots; i++) {
      await page.evaluate((k) => window.__game.step(k), opt.frames);
      const file = join(outDir, `${prefix}${i + 1}.png`);
      await page.screenshot({ path: file });
      shots.push(file);
    }
    if (opt.perf) {
      perf = await page.evaluate(() => {
        const t = [];
        for (let i = 0; i < 300; i++) {
          const s = performance.now();
          window.__game.step(1);
          t.push(performance.now() - s);
        }
        t.sort((a, b) => a - b);
        const avg = t.reduce((a, b) => a + b, 0) / t.length;
        return { frames: t.length, moyenneMs: +avg.toFixed(2), p95Ms: +t[Math.floor(t.length * 0.95)].toFixed(2), maxMs: +t[t.length - 1].toFixed(2) };
      });
    }
    state = await page.evaluate(() => window.__game.state());
    debugInfo = await page.evaluate(() => window.__game.debugInfo());
    vram = await page.evaluate(() => window.__vram?.() ?? null);
  } catch (e) {
    logs.push(`[snap] ${String(e.message).split('\n')[0]}`);
    try {
      const file = join(outDir, `${prefix}erreur.png`);
      await page.screenshot({ path: file });
      shots.push(file);
    } catch {
      /* page fermée */
    }
  }
  await context.close();
  return { look: look || null, shots, state, perf, debugInfo, vram, logs };
}

// Planche comparative : les captures côte à côte avec leur nom.
async function contactSheet(results, file) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 100 } });
  const cells = results
    .map((r) => {
      const img = r.shots[0] ? `data:image/png;base64,${readFileSync(r.shots[0]).toString('base64')}` : '';
      return `<figure><img src="${img}"><figcaption>${r.look}</figcaption></figure>`;
    })
    .join('');
  const cols = Math.min(results.length, 3);
  await page.setContent(`<style>
    body{margin:0;padding:24px;background:#16161a;font:bold 28px system-ui;color:#fff;display:grid;grid-template-columns:repeat(${cols},1fr);gap:20px}
    figure{margin:0} img{width:100%;border-radius:10px;display:block;box-shadow:0 6px 20px #0008}
    figcaption{text-align:center;padding-top:10px}</style>${cells}`);
  await page.screenshot({ path: file, fullPage: true });
  await page.close();
}

let failed = false;
for (const slug of games) {
  if (!existsSync(`games/${slug}/index.html`)) {
    console.error(`✗ jeu introuvable : games/${slug}`);
    failed = true;
    continue;
  }
  const outDir = join('.snaps', slug);
  mkdirSync(outDir, { recursive: true });
  const looks = opt.variants ? opt.variants.split(',').map((s) => s.trim()).filter(Boolean) : [opt.look];
  const results = [];
  for (const look of looks) results.push(await run(slug, look, outDir));

  let sheet = null;
  if (opt.variants && results.length > 1) {
    sheet = join(outDir, `${opt.mobile ? 'mobile-' : ''}planche.png`);
    await contactSheet(results, sheet);
  }
  if (opt.cover && results[0].shots[0]) copyFileSync(results[0].shots[0], `games/${slug}/cover.png`);

  const hasErr = results.some((r) => r.logs.some((l) => !l.startsWith('[warning]')));
  failed ||= hasErr;
  const report = { jeu: slug, seed: opt.seed, frames: opt.frames, actions: opt.actions, mobile: opt.mobile, planche: sheet, resultats: results };
  writeFileSync(join(outDir, 'rapport.json'), JSON.stringify(report, null, 2));
  if (opt.mobile) writeFileSync(join(outDir, 'rapport-mobile.json'), JSON.stringify(report, null, 2)); // lu par npm run poids

  console.log(`${hasErr ? '✗' : '✓'} ${slug}`);
  for (const r of results) {
    if (r.look) console.log(`  look ${r.look}`);
    for (const s of r.shots) console.log(`  capture : ${resolve(s)}`);
    if (r.state) console.log(`  état    : ${JSON.stringify(r.state)}`);
    if (r.debugInfo) console.log(`  debug   : ${JSON.stringify(r.debugInfo)}`);
    if (r.vram?.total) console.log(`  mémoire : ${r.vram.total} Mo de mémoire graphique (textures ${r.vram.textures}, géométrie ${r.vram.geometrie})`);
    if (r.perf) console.log(`  perf    : ${JSON.stringify(r.perf)}`);
    for (const l of r.logs) console.log(`  ${l}`);
  }
  if (sheet) console.log(`  planche : ${resolve(sheet)}`);
  if (opt.cover) console.log(`  vignette : games/${slug}/cover.png`);
}

await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
