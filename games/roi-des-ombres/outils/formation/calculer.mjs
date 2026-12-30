// Cherche, pour chaque type d'équipe, les places où l'on voit le mieux toutes les ombres.
// node outils/formation/calculer.mjs            écrit places.js
// node outils/formation/calculer.mjs 12000 311,230    ne refait que ces types d'équipe
// node outils/formation/calculer.mjs mesure     affiche ce qu'on voit avec places.js
import { createServer } from 'vite'; import sharp from 'sharp'; import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
const ICI = dirname(fileURLToPath(import.meta.url)); const JEU = join(ICI, '../..');
// Mêmes classes que classe() dans main.js : géant au-dessus de 1,05, moyen au-dessus de 0,7.
export const CLASSES = [['neant', 'colosse', 'seigneur', 'rouge', 'scorie', 'reine'], ['vide', 'cendre', 'veilleur', 'ver', 'croc', 'garde', 'plainte'], ['pilleur', 'blanc', 'gobelin', 'loup', 'tisseuse']];
const C = 9, NX = 60, NY = 53, PIED = 484, HEROS = 283, HX = 278, EX = 520;
const RETRAIT = [1, 1, 0.94, 0.87, 0.79, 0.72];
const solY = (z) => PIED - z * (z > 0 ? 80 : 70), solK = (z) => 1 - 0.14 * z;
const CAM = [0.74, 0.74, 0.74, 0.72, 0.69, 0.66, 0.64];
function moteur({ M, T }) {
  const grille = new Uint8Array(NX * NY);
  // pose un masque (centré en x, pieds en y) et rend les cellules couvertes
  const cellules = (m, x, y, k, cam, miroir) => {
    const L = m.w * m.k * k * cam, H = m.h * m.k * k * cam, X = 270 + (x - 270) * cam - L / 2, Y = PIED + (y - PIED) * cam - m.pied * m.k * k * cam, out = [];
    let tot = 0; const pas = C;
    for (let cy = Math.ceil(Y / pas - 0.5); (cy + 0.5) * pas < Y + H; cy++) for (let cx = Math.ceil(X / pas - 0.5); (cx + 0.5) * pas < X + L; cx++) {
      let u = ((cx + 0.5) * pas - X) / L; const v = ((cy + 0.5) * pas - Y) / H; if (miroir) u = 1 - u;
      if (!m.a[Math.min(63, v * 64 | 0) * 64 + Math.min(63, u * 64 | 0)]) continue;
      tot++; if (cx >= 0 && cx < NX && cy >= 0 && cy < NY) out.push(cy * NX + cx);
    }
    return { out, tot };
  };
  const marque = (c) => { for (const i of c.out) grille[i] = 1; };
  const voir = (equipe, places, ennemi) => { // equipe : ids, places : [x, z] ; rend [corps, tête] visibles de chacun
    const cam = CAM[equipe.length]; const g = equipe.filter((i) => T[i] > 1.05).length;
    const kk = equipe.map((id, i) => (T[id] * HEROS / M[id].haut) * (T[id] > 1.05 ? RETRAIT[g - 1] : 1) * solK(places[i][1]));
    const c = equipe.map((id, i) => cellules(M[id], places[i][0], solY(places[i][1]), kk[i], cam, true));
    grille.fill(0);
    for (let i = 0; i < NX * 12; i++) grille[i] = 1; // bandeau du haut
    const ordre = equipe.map((_, i) => i).sort((a, b) => places[a][1] - places[b][1]); const res = [];
    let scene = false; let gene = 0;
    const poseScene = () => { scene = true; const h = cellules(M.heros, HX, PIED, 1, cam, false); for (const i of h.out) if (grille[i] && (i / NX | 0) * C < PIED - 150 * cam) gene++; marque(h); marque(cellules(M[ennemi], EX, PIED, T[ennemi] * HEROS / M[ennemi].haut, cam, false)); };
    for (const i of ordre) {
      if (!scene && places[i][1] >= 0) poseScene();
      const m = M[equipe[i]]; let v = 0; for (const j of c[i].out) if (!grille[j]) v++;
      const [tx, ty, l] = m.t; const hx = 270 + (places[i][0] - (tx - m.milieu) * kk[i] - 270) * cam, hy = PIED + (solY(places[i][1]) - ty * kk[i] - PIED) * cam, r = Math.max(8, l * 1.7 * kk[i] * cam);
      let a = 0, b = 0; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { a++; const cx = (hx + p * r / 2) / C | 0, cy = (hy + q * r / 2) / C | 0; if (hx + p * r / 2 >= 0 && cx < NX && cy >= 0 && cy < NY && !grille[cy * NX + cx]) b++; }
      res[i] = [v / Math.max(1, c[i].tot), b / a]; marque(c[i]);
    }
    return { res, gene };
  };
  return voir;
}
const note = ({ res, gene }) => { let min = 9, s = 0; for (const [c, t] of res) { const v = 0.35 * (res.length < 4 ? c * 1.6 : Math.min(1, c / 0.7)) + 0.65 * t; s += v; min = Math.min(min, v); } return min * 3 + s / res.length - gene * 0.05; };
if (!isMainThread) {
  const { donnees, lots } = workerData; const voir = moteur(donnees); const T = donnees.T; const sortie = {};
  let g = 7; const r = () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // la plus grande au fond, la plus petite devant : les profondeurs descendent toujours
  const range = (p) => { const z = p.map((q) => q[1]).sort((x, y) => y - x); return p.map((q, i) => [q[0], Math.max(z[i], 1.9 - 2.2 * (i + 1) / p.length - 0.6)]); };
  const HAUTS = [ // une équipe sur deux prend d'abord les gardiens de légende
    'neant', 'colosse', 'seigneur', 'rouge', 'reine', 'croc'];
  const bornes = [[-90, 330, 0.4, 1.9], [-100, 420, 0.05, 1.8], [-90, 400, -0.3, 1.2]];
  for (const [a, b, c] of lots) {
    const large = a > 2; bornes[0][0] = bornes[1][0] = large ? -135 : -90; bornes[0][1] = large ? 430 : 330; // beaucoup de géants : ils s'étalent jusque derrière le héros
    const cl = [...Array(a).fill(0), ...Array(b).fill(1), ...Array(c).fill(2)];
    const equipes = Array.from({ length: workerData.essais }, (_, essai) => cl.length && [0, 1, 2].flatMap((q) => { const l = [...CLASSES[q]].map((x) => [r() - (essai % 2 && HAUTS.includes(x) ? 1 : 0), x]).sort().map((x) => x[1]); const n = [a, b, c][q]; while (l.length < n) l.push(l[0]); return l.slice(0, n).sort((x, y) => T[y] - T[x]); }));
    const eval_ = (p) => { let s = 0, m = 9; equipes.forEach((e, i) => { const t = note(voir(e, p, ['neant', 'garde', 'loup'][i % 3])); s += t; m = Math.min(m, t); }); return s / equipes.length * 0.4 + m * 3 - p.reduce((q, [x]) => q + Math.max(0, x - (large ? 430 : 310)) * 0.004, 0); };
    let best = null, bs = -99; const t0 = Date.now(), duree = workerData.ms * cl.length / 6;
    for (let tour = 0; !tour || Date.now() - t0 < duree; tour++) {
      const depart = tour % 3 ? null : best ?? donnees.avant[`${a}${b}${c}`]; // on repart du meilleur connu une fois sur trois
      let p = depart ? depart.map((q) => [...q]) : cl.map((q) => { const [x0, x1, z0, z1] = bornes[q]; return [x0 + r() * (x1 - x0), z0 + r() * (z1 - z0)]; }); p = range(p); let s = eval_(p);
      for (let i = 0, T0 = 1; i < 260; i++, T0 *= 0.985) { const j = r() * p.length | 0; const [x0, x1, z0, z1] = bornes[cl[j]]; const n = p.map((v) => v); n[j] = [Math.max(x0, Math.min(x1, p[j][0] + (r() - 0.5) * 260 * T0)), Math.max(z0, Math.min(z1, p[j][1] + (r() - 0.5) * 1.2 * T0))]; const rn = range(n); const t = eval_(rn); if (t > s) { p = rn; s = t; } }
      if (s > bs) { bs = s; best = p; }
    }
    sortie[`${a}${b}${c}`] = best.map(([x, z]) => [Math.round(x), +z.toFixed(2)]);
  }
  parentPort.postMessage(sortie);
} else {
  const v = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false } });
  const { FICHES_MONSTRES: F } = await v.ssrLoadModule('/games/roi-des-ombres/fiches.js'); const { TAILLES: T } = await v.ssrLoadModule('/games/roi-des-ombres/tailles.js');
  const avant = (await v.ssrLoadModule('/games/roi-des-ombres/places.js').catch(() => ({ PLACES: {} }))).PLACES; const P = process.argv[2] === 'mesure' ? avant : null; await v.close();
  const fic = { ...F, neant: { k: 0.3, pied: [370, 864], yeux: [[171, 304]] } }; const M = {};
  for (const id in fic) { const f = join(JEU, id === 'neant' ? `assets/${id}.webp` : `assets/monstres/${id}.webp`); const { width: w, height: h } = await sharp(f).metadata(); const d = await sharp(f).ensureAlpha().extractChannel(3).resize(64, 64, { fit: 'fill' }).raw().toBuffer(); const a = Uint8Array.from(d, (x) => (x > 100 ? 1 : 0)); let haut = 0; while (!a.subarray(haut * 64, haut * 64 + 64).some(Boolean)) haut++;
    M[id] = { w, h, k: fic[id].k, pied: fic[id].pied[1], a, haut: (fic[id].pied[1] - haut / 64 * h) * fic[id].k, milieu: fic[id].milieu ?? (w / 2 - fic[id].pied[0]) * fic[id].k, t: null }; const y0 = fic[id].yeux[0]; const H0 = M[id].haut; M[id].t = [(y0[0] - fic[id].pied[0]) * fic[id].k, (fic[id].pied[1] - y0[1]) * fic[id].k, H0 * 0.11]; }
  const ha = new Uint8Array(4096); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) ha[y * 64 + x] = Math.abs(x - 32) < (y < 10 ? 8 : 26) ? 1 : 0;
  M.heros = { w: 130, h: 283, k: 1, pied: 283, a: ha };
  if (P) {
    for (const [i, c] of CLASSES.entries()) for (const id of c) if ((T[id] > 1.05 ? 0 : T[id] > 0.7 ? 1 : 2) !== i) console.log('mauvaise classe :', id);
    const voir = moteur({ M, T }); let g = 99; const r = () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const ids = CLASSES.flat(); const cl = (i) => CLASSES.findIndex((c) => c.includes(i)); const bilan = {}; let pire = [];
    for (let n = 1; n <= 6; n++) { let mc = 1, mt = 1, sc = 0, caches = 0, N = 0; for (let q = 0; q < 1500; q++) { const e = ids.map((x) => [r(), x]).sort().slice(0, n).map((x) => x[1]).sort((x, y) => cl(x) - cl(y) || T[y] - T[x]); const cle = [0, 1, 2].map((c) => e.filter((i) => cl(i) === c).length).join(''); const { res } = voir(e, P[cle] ?? P['510'].concat([[60, -1]]), ['neant', 'garde', 'loup'][q % 3]); res.forEach(([c, t], i) => { N++; sc += c; mc = Math.min(mc, c); if (c < 0.25 || (c < 0.4 && t < 0.3)) { caches++; pire.push([+c.toFixed(2), +t.toFixed(2), e[i], cle, e.join(',')]); } }); } bilan[n] = { moyenneVisible: +(sc / N).toFixed(2), pireVisible: +mc.toFixed(2), malVues: `${(100 * caches / N).toFixed(1)} %` }; }
    console.table(bilan); console.log(pire.sort((a, b) => a[0] - b[0]).filter((x, i, l) => l.findIndex((y) => y[3] === x[3]) === i).slice(0, 14).map((x) => x.join(' ')));
  } else {
    const lots = []; for (let a = 0; a <= 6; a++) for (let b = 0; a + b <= 6; b++) for (let c = 0; a + b + c <= 6; c++) if (a + b + c && c <= 5) lots.push([a, b, c]);
    const seuls = process.argv[3]?.split(','); if (seuls) lots.splice(0, lots.length, ...lots.filter((l) => seuls.includes(l.join(''))));
    lots.sort((x, y) => y.reduce((p, q) => p + q) - x.reduce((p, q) => p + q)); const W = 6; const parts = Array.from({ length: W }, (_, i) => lots.filter((_, j) => j % W === i));
    const R = Object.assign({}, avant, ...await Promise.all(parts.map((l) => new Promise((ok, ko) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { donnees: { M, T, avant }, lots: l, ms: +(process.argv[2] ?? 3000), essais: seuls ? 110 : 24 } }); w.on('message', ok); w.on('error', ko); }))));
    writeFileSync(join(JEU, 'places.js'), `// Généré par outils/formation/calculer.mjs : ne pas modifier à la main.\n// Clé : nombre de géants, de moyens, de petits. Valeur : [x, profondeur] de chacun, du plus grand au plus petit.\nexport const PLACES = {\n${Object.keys(R).sort().map((k) => `  '${k}': ${JSON.stringify(R[k])},`).join('\n')}\n};\n`);
    console.log(lots.length, 'formations');
  }
  process.exit(0);
}
