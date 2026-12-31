// node ranger.mjs <dossier> : range les lieux sculptés dans assets/objets, chacun dans un cadre fixe (en unités de la sculpture) que le jeu connaît
import sharp from 'sharp'; import { existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const D = process.argv[2], out = fileURLToPath(new URL('../../assets/objets/', import.meta.url)); let total = 0;
const CADRES = { p: [[-150, -208, 300, 356], 460], t: [[-200, -62, 400, 196], 540], autel: [[-200, -224, 400, 372], 620], b: [[-90, -238, 180, 312], 220], mat: [[-115, -310, 230, 446], 200], cadeau: [[-140, -170, 280, 300], 150], e: [[-246, -150, 492, 240], 984] };
const NOMS = { p: 'porte-', t: 'tour-', b: 'etendard-', e: 'lieu-' };
const { BETES } = await import('./betes.mjs');
await Promise.all(Object.keys(BETES).filter((n) => existsSync(`${D}/${n}-0.png`)).map(async (n) => {
  const g = n.includes('-') ? n[0] : n, [[x, y, w, h], L] = CADRES[g], f = `${D}/${n}-0.png`, m = await sharp(f).metadata(), [vx, vy, vw] = g === 'e' ? [-246, -150, 492] : [-230, -310, 460], u = m.width / vw;
  const r = await sharp(f).extract({ left: Math.round((x - vx) * u), top: Math.round((y - vy) * u), width: Math.round(w * u), height: Math.min(m.height - Math.round((y - vy) * u), Math.round(h * u)) }).resize(L, Math.round((L * h) / w), { fit: 'fill' }).webp({ quality: 84 }).toFile(`${out}${(NOMS[g] ?? '') + n.replace(/^.-/, '')}.webp`); total += r.size;
}));
console.log((total / 1e6).toFixed(2), 'Mo');
