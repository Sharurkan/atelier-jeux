// Images de départ et d'arrivée des vidéos du héros : les poses clés de son corps articulé (repos, armé, frappe), un bâton rose dans la main droite.
// Avec la même main aux deux bouts, la vidéo ne change plus l'arme de main.
// Depuis la racine : node games/roi-des-ombres/outils/heros/film/poses.mjs <dossier> [tenues…] : écrit <tenue>-repos.png, <tenue>-<coup>-arme.png et <tenue>-<coup>-frappe.png
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'; import { CADRE, GRAND, BATON, BATON2, LONG, COURT } from './depart.mjs';
const [, , dossier, ...T] = process.argv; mkdirSync(dossier, { recursive: true });
const v = await createServer({ server: { port: 5383, strictPort: true, hmr: false }, logLevel: 'error' }); await v.listen();
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 100, height: 100 } }); p.on('pageerror', (e) => console.log(String(e)));
await p.route('**/articule.js*', async (r) => { const q = await r.fetch(), t = await q.text(); await r.fulfill({ response: q, body: t.replace('const ECH = 0.45', 'const ECH = 0.75') }); }); // plus fin que dans le jeu
await p.route('**/vide.html', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas id=c width=832 height=832></canvas>' })); await p.goto('http://localhost:5383/vide.html');
// La prise des mains, lue dans roi.js
const src = readFileSync('games/roi-des-ombres/roi.js', 'utf8').replace(/\r/g, ''), prises = new Function(src.slice(src.indexOf('const ROI = {'), src.indexOf('const ROIS =')) + '; return [ROI, COUPE];')();
// Trois séries : l'épée (4), les deux dagues (4d) et les grands écrans, vus de plus près (4g). Un nom de série seul suffit : 4d.
for (const serie of T.length ? T : ['', 'd', 'g'].flatMap((q) => [0, 1, 2, 3, 4, 5, 6, 7].map((n) => n + q))) {
  const n = parseInt(serie), type = serie.slice(1), M = { ...prises[0], ...prises[1][n] }, grand = type === 'g';
  const L = await p.evaluate(async ([n, type, C, W, BATONS, LONG, M]) => {
    const A = await import('/games/roi-des-ombres/articule.js'), I = async (k) => { const i = new Image(); i.src = n < 7 ? `/games/roi-des-ombres/assets/tenues/${n}-${k}.webp` : `/games/roi-des-ombres/assets/roi-${k}.webp`; await i.decode(); return i; };
    const [corps, tronc, membre, loin] = await Promise.all(['corps', 'tronc', 'membre', 'loin'].map(I)), c = document.getElementById('c'); c.width = c.height = W; const g = c.getContext('2d'), S = W / C.cote, out = {}, mains = {};
    A.tient({ prise: type ? 'dagues' : 'une', long: LONG, ecart: 25 });
    const pose = (nom, k, combo) => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = C.fond; g.fillRect(0, 0, W, W); g.setTransform(S, 0, 0, S, -C.x * S, -C.y * S); g.imageSmoothingQuality = 'high';
      const q = k === null ? null : k === 'appel' ? A.appel(n, tronc, membre, loin, null) : A.coupArticule(n, tronc, membre, loin, null, combo, k), P = A.pointe(n); let m, m2;
      if (q) { g.drawImage(q.img, ...A.CADRE); m = A.main(q.p, n); m2 = A.mainGauche(q.p, n); } else { g.drawImage(corps, 0, 0); m = { x: M.main[0], y: M.main[1], axe: Math.atan2(P[1] - M.main[1], P[0] - M.main[0]), avant: 0 }; m2 = { x: M.main2[0], y: M.main2[1], axe: Math.atan2(206, -116), avant: 0 }; }
      const tenu = (m, coul, O, poing, img) => {
        const x = Math.cos(m.axe), y = Math.sin(m.axe); g.strokeStyle = coul; g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); g.moveTo(m.x - x * 46, m.y - y * 46); g.lineTo(m.x + x * LONG, m.y + y * LONG); g.stroke();
        g.save(); g.translate(m.x, m.y); g.rotate(m.avant); g.translate(-O[0], -O[1]); g.beginPath(); for (const [a, b] of poing) g.lineTo(a, b); g.clip(); g.drawImage(img, 0, 0); g.restore();
      };
      if (type) tenu(m2, BATONS[1], M.main2, M.poing2, corps); tenu(m, BATONS[0], M.main, M.poing, corps);
      const ou = (m) => [(m.x - C.x) / C.cote, (m.y - C.y) / C.cote, m.axe]; // en part de l'image
      mains[nom] = type ? [...ou(m), ...ou(m2)] : [ou(m)[0] * 640, ou(m)[1] * 640, m.axe]; out[nom] = c.toDataURL('image/png').split(',')[1];
    };
    pose('repos', null);
    if (type !== 'g') { pose('haut-leve', 0.045, 0); for (const [i, nom] of ['haut', 'taille', 'estoc'].entries()) { pose(nom + '-arme', 0.26, i); pose(nom + '-frappe', 0.39, i); if (type) pose(nom + '-suite', 0.48, i); } }
    if (!type) pose('appel', 'appel');
    return { out, mains };
  }, [n, type, grand ? GRAND : CADRE, grand ? 1200 : 832, [BATON, BATON2], type ? COURT : LONG, M]);
  writeFileSync(`${dossier}/${serie}-mains.json`, JSON.stringify(L.mains)); for (const [k, d] of Object.entries(L.out)) writeFileSync(`${dossier}/${serie}-${k}.png`, Buffer.from(d, 'base64'));
}
await b.close(); process.exit(0);
