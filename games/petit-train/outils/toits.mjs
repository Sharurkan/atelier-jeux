// Vraie couleur des toits, lue sur la photo aérienne du SPW (ortho printemps 2025, CC-BY 4.0), bâtiment par bâtiment.
//   node games/petit-train/outils/toits.mjs  ->  assets/toits.bin et toits-retour.bin (u16 RVB 5-6-5 par bâtiment, 0 = inconnu)
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { cadreImage as cadre, DLA, DLO, N } from './spw.mjs';
const sharp = createRequire(import.meta.url)('sharp');
sharp.concurrency(1);
const S = new URL('./brut/spw/', import.meta.url), A = new URL('../assets/', import.meta.url);
const VOILE = [28, 43, 54]; // voile bleu de l'air entre l'avion et le sol, à retirer
const stat = {}, hr = new Array(16).fill(0);
for (const nom of ['ligne', 'ligne-retour']) {
  const l = JSON.parse(fs.readFileSync(new URL(nom + '.json', A))), b = fs.readFileSync(new URL(nom + '.bin', A)), e = l.index.find((q) => q.name === 'buildings');
  const B = new Float32Array(b.buffer.slice(b.byteOffset + e.off, b.byteOffset + e.off + e.len * 4)), O = l.origin, { fe, fn } = l.rot, KX = Math.cos((O.lat * Math.PI) / 180) * 111320, NB = B.length / 8;
  const geo = (x, z) => [O.lat + (-x * fe - z * fn + (O.n || 0)) / 110540, O.lon + (x * fn - z * fe + (O.e || 0)) / KX];
  const par = new Map(), out = new Uint16Array(NB);
  for (let i = 0; i < NB; i++) { const [la, lo] = geo(B[i * 8 + 1], B[i * 8 + 2]), t = `${Math.floor(la / DLA)}_${Math.floor(lo / DLO)}`; if (!par.has(t)) par.set(t, []); par.get(t).push(i); }
  let lus = 0;
  for (const [t, L] of par) {
    const f = new URL(`ortho-${t}.png`, S);
    if (!fs.existsSync(f)) { console.log('pas d’image', t, L.length); continue; }
    const im = await sharp(fs.readFileSync(f)).removeAlpha().raw().toBuffer(), [lo0, la0, lo1, la1] = cadre(t);
    for (const i of L) {
      const [, x, z, w, d, an] = B.subarray(i * 8), c = Math.cos(an), s = Math.sin(an), P = [];
      // à 1 m du bord : ni rue, ni jardin, ni ombre portée
      const a = Math.max(0.3, w / 2 - 1.1), g = Math.max(0.3, d / 2 - 1.1), nu = Math.min(9, Math.ceil(a / 0.75)), nv = Math.min(9, Math.ceil(g / 0.75));
      for (let u = -nu; u <= nu; u++) for (let v = -nv; v <= nv; v++) {
        const p = (u / nu) * a, q = (v / nv) * g, [la, lo] = geo(x + c * p - s * q, z + s * p + c * q);
        const X = Math.floor(((lo - lo0) / (lo1 - lo0)) * N), Y = Math.floor(((la1 - la) / (la1 - la0)) * N);
        if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
        const o = (Y * N + X) * 3; P.push([im[o], im[o + 1], im[o + 2], im[o] + im[o + 1] + im[o + 2]]);
      }
      if (P.length < 4) continue;
      P.sort((p, q) => p[3] - q[3]);
      const K = P.slice(Math.floor(P.length * 0.35), Math.ceil(P.length * 0.85)), m = [0, 1, 2].map((k) => Math.max(12, Math.min(255, (K.reduce((r, p) => r + p[k], 0) / K.length - VOILE[k]) * 1.25)));
      out[i] = Math.max(1, ((Math.round(m[0]) >> 3) << 11) | ((Math.round(m[1]) >> 2) << 5) | (Math.round(m[2]) >> 3));
      lus++;
      hr[Math.min(15, Math.floor((m[0] / m[2]) * 5))]++;
      const ro = m[0] / (m[2] + 1), v = (m[0] + m[1] + m[2]) / 3, g2 = ro > 1.5 ? 'orange' : ro > 1.22 ? 'brun' : v > 175 ? 'clair' : v > 110 ? 'gris' : 'sombre';
      stat[g2] = (stat[g2] || 0) + 1; (stat['_' + g2] ||= [0, 0, 0]).forEach((_, k) => (stat['_' + g2][k] += m[k]));
    }
  }
  fs.writeFileSync(new URL(nom === 'ligne' ? 'toits.bin' : 'toits-retour.bin', A), Buffer.from(out.buffer));
  console.log(nom, lus, '/', NB);
}
for (const k in stat) if (k[0] !== '_') console.log(k, stat[k], stat['_' + k].map((v) => Math.round(v / stat[k])).join(' '));
console.log('R/B par 0,2 :', hr.join(' '));
