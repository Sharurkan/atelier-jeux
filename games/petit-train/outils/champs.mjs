// Champs réels au bord de la ligne : parcelles du SPW (outils/parcelles.mjs) simplifiées, avec leur état en décembre
// déduit de la culture de l'année (froment levé après le maïs, labour, couvert de moutarde, chaume...).
//   node games/petit-train/outils/champs.mjs  ->  assets/champs.bin (le même pour les deux sens)
// Format, par parcelle : u8 état, u8 angle des sillons (0..255 = 0..π), u16 nombre de points, i32 E, i32 N (dm), puis (i16, i16) dm par point suivant.
import fs from 'node:fs';
const P = JSON.parse(fs.readFileSync(new URL('./brut/spw/parcelles.json', import.meta.url)));
const l = JSON.parse(fs.readFileSync(new URL('../assets/ligne.json', import.meta.url))), O = l.origin, KX = Math.cos((O.lat * Math.PI) / 180) * 111320;
const b = fs.readFileSync(new URL('../assets/ligne.bin', import.meta.url)), T = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + l.n * 8));
const { fe, fn } = l.rot, voie = [];
for (let i = 0; i < T.length; i += 40) voie.push([T[i] * fn - T[i + 1] * fe, -T[i] * fe - T[i + 1] * fn]);
export const ETATS = { pre: 0, ble: 1, labour: 2, chaume: 3, couvert: 4, colza: 5, friche: 6, terre: 7, verger: 8, legumes: 9 };
const E = ETATS;
const tire = (h, ...l) => { for (const [e, p] of l) { if ((h -= p) < 0) return E[e]; } return E[l[0][0]]; };
function etat(c, h) {
  if (['6', '71', '72', '73', '80', '62', '63'].includes(c) || c.startsWith('6')) return E.pre;
  if (['311', '312', '321', '322', '323', '351', '36', '391', '331', '341', '342', '352', '392', '393'].includes(c)) return tire(h, ['couvert', 0.42], ['labour', 0.24], ['colza', 0.07], ['ble', 0.2], ['friche', 0.07]);
  if (['201', '202', '381'].includes(c)) return tire(h, ['ble', 0.5], ['chaume', 0.27], ['labour', 0.23]);
  if (['901', '904'].includes(c)) return tire(h, ['ble', 0.7], ['labour', 0.2], ['terre', 0.1]);
  if (['91', '71', '9811', '9535', '7433', '9515'].includes(c)) return tire(h, ['ble', 0.5], ['labour', 0.35], ['terre', 0.15]);
  if (['921', '922', '4111', '931', '9410'].includes(c)) return tire(h, ['ble', 0.5], ['couvert', 0.35], ['labour', 0.15]);
  if (['81', '812', '813', '818', '85', '99'].includes(c) || c.startsWith('8')) return tire(h, ['friche', 0.6], ['pre', 0.4]);
  if (c.startsWith('97') || c === '9202') return E.verger;
  if (c.startsWith('95')) return tire(h, ['legumes', 0.6], ['labour', 0.4]);
  return tire(h, ['labour', 0.4], ['ble', 0.4], ['couvert', 0.2]);
}
const alea = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
function simple(p, e) { // Douglas-Peucker
  if (p.length < 3) return p;
  const [a, z] = [p[0], p[p.length - 1]], L = Math.hypot(z[0] - a[0], z[1] - a[1]);
  let m = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = L < 0.01 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((p[i][0] - a[0]) * (z[1] - a[1]) - (p[i][1] - a[1]) * (z[0] - a[0])) / L; if (d > m) { m = d; k = i; } }
  return m < e ? [a, z] : [...simple(p.slice(0, k + 1), e).slice(0, -1), ...simple(p.slice(k), e)];
}
const out = [], compte = {};
let pts = 0, n = 0;
for (const f of P) {
  const ring = f.geometry?.rings?.[0];
  if (!ring || ring.length < 4 || f.attributes.SURF_HA < 0.05) continue;
  let p = ring.map(([lo, la]) => [(lo - O.lon) * KX, (la - O.lat) * 110540]);
  const [mx, my] = p.reduce((q, e) => [q[0] + e[0] / p.length, q[1] + e[1] / p.length], [0, 0]);
  if (!voie.some((v) => Math.hypot(v[0] - mx, v[1] - my) < 1700)) continue;
  const c = p.reduce((q, e, i) => (Math.hypot(e[0] - p[0][0], e[1] - p[0][1]) > Math.hypot(p[q][0] - p[0][0], p[q][1] - p[0][1]) ? i : q), 0);
  p = [...simple(p.slice(0, c + 1), 1.2).slice(0, -1), ...simple(p.slice(c), 1.2)].slice(0, -1);
  if (p.length < 3) continue;
  // sillons : dans le sens du plus long bord (bords presque parallèles additionnés)
  let best = 0, an = 0;
  for (let i = 0; i < p.length; i++) {
    const A = p[i], B = p[(i + 1) % p.length], a = Math.atan2(B[1] - A[1], B[0] - A[0]);
    let s = 0;
    for (let j = 0; j < p.length; j++) { const C = p[j], D = p[(j + 1) % p.length], L = Math.hypot(D[0] - C[0], D[1] - C[1]), d = Math.atan2(D[1] - C[1], D[0] - C[0]) - a; s += L * Math.max(0, Math.cos(2 * d)) ** 8; }
    if (s > best) { best = s; an = a; }
  }
  const e = etat(String(f.attributes.CULT_COD), alea(f.attributes.OBJECTID));
  compte[e] = (compte[e] || 0) + f.attributes.SURF_HA;
  const buf = Buffer.alloc(12 + (p.length - 1) * 4);
  buf.writeUInt8(e, 0); buf.writeUInt8(Math.floor((((an % Math.PI) + Math.PI) % Math.PI) / Math.PI * 255), 1); buf.writeUInt16LE(p.length, 2);
  let [q, r] = p[0].map((v) => Math.round(v * 10));
  buf.writeInt32LE(q, 4); buf.writeInt32LE(r, 8);
  for (let i = 1; i < p.length; i++) { const [s, t] = p[i].map((v) => Math.round(v * 10)); buf.writeInt16LE(Math.max(-32768, Math.min(32767, s - q)), 12 + (i - 1) * 4); buf.writeInt16LE(Math.max(-32768, Math.min(32767, t - r)), 14 + (i - 1) * 4); q = s; r = t; }
  out.push(buf); pts += p.length; n++;
}
fs.writeFileSync(new URL('../assets/champs.bin', import.meta.url), Buffer.concat(out));
console.log(n, 'parcelles', pts, 'points', Buffer.concat(out).length, 'octets ; hectares par état', Object.fromEntries(Object.entries(E).map(([k, v]) => [k, Math.round(compte[v] || 0)])));
