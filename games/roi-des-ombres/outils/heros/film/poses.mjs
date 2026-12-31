// Images de départ et d'arrivée des vidéos du héros : les poses clés de son corps articulé (repos, armé, frappe), un bâton rose dans la main droite.
// Avec la même main aux deux bouts, la vidéo ne change plus l'arme de main.
// Depuis la racine : node games/roi-des-ombres/outils/heros/film/poses.mjs <dossier> [tenues…] : écrit <tenue>-repos.png, <tenue>-<coup>-arme.png et <tenue>-<coup>-frappe.png
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'; import { CADRE, BATON, LONG } from './depart.mjs';
const [, , dossier, ...T] = process.argv; mkdirSync(dossier, { recursive: true });
const v = await createServer({ server: { port: 5383, strictPort: true, hmr: false }, logLevel: 'error' }); await v.listen();
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 100, height: 100 } }); p.on('pageerror', (e) => console.log(String(e)));
await p.route('**/articule.js*', async (r) => { const q = await r.fetch(), t = await q.text(); await r.fulfill({ response: q, body: t.replace('const ECH = 0.45', 'const ECH = 0.75') }); }); // plus fin que dans le jeu
await p.route('**/vide.html', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas id=c width=832 height=832></canvas>' })); await p.goto('http://localhost:5383/vide.html');
const src = readFileSync('games/roi-des-ombres/roi.js', 'utf8').replace(/\r/g, ''), POINGS = Object.fromEntries([...src.matchAll(/^  (\d): \{.*?main: (\[\d+, \d+\]), poing: (\[\[.*?\]\])/gm)].map((m) => [m[1], [JSON.parse(m[2]), JSON.parse(m[3])]])), R = src.match(/^const ROI = \{.*?main: (\[\d+, \d+\]), poing: (\[\[.*?\]\])/m); for (const n of [6, 7]) POINGS[n] = [JSON.parse(R[1]), JSON.parse(R[2])];
for (const n of T.length ? T : [0, 1, 2, 3, 4, 5, 6, 7]) {
  const L = await p.evaluate(async ([n, C, BATON, LONG, [MAIN, poing]]) => {
    const A = await import('/games/roi-des-ombres/articule.js'), I = async (k) => { const i = new Image(); i.src = n < 7 ? `/games/roi-des-ombres/assets/tenues/${n}-${k}.webp` : `/games/roi-des-ombres/assets/roi-${k}.webp`; await i.decode(); return i; };
    const [corps, tronc, membre, loin] = await Promise.all(['corps', 'tronc', 'membre', 'loin'].map(I)), c = document.getElementById('c'), g = c.getContext('2d'), S = 832 / C.cote, out = {}, mains = {};
    A.tient({ prise: 'une', long: LONG, ecart: 25 });
    const pose = (nom, k, combo) => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = C.fond; g.fillRect(0, 0, 832, 832); g.setTransform(S, 0, 0, S, -C.x * S, -C.y * S); g.imageSmoothingQuality = 'high';
      const q = k === null ? null : A.coupArticule(n, tronc, membre, loin, null, combo, k), P = A.pointe(n); let m;
      if (q) { g.drawImage(q.img, ...A.CADRE); m = A.main(q.p, n); } else { g.drawImage(corps, 0, 0); m = { x: MAIN[0], y: MAIN[1], axe: Math.atan2(P[1] - MAIN[1], P[0] - MAIN[0]), avant: 0 }; }
      const x = Math.cos(m.axe), y = Math.sin(m.axe); g.strokeStyle = BATON; g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); g.moveTo(m.x - x * 46, m.y - y * 46); g.lineTo(m.x + x * LONG, m.y + y * LONG); g.stroke();
      g.save(); g.translate(m.x, m.y); g.rotate(m.avant); g.translate(-MAIN[0], -MAIN[1]); g.beginPath(); for (const [a, b] of poing) g.lineTo(a, b); g.clip(); g.drawImage(corps, 0, 0); g.restore();
      mains[nom] = [(m.x - C.x) * 640 / C.cote, (m.y - C.y) * 640 / C.cote, m.axe]; out[nom] = c.toDataURL('image/png').split(',')[1];
    };
    pose('repos', null); pose('haut-leve', 0.045, 0); for (const [i, nom] of ['haut', 'taille', 'estoc'].entries()) { pose(nom + '-arme', 0.26, i); pose(nom + '-frappe', 0.39, i); }
    return { out, mains };
  }, [+n, CADRE, BATON, LONG, POINGS[n]]);
  writeFileSync(`${dossier}/${n}-mains.json`, JSON.stringify(L.mains)); for (const [k, d] of Object.entries(L.out)) writeFileSync(`${dossier}/${n}-${k}.png`, Buffer.from(d, 'base64'));
}
await b.close(); process.exit(0);
