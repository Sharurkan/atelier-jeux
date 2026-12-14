// Écarte les supports de caténaire plantés sur la rue d'un passage à niveau : mât, poutre et pendules glissent ensemble le long de la voie.
//   node mats-passages.mjs   (depuis outils/, après ligne-reelle.mjs et abords-compacts.mjs ; on peut le relancer sans risque)
import fs from 'node:fs';
import { createTrack } from '../track.js';
import { chaussees } from './rect.mjs';
const MARGE = 2.9; // m du bord de la chaussée : trottoir et un peu d'air
const abords = JSON.parse(fs.readFileSync('../assets/abords.json')), T = { Float32Array, Int16Array, Int32Array, Uint8Array };
for (const nom of ['ligne', 'ligne-retour']) {
  const head = JSON.parse(fs.readFileSync(`../assets/${nom}.json`)), b = fs.readFileSync(`../assets/${nom}.bin`), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), arr = {};
  for (const e of head.index) arr[e.name] = new T[e.type](ab, e.off, e.len);
  const track = createTrack({ ...head, arr }), F = {}, L = {}, N = 6, R = chaussees(abords, head), M = arr.mats, bouges = [];
  const bord = (x, z, P) => Math.min(99, ...P.map((r) => { const c = Math.cos(r.ang), s = Math.sin(r.ang), a = Math.abs((x - r.x) * c + (z - r.z) * s) - r.w / 2, e = Math.abs(-(x - r.x) * s + (z - r.z) * c) - r.d / 2; return a > 0 && e > 0 ? Math.hypot(a, e) : Math.max(a, e); }));
  for (const u of head.crossings) {
    track.frame(u, F);
    const P = R.filter((r) => Math.hypot(r.x - F.x, r.z - F.z) < 40 + r.w / 2), S = new Set();
    for (let i = 0; i < M.length; i += N) if (Math.abs(M[i] - u) < 60) S.add(M[i]);
    for (const v of S) {
      const I = []; for (let i = 0; i < M.length; i += N) if (M[i] === v) I.push(i);
      const libre = (d) => I.every((i) => { track.locate(M[i + 1], M[i + 3], L); const l = L.lat; track.frame(L.u + d, F); return Math.abs(l) > 40 || bord(F.x + F.rx * l, F.z + F.rz * l, P) > MARGE; });
      if (libre(0)) continue;
      let d = 0; for (let e = 0.5; e < 25 && !d; e += 0.5) d = libre(e) ? e : libre(-e) ? -e : 0;
      if (!d) { console.log('pas de place', nom, u, v); continue; }
      for (const A of [M, arr.poutres, arr.pendules]) for (let i = 0; i < A.length; i += N) if (Math.abs(A[i] - v) < 0.01) { track.locate(A[i + 1], A[i + 3], L); const l = L.lat; track.frame(L.u + d, F); A[i] = v + d; A[i + 1] = F.x + F.rx * l; A[i + 3] = F.z + F.rz * l; A[i + 4] = Math.atan2(-F.fx, -F.fz); }
      bouges.push([u, v, d]);
    }
  }
  fs.writeFileSync(`../assets/${nom}.bin`, Buffer.from(ab));
  console.log(nom, 'supports déplacés', JSON.stringify(bouges));
}
