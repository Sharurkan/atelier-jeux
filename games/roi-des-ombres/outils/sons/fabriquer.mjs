// Fabrique assets/sons.bin (chaque son est un petit fichier Ogg Opus, tous mis bout à bout) et assets/sons.json (où est chacun).
// Depuis la racine du dépôt : node games/roi-des-ombres/outils/sons/decode.mjs (une fois), puis fabriquer.mjs
// Une recette inchangée n'est pas recalculée. Changer une brique commune de recettes.mjs ou bibli.mjs : ajouter « tout ».
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { finit, mesure } from './bibli.mjs';
import { RECETTES, recette } from './recettes.mjs';
import { encode } from './encode.mjs';
const JEU = 'games/roi-des-ombres/assets/';
const T = '.snaps/sons-ombres/finis/';
fs.mkdirSync(T, { recursive: true });
const tout = process.argv.includes('tout');
const liste = []; const neufs = [];
for (const [nom, q] of Object.entries(RECETTES)) for (let v = 0; v < q.nb; v++) {
  const cle = createHash('md5').update(`${q.db}|${q.f}`).digest('hex').slice(0, 10);
  const f = `${T}${nom}-${v}`; const e = { nom, v, f };
  liste.push(e);
  if (!tout && fs.existsSync(f + '.json') && JSON.parse(fs.readFileSync(f + '.json')).cle === cle) continue;
  const s = finit(recette(nom, v), q.db);
  const m = mesure(s);
  if (!Number.isFinite(m.volume)) throw new Error('son cassé : ' + nom);
  m.alerte = [m.crete > -0.8 && 'CRÊTE', Math.abs(m.volume - q.db) > 1.6 && 'VOLUME', m.perte > 8 && 'SOURD SUR TABLETTE', m.aigre > 0.45 && 'AIGRE'].filter(Boolean).join(' ');
  console.log(`${(nom + ' ' + (v + 1)).padEnd(18)} ${m.duree.toFixed(2)} s  ${m.volume.toFixed(1).padStart(6)} dB  crête ${m.crete.toFixed(1).padStart(6)}  centre ${String(Math.round(m.centre)).padStart(5)} Hz  perte tablette ${m.perte.toFixed(1).padStart(4)} dB  aigre ${(m.aigre * 100).toFixed(0).padStart(2)} %  ${m.alerte}`);
  fs.writeFileSync(f + '.f32', Buffer.concat([Buffer.from(s.g.buffer), Buffer.from(s.d.buffer)]));
  neufs.push({ ...e, m: { cle, ...m } });
}
if (neufs.length) { const o = await encode(neufs.map((e) => e.f + '.f32')); neufs.forEach((e, i) => { fs.writeFileSync(e.f + '.ogg', o[i]); fs.writeFileSync(e.f + '.json', JSON.stringify(e.m)); }); }
const table = {}; const o = []; let t = 0; let d = 0;
for (const e of liste) { const b = fs.readFileSync(e.f + '.ogg'); const m = JSON.parse(fs.readFileSync(e.f + '.json')); (table[e.nom] ??= { ...(RECETTES[e.nom].db >= -19 && { g: 1 }), v: [] }).v.push([t, b.length, +m.duree.toFixed(2)]); o.push(b); t += b.length; d += m.duree; }
fs.writeFileSync(JEU + 'sons.bin', Buffer.concat(o));
fs.writeFileSync(JEU + 'sons.json', JSON.stringify(table));
console.log(`${neufs.length} sons refaits sur ${liste.length}, ${d.toFixed(0)} s en tout, assets/sons.bin : ${Math.round(t / 1024)} ko`);
