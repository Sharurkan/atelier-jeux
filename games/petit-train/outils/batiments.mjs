// Complète les bâtiments de ligne.bin avec ce qu'OpenStreetMap et le voisinage disent d'eux : type, étages, rue, murs mitoyens, jardin.
//   node batiments.mjs            (depuis outils/) → ../assets/batiments.bin et batiments-retour.bin, 8 octets par bâtiment :
//   type, étages (0 = inconnu), cap de la façade sur rue (0-255 = tour complet, repère du jeu), drapeaux (1 gauche, 2 droite, 4 arrière mitoyens, 8 rue proche ;
//   16 gauche, 32 droite, 64 arrière, 128 avant : un voisin touche ce côté, même un peu : pas de débord de toit),
//   jardin arrière, recul de la rue (pas de 0,2 m), place libre à gauche | à droite (4 bits chacun, pas de 0,5 m), toit (0 inconnu, 1 plat, 2 deux pans, 3 croupe)
import fs from 'node:fs';
import { coins, coupe, croisement, aire, Cases, chaussees, jardin as rectJardin } from './rect.mjs';
const TYPE = [['maison', /^(house|detached|residential|bungalow|semidetached_house)$/], ['rangee', /^terrace$/], ['appart', /^(apartments|dormitory|hotel)$/], ['ferme', /^(farm|farmhouse)$/], ['usine', /^(industrial|warehouse|factory|manufacture|hangar|works)$/], ['commerce', /^(retail|commercial|supermarket|kiosk)$/], ['eglise', /^(church|cathedral|lieudeculte|religious)$/], ['public', /^(school|public|hospital|university|college|government|townhall|police|civic|train_station|sports_centre|office)$/], ['garage', /^(garage|garages|shed|carport|hut|service|toilets|cabin)$/], ['serre', /^greenhouse$/], ['grange', /^(barn|farm_auxiliary|stable|cowshed|sty|silo)$/], ['inconnu', /^yes$/], ['chapelle', /^(chapel|temple)$/], ['station', /^petrol_station$/]];
const T = Object.fromEntries(TYPE.map(([n], i) => [n, i]));
const els = new Map();
for (const f of fs.readdirSync('brut').filter((f) => /^(bloc\d|abords-).*json$/.test(f))) {
  const E = JSON.parse(fs.readFileSync('brut/' + f)).elements, N = new Map(E.filter((e) => e.type === 'node').map((e) => [e.id, e]));
  for (const e of E) {
    if (e.type !== 'way' || !e.tags) continue;
    const g = e.geometry || e.nodes?.map((k) => N.get(k)).filter(Boolean);
    if (g?.length > 1 && !(els.get(e.id)?.g.length >= g.length)) els.set(e.id, { t: e.tags, g });
  }
}
const abords = JSON.parse(fs.readFileSync('../assets/abords.json'));
const ways = [...els.values()];
const LARG = { trunk: 9, primary: 8, secondary: 7.5, tertiary: 6.5, unclassified: 5.5, residential: 5.8, living_street: 5, service: 3.6, pedestrian: 5, motorway: 10.5 };
const dans = (P, x, z) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; };

for (const nom of ['ligne', 'ligne-retour']) {
  const L = JSON.parse(fs.readFileSync(`../assets/${nom}.json`)), b = fs.readFileSync(`../assets/${nom}.bin`);
  const e = L.index.find((q) => q.name === 'buildings'), B = new Float32Array(b.buffer.slice(b.byteOffset + e.off, b.byteOffset + e.off + e.len * 4));
  // places d'origine, avant emprises.mjs : elles servent à retrouver le bâtiment dans OpenStreetMap
  const av = fs.readFileSync(`brut/emprises-${nom}.bin`), B0 = new Float32Array(av.buffer.slice(av.byteOffset, av.byteOffset + av.length));
  const O = L.origin, { fe, fn } = L.rot, KX = Math.cos((O.lat * Math.PI) / 180) * 111320;
  const W = (p) => { const E = (p.lon - O.lon) * KX - (O.e || 0), n = (p.lat - O.lat) * 110540 - (O.n || 0); return [E * fn - n * fe, -(E * fe + n * fn)]; };
  const NB = B.length / 8, out = new Uint8Array(NB * 8);
  const C = 40, cases = () => new Map(), cle = (a, c) => a * 100003 + c;
  const mettre = (M, x0, x1, z0, z1, v) => { for (let a = Math.floor(x0 / C); a <= Math.floor(x1 / C); a++) for (let c = Math.floor(z0 / C); c <= Math.floor(z1 / C); c++) { const k = cle(a, c); if (!M.has(k)) M.set(k, []); M.get(k).push(v); } };
  const voir = (M, x, z) => M.get(cle(Math.floor(x / C), Math.floor(z / C))) || [];
  const osm = cases(), rues = cases(), rails = cases(), zones = cases(), eaux = cases(), bats = cases();
  for (const w of ways) {
    const t = w.t, hw = LARG[t.highway];
    if (!t.building && !hw && t.railway !== 'rail' && !t.landuse && t.natural !== 'water') continue;
    const P = w.g.map(W), xs = P.map((p) => p[0]), zs = P.map((p) => p[1]), bb = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    if (t.building) mettre(osm, (bb[0] + bb[1]) / 2 - 4, (bb[0] + bb[1]) / 2 + 4, (bb[2] + bb[3]) / 2 - 4, (bb[2] + bb[3]) / 2 + 4, { x: (bb[0] + bb[1]) / 2, z: (bb[2] + bb[3]) / 2, t });
    else if (hw || t.railway) { if (t.tunnel) continue; for (let i = 1; i < P.length; i++) mettre(hw ? rues : rails, Math.min(P[i][0], P[i - 1][0]) - 25, Math.max(P[i][0], P[i - 1][0]) + 25, Math.min(P[i][1], P[i - 1][1]) - 25, Math.max(P[i][1], P[i - 1][1]) + 25, { a: P[i - 1], b: P[i], w: hw || 2.6, s: t.highway === 'service', n: t.name }); } else if (t.natural === 'water') mettre(eaux, ...bb, P);
    else if (/industrial|retail|commercial|farmyard/.test(t.landuse)) mettre(zones, ...bb, { P, t: t.landuse });
  }
  for (let i = 0; i < NB; i++) { const [, x, z, w, d] = B.subarray(i * 8), r = Math.hypot(w, d) / 2; if (B[i * 8 + 6]) mettre(bats, x - r, x + r, z - r, z + r, i); }
  const bat = (x, z, moi, m = 0) => { for (const i of voir(bats, x, z)) { if (i === moi) continue; const [, bx, bz, w, d, an] = B.subarray(i * 8), c = Math.cos(an), s = Math.sin(an), dx = x - bx, dz = z - bz; if (Math.abs(dx * c + dz * s) < w / 2 + m && Math.abs(-dx * s + dz * c) < d / 2 + m) return i; } return -1; };
  const dist = (M, x, z, sauf) => { let m = 1e9, o = null; for (const s of voir(M, x, z)) { if (sauf && sauf(s)) continue; const X = s.b[0] - s.a[0], Z = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * X + (z - s.a[1]) * Z) / (X * X + Z * Z || 1))), q = Math.hypot(s.a[0] + X * t - x, s.a[1] + Z * t - z) - s.w / 2; if (q < m) { m = q; o = s; } } return [m, o]; };
  const eau = (x, z) => voir(eaux, x, z).some((P) => dans(P, x, z));
  const stat = {}; let trouves = 0;
  for (let i = 0; i < NB; i++) {
    const [, x, z, w, d, an, h, kf] = B.subarray(i * 8, i * 8 + 8), kind = Math.floor(kf), aire = w * d;
    if (!h) continue;
    let m = 3, t = {};
    const [x0, z0] = B0.subarray(i * 8 + 1);
    for (const q of voir(osm, x0, z0)) { const r = Math.hypot(q.x - x0, q.z - z0); if (r < m) { m = r; t = q.t; } }
    if (t.building) trouves++;
    let ty = TYPE.findIndex(([, re]) => re.test(t.building || 'yes'));
    if (ty < 0) ty = T.inconnu;
    if (kind === 3) ty = ty === T.chapelle || aire < 90 ? T.chapelle : T.eglise;
    const zone = voir(zones, x, z).find((q) => dans(q.P, x, z))?.t;
    if (t.shop === 'supermarket' || t.amenity === 'fuel') ty = t.amenity === 'fuel' ? T.station : T.commerce;
    if (ty === T.inconnu) ty = aire < 32 ? T.garage : zone === 'industrial' && aire > 140 ? T.usine : /retail|commercial/.test(zone || '') && aire > 200 ? T.commerce : zone === 'farmyard' && aire > 120 ? T.grange : T.inconnu;
    // côtés : 0 = +w, 1 = -w, 2 = +d, 3 = -d (repère de l'emprise)
    const c = Math.cos(an), s = Math.sin(an);
    const cotes = [[c, s, w / 2, d], [-c, -s, w / 2, d], [-s, c, d / 2, w], [s, -c, d / 2, w]];
    const rayon = (k, a, max, rue) => { // distance libre devant un côté
      const [nx, nz, r, l] = cotes[k]; const X = x + nx * r - nz * a * l, Z = z + nz * r + nx * a * l;
      for (let q = 0.4; q < max; q += 0.4) { const px = X + nx * q, pz = Z + nz * q; if (dist(rues, px, pz)[0] < 0) return [q, 'rue']; if (rue) { if (bat(px, pz, i) >= 0) return [q, 'bat']; } else { const v = bat(px, pz, i); if (v >= 0) return [q, B[v * 8 + 3] * B[v * 8 + 4] < 26 ? 'abri' : 'bat']; if (dist(rues, px, pz)[0] < 1.7) return [q, 'rue']; if (dist(rails, px, pz)[0] < 4.5) return [q, 'rail']; if (eau(px, pz)) return [q, 'eau']; } }
      return [max, 'libre'];
    };
    const mit = [0, 1, 2, 3].map((k) => { const [nx, nz, r, l] = cotes[k]; let n = 0; for (const a of [-0.3, 0, 0.3]) { const v = bat(x + nx * (r + 0.5) - nz * a * l, z + nz * (r + 0.5) + nx * a * l, i); if (v >= 0 && B[v * 8 + 3] * B[v * 8 + 4] > 30) n++; } return n > 1; });
    const touche = cotes.map(([nx, nz, r, l]) => [-0.48, -0.25, 0, 0.25, 0.48].some((a) => bat(x + nx * (r + 0.45) - nz * a * l, z + nz * (r + 0.45) + nx * a * l, i) >= 0));
    let face = -1, best = 1e9, recul = 0, proche = false;
    for (let k = 0; k < 4; k++) {
      if (mit[k]) continue;
      for (const a of [0, -0.3, 0.3]) { const [q, quoi] = rayon(k, a, 45, true); if (quoi === 'rue') { const [, o] = dist(rues, x + cotes[k][0] * (cotes[k][2] + q), z + cotes[k][1] * (cotes[k][2] + q)); const v = q + (o?.s ? 14 : 0) + (a ? 2 : 0); if (v < best) { best = v; face = k; recul = q; proche = true; } } }
    }
    if (face < 0) { const l = [0, 1, 2, 3].filter((k) => !mit[k]); face = (l.length ? l : [0]).sort((a, b2) => cotes[b2][3] - cotes[a][3] + (rayon(b2, 0, 20)[0] - rayon(a, 0, 20)[0]) * 0.2)[0]; recul = rayon(face, 0, 12)[0]; }
    const [fx, fz] = cotes[face], dos = face ^ 1;
    // gauche et droite en regardant la façade depuis la rue : droite du spectateur = (nz, -nx)... calculé par projection
    const dr = [0, 1, 2, 3].find((k) => k >> 1 !== face >> 1 && cotes[k][0] * fz - cotes[k][1] * fx > 0.5), ga = dr ^ 1;
    const libre = (k, max) => Math.min(...[-0.35, 0, 0.35].map((a) => rayon(k, a, max)).map(([q, quoi]) => (quoi === 'abri' ? Math.max(q - 0.4, Math.min(max, q + 5)) : q)));
    let jardin = 0;
    if (!mit[dos]) { const q = [-0.35, 0, 0.35].map((a) => rayon(dos, a, 44)); const r = q.reduce((a, v) => (v[0] < a[0] ? v : a)); jardin = r[1] === 'bat' ? (r[0] > 12 ? r[0] / 2 : r[0] - 1) : r[1] === 'libre' ? 24 : r[0] - 0.6; jardin = Math.max(0, Math.min(26, jardin)); }
    const cap = Math.round(((Math.atan2(fx, fz) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * 256) & 255;
    const niv = parseInt(t['building:levels'], 10) || 0, toit = { flat: 1, gabled: 2, hipped: 3, 'half-hipped': 3, pyramidal: 3 }[t['roof:shape']] || 0;
    out.set([ty, Math.min(20, niv), cap, (mit[ga] ? 1 : 0) | (mit[dr] ? 2 : 0) | (mit[dos] ? 4 : 0) | (proche ? 8 : 0) | (touche[ga] ? 16 : 0) | (touche[dr] ? 32 : 0) | (touche[dos] ? 64 : 0) | (touche[face] ? 128 : 0), Math.round(jardin * 5), Math.min(255, Math.round(recul * 5)), (Math.min(15, Math.round((mit[ga] ? 0 : libre(ga, 7.5)) * 2)) << 4) | Math.min(15, Math.round((mit[dr] ? 0 : libre(dr, 7.5)) * 2)), toit], i * 8);
    stat[TYPE[ty][0]] = (stat[TYPE[ty][0]] || 0) + 1;
  }
  // jardins : ni dans un bâtiment, ni sur une rue, ni dans le jardin d'un voisin
  const rect = (i) => { const [, x, z, w, d, ang] = B.subarray(i * 8, i * 8 + 8); return { x, z, w, d, ang }; }, K = new Cases(30), J = [];
  for (let i = 0; i < NB; i++) if (B[i * 8 + 6]) K.mettre(rect(i), i);
  const jardin = (i) => rectJardin(B, out, i), CH = new Cases(30);
  for (const c of chaussees(abords, L)) CH.mettre(c, c);
  let tailles = 0;
  const couper = (q, autre) => { const I = coupe(coins(q), coins(autre)); if (I.length < 3 || aire(I) < 0.3) return q.p; return Math.max(0, Math.min(...I.map((p) => p[0] * q.n[0] + p[1] * q.n[1])) - q.bout - 0.1); };
  const poserJ = (i, p) => { out[i * 8 + 4] = Math.max(0, Math.floor(p * 5)); J[i] = jardin(i); tailles++; };
  const GJ = new Cases(30);
  for (let i = 0; i < NB; i++) { if (!B[i * 8 + 6] || out[i * 8 + 4] < 13) continue; J[i] = jardin(i); for (const k of K.voisins(J[i])) if (k !== i && B[k * 8 + 3] * B[k * 8 + 4] > 12 && croisement(J[i], rect(k)) > 0.2) { const p = couper(J[i], rect(k)); if (p < J[i].p) poserJ(i, p); } for (const c of CH.voisins(J[i])) if (J[i].p > 0 && croisement(J[i], c) > 0.2) { const p = couper(J[i], c); if (p < J[i].p) poserJ(i, p); } GJ.mettre(J[i], i); }
  for (let t = 0; t < 4; t++) for (let i = 0; i < NB; i++) if (J[i]?.p > 2.5) for (const k of GJ.voisins(J[i])) {
    if (k === i || !(J[k].p > 2.5) || croisement(J[i], J[k]) <= 0.3) continue;
    const a = couper(J[i], J[k]), b = couper(J[k], J[i]), pa = (J[i].p - a) * J[i].w, pb = (J[k].p - b) * J[k].w;
    if (pa < pb) poserJ(i, a); else poserJ(k, b);
  }
  console.log('jardins raccourcis', tailles);
  fs.writeFileSync(`../assets/batiments${nom === 'ligne' ? '' : '-retour'}.bin`, out);
  let mi = 0, ru = 0, ja = 0; for (let i = 0; i < NB; i++) { if (out[i * 8 + 3] & 3) mi++; if (out[i * 8 + 3] & 8) ru++; if (out[i * 8 + 4] > 20) ja++; }
  console.log(nom, NB, 'retrouvés', trouves, 'mitoyens', mi, 'rue', ru, 'jardins', ja, JSON.stringify(stat));
}
