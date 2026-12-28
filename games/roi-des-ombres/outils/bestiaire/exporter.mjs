// Recadre, retourne (les monstres regardent à gauche) et réduit. node exporter.mjs <dossier des rendus> [id : ce monstre seulement, les autres ne bougent pas]
// Écrit assets/monstres/*.webp et fiches.js.
import sharp from 'sharp'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { BETES } from './betes.mjs';
const S = process.argv[2]; const J = new URL('../../', import.meta.url).pathname; mkdirSync(J + 'assets/monstres', { recursive: true });
const DENS = 2.6, SOUPLE = { golem: 0, chevalier: 7, spectre: 8, loup: 9, demon: 6, gobelin: 2, araignee: 3 }; const seul = process.argv[3]; const F = seul ? { ...(await import('../../fiches.js')).FICHES_MONSTRES } : {}; let total = 0;
for (const [id, b] of Object.entries(BETES)) {
  if (seul && id !== seul) continue;
  const j = JSON.parse(readFileSync(`${S}/${id}.json`)); let B = [1e9, 1e9, 0, 0]; const boites = [];
  for (const p of [0, 1]) { const { data, info } = await sharp(`${S}/${id}-${p}.png`).raw().toBuffer({ resolveWithObject: true }); const c = [1e9, 1e9, 0, 0]; for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 8) { c[0] = Math.min(c[0], x); c[1] = Math.min(c[1], y); c[2] = Math.max(c[2], x); c[3] = Math.max(c[3], y); } boites.push(c); if (c[0] < 2 || c[1] < 2 || c[2] > info.width - 3 || c[3] > info.height - 3) console.log('coupé au bord :', id, p, c, info.width, info.height); B = [Math.min(B[0], c[0]), Math.min(B[1], c[1]), Math.max(B[2], c[2]), Math.max(B[3], c[3])]; }
  const L = Math.max(0, B[0] - 3), T = Math.max(0, B[1] - 3), W = Math.min(j.w, B[2] + 4) - L, H = Math.min(j.h, B[3] + 4) - T, r = b.u * DENS / j.ech, w = Math.round(W * r);
  for (const p of [0, 1]) { const m = await sharp(`${S}/${id}-${p}.png`).extract({ left: L, top: T, width: W, height: H }).flop().resize({ width: w }).webp({ quality: 84, alphaQuality: 92 }).toFile(`${J}assets/monstres/${id}${p ? '-attaque' : ''}.webp`); total += m.size; }
  const P = ([x, y]) => [Math.round((W - (x - L)) * r), Math.round((y - T) * r)], k = +(1 / DENS).toFixed(4), pied = P(j.pied), G = (q) => { const a = P(q); return [Math.round((a[0] - pied[0]) * k), Math.round((pied[1] - a[1]) * k)]; };
  const oeil = (a) => a.map(([x, y, d]) => [...P([x, y]), Math.max(4, Math.round(d * r * .55))]); const t = G(j.tete), d = G(j.dos), on = SOUPLE[b.corps ?? ''] ?? 6;
  F[id] = { k, pied, yeux: oeil(j.yeux[0]), yeuxA: oeil(j.yeux[1]), oeil: b.coul.Ce, souple: on ? [Math.round(w * .68), w] : [w, w + 1], onde: on, bond: 45, milieu: Math.round((P([(boites[0][0] + boites[0][2]) / 2, 0])[0] - pied[0]) * k),
    rep: { t: [...t, Math.round(b.tete[3] * b.u), 0.08], d, e: [[d[0], d[1], 0.1, 32], [d[0] + 16, d[1] - 8, 0.45, 28], [d[0] - 14, d[1] + 2, -0.25, 24]], v: [...G(j.torse), 18] } };
}
writeFileSync(J + 'fiches.js', '// Écrit par outils/bestiaire/exporter.mjs, ne pas modifier à la main.\nexport const FICHES_MONSTRES = {\n' + Object.entries(F).map(([i, f]) => `  ${i}: ${JSON.stringify(f)},`).join('\n') + '\n};\n'); console.log((total / 1e6).toFixed(2), 'Mo');
