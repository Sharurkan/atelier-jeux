// Contrôle automatique de la ligne : maisons, voies, quais, poteaux, terrain. Cible : 0 partout.
//   node games/petit-train/outils/verifier-ligne.mjs            (les deux sens)
//   node … verifier-ligne.mjs --dossier <dossier de ligne.json>  (autres données, ancien format accepté)
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createTrack } from '../track.js';
import { croisement, coupe, coins, aire, chaussees, jardin, Cases } from './rect.mjs';
import { createSol, plancher, fbm, smooth, MAILLE } from '../sol.js';
import { creerRelief } from '../relief.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const arg = process.argv.indexOf('--dossier');
const DOSSIER = arg > 0 ? path.resolve(process.argv[arg + 1]) : path.join(ICI, '..', 'assets');
const DETAIL = process.argv.includes('--detail');
const T = { Float32Array, Int16Array, Int32Array, Uint8Array };

function lire(nom) {
  const head = JSON.parse(readFileSync(path.join(DOSSIER, nom + '.json')));
  const b = readFileSync(path.join(DOSSIER, nom + '.bin'));
  const ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const arr = {};
  for (const e of head.index) arr[e.name] = new T[e.type](ab, e.off, e.len);
  return { ...head, arr };
}

// distance d'un point à un rectangle orienté (négative = dedans)
function distRect(r, x, z) {
  const c = Math.cos(r.ang);
  const s = Math.sin(r.ang);
  const a = Math.abs((x - r.x) * c + (z - r.z) * s) - r.w / 2;
  const b = Math.abs(-(x - r.x) * s + (z - r.z) * c) - r.d / 2;
  return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b);
}
class Grille {
  constructor(pas = 12) { this.pas = pas; this.m = new Map(); }
  cle(a, b) { return a * 100003 + b; }
  mettre(x, z, v) { const k = this.cle(Math.floor(x / this.pas), Math.floor(z / this.pas)); const c = this.m.get(k); if (c) c.push(v); else this.m.set(k, [v]); }
  * autour(x, z, r) {
    const P = this.pas;
    for (let a = Math.floor((x - r) / P); a <= Math.floor((x + r) / P); a++) for (let b = Math.floor((z - r) / P); b <= Math.floor((z + r) / P); b++) { const c = this.m.get(this.cle(a, b)); if (c) yield* c; }
  }
}

export function controler(nom, relief = null) {
  const line = lire(nom);
  const track = createTrack(line);
  const ancien = !line.arr.voies;
  const F = {};
  const L = {};
  const res = {};
  const fautes = {};
  const noter = (k, v, d) => { res[k] = (res[k] || 0) + (v ? 1 : 0); if (v) (fautes[k] ||= []).push(d); };

  // ---------- Voies telles qu'elles sont dessinées ----------
  const voies = []; // { pts: [[x, z, y]...], type }
  let sol;
  if (ancien) {
    const lis = (x, z) => {
      track.locate(x, z, L);
      let h = track.reliefAt(L.u, L.lat) + (fbm(x * 0.02, z * 0.02) - 0.5) * 1.2;
      const d = Math.abs(L.d ?? L.lat);
      if (d < 1500 && track.landAt(L.u, L.lat) === line.classes.water) h -= 2.6;
      return -0.55 + (h + 0.55) * smooth(14, 70, d);
    };
    const M = 3400 / 128; // maille de l'ancien terrain
    const memo = new Map();
    const nd = (a, b) => { const k = a * 100003 + b; let v = memo.get(k); if (v === undefined) memo.set(k, (v = lis(a * M, b * M))); return v; };
    sol = { pose: (x, z) => lis(x, z) - 0.4, hauteur: (x, z) => {
      const a = Math.floor(x / M); const b = Math.floor(z / M); const fx = x / M - a; const fz = z / M - b;
      if (fx + fz < 1) return nd(a, b) + fx * (nd(a + 1, b) - nd(a, b)) + fz * (nd(a, b + 1) - nd(a, b));
      const c = nd(a + 1, b + 1);
      return c + (1 - fx) * (nd(a, b + 1) - c) + (1 - fz) * (nd(a + 1, b) - c);
    } };
    for (const lat of [0, 4.5]) { const pts = []; for (let i = 0; i < line.n; i++) { track.frame(i * line.step, F); pts.push([F.x + F.rx * lat, F.z + F.rz * lat, 0]); } voies.push({ pts, type: lat ? 1 : 0 }); }
    const S = line.arr.sidings;
    const bouts = new Map();
    const cle = (x, z) => Math.round(x * 20) + ',' + Math.round(z * 20);
    const seg = [];
    for (let i = 0; i < S.length; i += 5) {
      const y = Math.max(0, lis((S[i] + S[i + 2]) / 2, (S[i + 1] + S[i + 3]) / 2) + 0.45) + 0.46 - 0.72;
      const s = { a: [S[i], S[i + 1], y], b: [S[i + 2], S[i + 3], y], vu: false };
      seg.push(s);
      for (const p of [s.a, s.b]) { const k = cle(p[0], p[1]); if (!bouts.has(k)) bouts.set(k, []); bouts.get(k).push(s); }
    }
    const suite = (s, p) => { const c = bouts.get(cle(p[0], p[1])).filter((o) => o !== s && !o.vu); return c.length === 1 && bouts.get(cle(p[0], p[1])).length === 2 ? c[0] : null; };
    for (const s of seg) {
      if (s.vu) continue;
      s.vu = true;
      const pts = [s.a, s.b];
      for (const avant of [false, true]) {
        let c = s;
        for (;;) {
          const p = avant ? pts[0] : pts[pts.length - 1];
          const n = suite(c, p);
          if (!n) break;
          n.vu = true;
          const [q, r] = cle(n.a[0], n.a[1]) === cle(p[0], p[1]) ? [n.a, n.b] : [n.b, n.a];
          if (avant) pts.unshift(r, q); else pts.push(q, r);
          c = n;
        }
      }
      voies.push({ pts, type: 3 });
    }
  } else {
    const s = createSol(track, line, relief);
    const mm = [0, 0];
    sol = { noeud: s.noeud, hauteur: s.hauteur, sous: (b) => { s.sous(b.x, b.z, b.w, b.d, b.ang, mm); return { sol: plancher(mm), bas: mm[0] - 0.3 }; } };
    const V = line.arr.voies;
    const I = line.arr.voiesIdx;
    for (let k = 0; k < I.length; k += 3) { const pts = []; for (let j = I[k]; j < I[k] + I[k + 1]; j++) pts.push([V[j * 5], V[j * 5 + 1], V[j * 5 + 2]]); voies.push({ pts, type: I[k + 2] & 7 }); }
  }
  // points tous les mètres, rangés dans une grille
  const G = new Grille(12);
  voies.forEach((v, n) => {
    v.s = [0];
    for (let i = 1; i < v.pts.length; i++) {
      const [x0, z0, y0] = v.pts[i - 1];
      const [x1, z1, y1] = v.pts[i];
      const l = Math.hypot(x1 - x0, z1 - z0);
      v.s.push(v.s[i - 1] + l);
      const c = Math.max(1, Math.ceil(l));
      for (let q = 0; q < c; q++) { const t = q / c; G.mettre(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, { n, i, s: v.s[i - 1] + l * t, x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, y: y0 + (y1 - y0) * t }); }
    }
    v.L = v.s[v.s.length - 1];
  });
  // point exact le plus proche d'une autre voie
  const proche = (x, z, n, r = 3) => {
    let b = null;
    for (const p of G.autour(x, z, r)) {
      if (p.n === n) continue;
      const v = voies[p.n];
      const [x0, z0, y0] = v.pts[p.i - 1];
      const [x1, z1, y1] = v.pts[p.i];
      const l2 = (x1 - x0) ** 2 + (z1 - z0) ** 2 || 1;
      const t = Math.min(1, Math.max(0, ((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / l2));
      const d = Math.hypot(x0 + (x1 - x0) * t - x, z0 + (z1 - z0) * t - z);
      if (!b || d < b.d) b = { d, n: p.n, s: v.s[p.i - 1] + Math.sqrt(l2) * t, y: y0 + (y1 - y0) * t, dx: x1 - x0, dz: z1 - z0 };
    }
    return b;
  };

  // ---------- 1. Voies ----------
  const H = line.heurtoirs || [];
  voies.forEach((v, n) => {
    for (let i = 1; i < v.pts.length; i++) {
      const [a, b] = [v.pts[i - 1], v.pts[i]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      noter('voies : marche de plus de 3 cm entre deux tronçons', Math.abs(a[2] - b[2]) > Math.max(0.03, l * 0.06), [n, i]);
    }
    for (const fin of [0, 1]) {
      const P = fin ? v.pts[v.pts.length - 1] : v.pts[0];
      const Q = fin ? v.pts[v.pts.length - 2] : v.pts[1];
      track.locate(P[0], P[1], L);
      const p = proche(P[0], P[1], n);
      const touche = p && p.d < 0.05;
      const heurtoir = H.some((h) => Math.hypot(h[0] - P[0], h[1] - P[1]) < 1.5);
      const bord = L.u < 5 || L.u > track.length - 5 || Math.abs(L.lat) > LARGEUR - 12;
      noter('voies : bout libre sans heurtoir ni aiguillage', !touche && !heurtoir && !bord, [n, fin, Math.round(L.u), +L.lat.toFixed(1), p && +p.d.toFixed(2)]);
      if (touche) {
        noter('voies : marche de plus de 3 cm à un aiguillage', Math.abs(p.y - P[2]) > 0.03, [n, fin, Math.round(L.u), +(p.y - P[2]).toFixed(2)]);
        const ax = Math.hypot(P[0] - Q[0], P[1] - Q[1]) || 1;
        const cr = Math.abs(((P[0] - Q[0]) * p.dz - (P[1] - Q[1]) * p.dx) / ax / (Math.hypot(p.dx, p.dz) || 1));
        noter('voies : cassure de plus de 3° à un aiguillage', cr > Math.sin((3 * Math.PI) / 180), [n, fin, Math.round(L.u), +L.lat.toFixed(1), +((Math.asin(Math.min(1, cr)) * 180) / Math.PI).toFixed(1)]);
        (v.jonctions ||= []).push({ s: fin ? v.L : 0, n: p.n, so: p.s });
        (voies[p.n].jonctions ||= []).push({ s: p.s, n, so: fin ? v.L : 0 });
      }
    }
  });
  // longueur réelle de chaque aiguillage (jusqu'à l'écartement complet) : les plus doux dépassent 100 m
  for (const g of line.aiguilles || []) { const long = (g.seps.length - 1) * 2 + 40; for (const j of voies[g.v].jonctions || []) if (j.n === g.m && (j.s > 1) === !!g.fin) { j.long = long; const r = (voies[g.m].jonctions || []).find((q) => q.n === g.v && Math.abs(q.s - j.so) < 1); if (r) r.long = long; } }
  // deux voies qui passent franchement d'un côté à l'autre : traversée (losange) ou pont, pas un chevauchement
  const croise = (v, i, o, j) => {
    const cote = (k) => { const P = v.pts[Math.max(0, Math.min(v.pts.length - 1, k))]; let b = null; for (let q = Math.max(1, j - 45); q < Math.min(o.pts.length, j + 45); q++) { const [A, C] = [o.pts[q - 1], o.pts[q]]; const d = Math.hypot(P[0] - A[0], P[1] - A[1]); if (!b || d < b.d) b = { d, s: ((P[0] - A[0]) * (C[1] - A[1]) - (P[1] - A[1]) * (C[0] - A[0])) / (Math.hypot(C[0] - A[0], C[1] - A[1]) || 1) }; } return b && Math.abs(b.s) > 1.6 ? Math.sign(b.s) : 0; };
    const loin = (pas) => { for (let k = i; k >= 0 && k < v.pts.length && Math.abs(k - i) < 40; k += pas) { const c = cote(k); if (c) return c; } return 0; };
    return loin(-1) * loin(1) < 0;
  };
  // chevauchement : deux voies à moins de 1,6 m et presque parallèles, loin de tout aiguillage commun
  voies.forEach((v, n) => {
    let dedans = false;
    for (let s = 0; s < v.L; s += 5) {
      let i = 1;
      while (i < v.s.length - 1 && v.s[i] < s) i++;
      const t = (s - v.s[i - 1]) / (v.s[i] - v.s[i - 1] || 1);
      const x = v.pts[i - 1][0] + (v.pts[i][0] - v.pts[i - 1][0]) * t;
      const z = v.pts[i - 1][1] + (v.pts[i][1] - v.pts[i - 1][1]) * t;
      let mal = false;
      for (const p of G.autour(x, z, 1.6)) {
        if (p.n <= n || Math.hypot(p.x - x, p.z - z) > 1.6) continue;
        if ((v.jonctions || []).some((j) => Math.abs(j.s - s) < Math.max(75, j.long || 0))) continue; // aiguillage proche
        if ((voies[p.n].jonctions || []).some((j) => Math.abs(j.s - p.s) < Math.max(75, j.long || 0))) continue;
        const a = [v.pts[i][0] - v.pts[i - 1][0], v.pts[i][1] - v.pts[i - 1][1]];
        const q = voies[p.n].pts;
        const b = [q[p.i][0] - q[p.i - 1][0], q[p.i][1] - q[p.i - 1][1]];
        const c = Math.abs(a[0] * b[1] - a[1] * b[0]) / (Math.hypot(...a) * Math.hypot(...b) || 1);
        if (c < 0.1 && !croise(v, i, voies[p.n], p.i)) { mal = true; track.locate(x, z, L); if (!dedans) noter('voies : deux voies l’une dans l’autre', true, [n, p.n, Math.round(L.u), +L.lat.toFixed(1)]); break; }
      }
      if (!mal) noter('voies : deux voies l’une dans l’autre', false);
      dedans = mal;
    }
  });

  // ---------- 2. Maisons ----------
  const quais = []; // points du bord et du milieu des quais
  const GQ = new Grille(12);
  if (line.quais) for (const q of line.quais) for (let i = 1; i < q.pts.length; i++) for (let t = 0; t < 1; t += 0.25) {
    const [a, b] = [q.pts[i - 1], q.pts[i]];
    const k = [0, 1, 2].map((e) => a[e] + (b[e] - a[e]) * t);
    track.frame(k[0], F);
    const n = Math.ceil((k[2] - k[1]) / 1.5);
    for (let e = 0; e <= n; e++) { const l = k[1] + ((k[2] - k[1]) * e) / n; GQ.mettre(F.x + F.rx * l, F.z + F.rz * l, [F.x + F.rx * l, F.z + F.rz * l]); }
    quais.push({ q, u: k[0], g: k[1], d: k[2] });
  } else if (line.arr.platforms) {
    const P = line.arr.platforms;
    for (let i = 0; i < P.length; i += 9) if (P[i + 1] > 1 && P[i + 4] > 1 && P[i + 7] > 1) for (let a = 0; a <= 1; a += 0.1) for (let b = 0; b <= 1 - a; b += 0.1) { const c = 1 - a - b; const x = P[i] * a + P[i + 3] * b + P[i + 6] * c; const z = P[i + 2] * a + P[i + 5] * b + P[i + 8] * c; GQ.mettre(x, z, [x, z]); }
  }
  const B = line.arr.buildings;
  const gares = line.stations.filter((s) => s.bat && s.name !== 'Mons').map((s) => s.bat);
  let nb = 0;
  for (let i = 0; i < B.length; i += 8) {
    if (!B[i + 6]) continue; // retirée par emprises.mjs
    const b = { u: B[i], x: B[i + 1], z: B[i + 2], w: B[i + 3], d: B[i + 4], ang: B[i + 5] };
    track.locate(b.x, b.z, L);
    if (ancien && (L.d ?? Math.abs(L.lat)) < 12) continue; // l'ancien jeu les retirait déjà
    nb++;
    const R = Math.hypot(b.w, b.d) / 2;
    let dv = 1e9;
    for (const p of G.autour(b.x, b.z, R + 4)) dv = Math.min(dv, distRect(b, p.x, p.z));
    noter('maisons : sur les rails (moins de 1,6 m de l’axe)', dv < 1.6, [Math.round(b.u), +L.lat.toFixed(0)]);
    noter('maisons : à moins de 4 m d’une voie', dv < 3.95, [Math.round(b.u), +L.lat.toFixed(0), +dv.toFixed(1)]);
    let dq = 1e9;
    for (const p of GQ.autour(b.x, b.z, R + 1)) dq = Math.min(dq, distRect(b, p[0], p[1]));
    noter('maisons : sur un quai', dq < 0.2, [Math.round(b.u), +L.lat.toFixed(0), +dq.toFixed(1)]);
    noter('maisons : dans un bâtiment de gare', gares.some((g) => Math.hypot(g.x - b.x, g.z - b.z) < 120 && (distRect(b, g.x, g.z) < 0 || distRect(g, b.x, b.z) < 0)), [Math.round(b.u)]);
    // sol réellement dessiné, tous les 2 m sous la maison
    const c = Math.cos(b.ang);
    const s = Math.sin(b.ang);
    const nx = Math.max(2, Math.ceil(b.w / 2));
    const nz = Math.max(2, Math.ceil(b.d / 2));
    let lo = 1e9;
    let hi = -1e9;
    for (let a = 0; a <= nx; a++) for (let e = 0; e <= nz; e++) {
      const p = (a / nx - 0.5) * b.w;
      const q = (e / nz - 0.5) * b.d;
      const h = sol.hauteur(b.x + c * p - s * q, b.z + s * p + c * q);
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
    const y = ancien ? { sol: sol.pose(b.x, b.z) + 0.4, bas: sol.pose(b.x, b.z) } : sol.sous(b);
    noter('maisons : en l’air (jour sous un mur)', y.bas > lo + 0.02, [Math.round(b.u), +L.lat.toFixed(0), +(y.bas - lo).toFixed(2)]);
    noter('maisons : enterrées de plus de 60 cm', hi - y.sol > 0.6, [Math.round(b.u), +L.lat.toFixed(0), +(hi - y.sol).toFixed(2)]);
  }

  // murs, toits, jardins et rues les uns dans les autres (emprises.mjs et batiments.mjs)
  const modeles = path.join(DOSSIER, `batiments${nom === 'ligne' ? '' : '-retour'}.bin`);
  if (existsSync(modeles)) {
    const I = readFileSync(modeles), abords = JSON.parse(readFileSync(path.join(DOSSIER, 'abords.json'))), M = new Cases(30), C = new Cases(30), J = new Cases(30);
    const rect = (o) => ({ i: o / 8, u: B[o], x: B[o + 1], z: B[o + 2], w: B[o + 3], d: B[o + 4], ang: B[o + 5] }), lieu = (r) => [Math.round(r.u), r.i];
    const mord = (a, b, p, s) => croisement(a, b) > p && aire(coupe(coins(a), coins(b))) > s;
    for (const c of chaussees(abords, line)) C.mettre(c, c);
    for (let o = 0; o < B.length; o += 8) if (B[o + 6]) { const r = rect(o); M.mettre(r, r); }
    for (let o = 0; o < B.length; o += 8) {
      if (!B[o + 6]) continue;
      const r = rect(o);
      noter('maisons : toits ou murs qui se croisent', [...M.voisins(r)].some((q) => q.i > r.i && croisement(r, q) > 0.3), lieu(r));
      noter('maisons : sur la chaussée', [...C.voisins(r)].some((c) => mord(r, c, 0.3, 0.5)), lieu(r));
      if (I[o + 4] < 13) continue;
      const j = { ...jardin(B, I, r.i), u: r.u };
      noter('jardins : dans une maison', [...M.voisins(j)].some((q) => q.i !== r.i && q.w * q.d > 12 && mord(j, q, 0.5, 1)), lieu(r));
      noter('jardins : sur la chaussée', [...C.voisins(j)].some((c) => mord(j, c, 0.5, 1)), lieu(r));
      noter('jardins : l’un dans l’autre', [...J.voisins(j)].some((q) => mord(j, q, 0.6, 1)), lieu(r));
      J.mettre(j, j);
    }
  }

  // ---------- 3. Quais, poteaux, terrain, bâtiments de gare ----------
  if (!ancien) {
    const axes = new Grille(12);
    for (const p of quais) {
      for (const [l, bord] of [[p.g, p.q.bords[0]], [p.d, p.q.bords[1]]]) {
        track.frame(p.u, F);
        const o = proche(F.x + F.rx * l, F.z + F.rz * l, -1, 6);
        noter('quais : bord qui mord sur une voie (moins de 1,55 m de l’axe)', o && o.d < 1.55, [p.q.gare, p.q.ref, Math.round(p.u), +l.toFixed(1), o && +o.d.toFixed(2)]);
        if (bord) noter('quais : bord à plus de 1,9 m de sa voie (hors pointe de 8 m)', p.u > p.q.pts[0][0] + 8 && p.u < p.q.pts[p.q.pts.length - 1][0] - 8 && (!o || o.d > 1.9), [p.q.gare, p.q.ref, Math.round(p.u), +l.toFixed(1), o && +o.d.toFixed(2)]);
      }
      const m = (p.g + p.d) / 2;
      track.frame(p.u, F);
      const o = proche(F.x + F.rx * m, F.z + F.rz * m, -1, 3);
      noter('quais : voie qui traverse le quai', o && o.d < Math.min(1.3, (p.d - p.g) / 2), [p.q.gare, p.q.ref, Math.round(p.u)]);
    }
    void axes;
    const A = line.arr.mats;
    for (let i = 0; i < A.length; i += 6) { const o = proche(A[i + 1], A[i + 3], -1, 4); noter('poteaux : mât à moins de 1,8 m d’une voie', o && o.d < 1.8, [Math.round(A[i]), o && +o.d.toFixed(2)]); }
    for (const v of voies) for (let i = 0; i < v.pts.length; i++) { const [x, z, y] = v.pts[i]; noter('terrain : au-dessus du ballast', sol.hauteur(x, z) > y + 0.35, [Math.round(track.locate(x, z, L).u), +L.lat.toFixed(0), +(sol.hauteur(x, z) - y).toFixed(2)]); }
    // relief dessiné : deux facettes voisines ne font jamais un angle vif (pli de plus de 40°), de 5 à 250 m de la voie
    if (relief) {
      const pente = (a, b, c, d) => Math.atan((sol.noeud(c, d) - sol.noeud(a, b)) / MAILLE), vus = new Set();
      let pire = 0;
      for (let u = 5; u < track.length; u += 5) {
        track.frame(u, F);
        for (const s of [-1, 1]) for (let l = 5; l <= 250; l += l < 60 ? 2.5 : 7.5) {
          const a = Math.round((F.x + F.rx * l * s) / MAILLE), b = Math.round((F.z + F.rz * l * s) / MAILLE), k = a * 1e6 + b;
          if (vus.has(k)) continue;
          vus.add(k);
          const pli = Math.max(Math.abs(pente(a, b, a + 1, b) - pente(a - 1, b, a, b)), Math.abs(pente(a, b, a, b + 1) - pente(a, b - 1, a, b))) * 57.3;
          pire = Math.max(pire, pli);
          noter('terrain : arête vive (pli de plus de 40°)', pli > 40, [Math.round(u), Math.round(l * s), Math.round(pli)]);
        }
      }
      res.pli = pire;
      for (const q of quais) for (let l = q.g; l <= q.d; l += 1) { track.frame(q.u, F); const h = sol.hauteur(F.x + F.rx * l, F.z + F.rz * l); noter('quais : terrain qui dépasse du quai', h > 1.06, [q.q.gare, Math.round(q.u), +l.toFixed(1), +h.toFixed(2)]); }
    }
    for (const s of line.stations) if (s.bat && s.name !== 'Mons') {
      let d = 1e9;
      for (const p of G.autour(s.bat.x, s.bat.z, 60)) d = Math.min(d, distRect(s.bat, p.x, p.z));
      noter('gares : bâtiment à moins de 3 m d’une voie', d < 3, [s.name, +d.toFixed(1)]);
    }
  }
  const pli = res.pli; delete res.pli;
  return { nom, pli, voies: voies.length, km: +(voies.reduce((t, v) => t + v.L, 0) / 1000).toFixed(1), maisons: nb, aiguillages: (line.aiguilles || []).length, heurtoirs: H.length, res, fautes };
}

const LARGEUR = 160;
let total = 0;
const SOL = path.join(DOSSIER, 'sol'), ab = (f) => { const b = readFileSync(path.join(SOL, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const laser = existsSync(path.join(SOL, 'relief.bin')) ? await creerRelief(JSON.parse(readFileSync(path.join(SOL, 'index.json'))), ab('relief.bin'), ab('relief-loin.bin')) : null;
for (const relief of laser ? [null, laser] : [null]) for (const nom of ['ligne', 'ligne-retour']) {
  if (!existsSync(path.join(DOSSIER, nom + '.json'))) continue;
  const r = controler(nom, relief);
  console.log(`\n${nom === 'ligne' ? 'Mons → Tournai' : 'Tournai → Mons'}${relief ? ', relief laser (PC)' : ''} : ${r.voies} voies, ${r.km} km, ${r.aiguillages} aiguillages, ${r.heurtoirs} heurtoirs, ${r.maisons} maisons`);
  if (r.pli) console.log(`  pli le plus marqué du relief : ${r.pli.toFixed(0)}°`);
  for (const [k, v] of Object.entries(r.res)) { total += v; console.log(`  ${v ? '✗' : '✓'} ${String(v).padStart(6)}  ${k}`); if (v && DETAIL) console.log('          ', r.fautes[k].slice(0, 14).map((f) => JSON.stringify(f)).join(' ')); }
}
console.log(`\nTotal : ${total} défaut(s)`);
process.exitCode = total ? 1 : 0;
