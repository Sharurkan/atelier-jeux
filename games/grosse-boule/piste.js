// La piste : courbe échantillonnée tous les 0,5 m, repère (s, u) -> monde, sol, maillages.
import { THREE } from '@kit/three.js';
import { TEINTES } from './tuiles.js';
import { COULEURS } from './briques.js';

const DS = 0.5;
// Monde des cubes : terre battue, planches, pavés
const CHEMINS = [['#cdaa6e', '#c29d61', '#d6b57b'], ['#b98d55', '#ad8149', '#c39760'], ['#a3a7ad', '#94989f', '#b0b4ba']];
const APRES = 40; // piste d'arrivée (quilles) après la ligne
const smooth = (t) => t * t * (3 - 2 * t);

export function creerPiste(niveau, barrieres) {
  const troncons = [...niveau.troncons, { len: 12, objs: [], fin: 1 }, { len: APRES, w: 11, objs: [['q', 17, 0, 4]] }];
  const longueur = (t) => (t.loop ? Math.round((2 * Math.PI * t.loop) / DS) * DS : t.len);
  const total = troncons.reduce((a, t) => a + longueur(t), 0);
  const n = Math.round(total / DS) + 1;
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
  const H = new Float32Array(n), K = new Float32Array(n), W0 = new Float32Array(n), W = new Float32Array(n);
  const trou = new Uint8Array(n);
  const objets = [], cps = [], trous = [], boucles = [], spirales = [], tunnels = [], aimants = [], marches = [], wagons = [], fragiles = [], toiles = [], foules = [], sous = new Uint8Array(n);
  let i = 0, s0 = 0, y0 = 0, x = 0, z = 0, h = 0, ligne = 0;
  for (const t of troncons) {
    const len = longueur(t);
    if (t.spirale) spirales.push({ s0, s1: s0 + len, centre: t.centre });
    // tronçons voisins dans le même tunnel : un seul tunnel
    if (t.tunnel) { const d = tunnels.at(-1); if (d && d.s1 === s0) d.s1 += len; else tunnels.push({ s0, s1: s0 + len, sous: !!t.sous }); }
    if (t.marches) marches.push([s0, s0 + len]);
    if (t.wagon) { const d = wagons.at(-1); if (d && d[1] === s0) d[1] += len; else wagons.push([s0, s0 + len]); }
    if (t.foule) foules.push([s0, s0 + len]);
    if (t.toile) toiles.push([s0, s0 + len]);
    if (t.fragile) fragiles.push([s0, s0 + len]);
    if (t.aimant) aimants.push([s0, s0 + len]);
    const m = Math.round(len / DS);
    const turn = ((t.turn || 0) * Math.PI) / 180;
    const w = t.w || niveau.w;
    if (t.cp) cps.push(s0 + 1);
    if (t.trou) trous.push([s0, s0 + len]);
    for (const o of t.objs) objets.push([o[0], s0 + o[1], ...o.slice(2)]);
    if (t.canon) {
      // Vol en canon : pas de route ; la boule monte de `rise` en suivant une courbe (arc = hauteur en plus au milieu)
      boucles.push({ canon: 1, s0, s1: s0 + len, arc: t.canon, fil: t.fil, x, y: y0, z, cos: Math.cos(h), sin: Math.sin(h) });
    }
    if (t.loop) {
      // Looping : pour la physique c'est une ligne droite plate ; seule la mise en place dans le monde s'enroule
      const o = { s0, s1: s0 + len, r: len / (2 * Math.PI), ecart: t.ecart || w + 2.5, x, y: y0, z, cos: Math.cos(h), sin: Math.sin(h) };
      boucles.push(o);
      for (let j = 0; j < m; j++, i++) {
        const f = j / m, av = Math.sin(f * 2 * Math.PI) * o.r, dr = smooth(f) * o.ecart;
        X[i] = x + o.sin * av + o.cos * dr; Z[i] = z - o.cos * av + o.sin * dr; Y[i] = y0; H[i] = h; W0[i] = w;
      }
      x += o.cos * o.ecart; z += o.sin * o.ecart; s0 += len;
      continue;
    }
    for (let j = 0; j < m; j++, i++) {
      const f = j / m;
      X[i] = x; Z[i] = z; H[i] = h;
      // spirale : virage constant, avec entrée et sortie douces
      K[i] = t.spirale ? (turn / t.len / 0.9) * smooth(Math.min(1, f / 0.1, (1 - f) / 0.1)) : (turn * (1 - Math.cos(2 * Math.PI * f))) / t.len;
      Y[i] = y0 + (t.rise || 0) * (t.marches ? Math.floor(f * t.marches + 0.001) / t.marches : t.trou ? f : t.rampe ? f * f : t.spirale ? smooth(f) * 0.4 + f * 0.6 : smooth(f));
      W0[i] = w;
      trou[i] = t.trou || 0;
      sous[i] = t.sous ? 1 : 0;
      x += Math.sin(h) * DS;
      z -= Math.cos(h) * DS;
      h += K[i] * DS;
    }
    s0 += t.len;
    y0 += t.rise || 0;
    if (t.fin) ligne = s0;
  }
  X[i] = x; Y[i] = y0; Z[i] = z; H[i] = h; W0[i] = W0[i - 1];
  // Largeur adoucie d'un tronçon à l'autre
  for (let k = 0; k < n; k++) {
    let a = 0, c = 0;
    for (let d = -5; d <= 5; d++) if (W0[k + d]) { a += W0[k + d]; c++; }
    W[k] = a / c;
  }

  const idx = (s) => Math.max(0, Math.min(n - 2, Math.floor(s / DS)));
  const lit = (A, s) => {
    const k = idx(s), f = Math.max(0, Math.min(1, s / DS - k));
    return A[k] + (A[k + 1] - A[k]) * f;
  };
  const boucleA = (s) => { for (const o of boucles) if (s >= o.s0 && s < o.s1) return o; return null; };
  const piste = {
    total, ligne, objets, cps, trous, boucles, boucleA, n, X, Y, Z,
    spirales, tunnels, aimants, wagons, fragiles, toiles, foules, sous,
    fouleA: (s) => foules.some(([a, b]) => s >= a && s < b),
    toileA: (s) => toiles.some(([a, b]) => s >= a && s < b),
    wagonA: (s) => { for (const o of wagons) if (s >= o[0] && s < o[1]) return o; return null; },
    fragileA: (s) => fragiles.some(([a, b]) => s >= a && s < b),
    marcheA: (s) => marches.some(([a, b]) => s >= a - DS && s < b),
    aimantA: (s) => aimants.some(([a, b]) => s >= a && s < b),
    tunnelA: (s) => { for (const o of tunnels) if (s >= o.s0 && s < o.s1) return o; return null; },
    y: (s) => lit(Y, s),
    // hauteur en plus pendant un vol en canon
    arc: (s) => { for (const o of boucles) if (o.canon && s > o.s0 && s < o.s1) { const f = (s - o.s0) / (o.s1 - o.s0); return 4 * o.arc * f * (1 - f); } return 0; },
    cap: (s) => lit(H, s),
    courbure: (s) => lit(K, s),
    largeur: (s) => lit(W, s),
    estTrou: (s) => s >= 0 && trou[idx(s)] > (barrieres ? 1 : 0),
    // Repère piste -> monde. h = hauteur au-dessus de la piste. Prolongé tout droit aux deux bouts.
    // plat = vrai : reste au sol dans un looping (caméra)
    pos(s, u, h2, out, plat = false) {
      const o = boucles.length ? boucleA(s) : null;
      if (o?.canon) h2 += piste.arc(s);
      else if (o) {
        const f = (s - o.s0) / (o.s1 - o.s0), a = f * 2 * Math.PI, d = u + smooth(f) * o.ecart;
        const av = plat ? 0 : (o.r - h2) * Math.sin(a), y = plat ? h2 : o.r - (o.r - h2) * Math.cos(a);
        return out.set(o.x + o.sin * av + o.cos * d, o.y + y, o.z - o.cos * av + o.sin * d);
      }
      const c = Math.max(0, Math.min(total, s)), cap = lit(H, c), e = s - c;
      return out.set(
        lit(X, c) + Math.cos(cap) * u + Math.sin(cap) * e,
        lit(Y, c) + h2,
        lit(Z, c) + Math.sin(cap) * u - Math.cos(cap) * e,
      );
    },
  };
  return piste;
}

// Constructeur de quads avec couleur par face
function quads() {
  const p = [], c = [], su = [], col = new THREE.Color();
  return {
    q(A, B, C, D, hex, uv = [0, 9, 0, 9, 0, 9, 0, 9]) {
      col.set(hex);
      for (const v of [A, B, C, A, C, D]) { p.push(v.x, v.y, v.z); c.push(col.r, col.g, col.b); }
      for (const i of [0, 1, 2, 0, 2, 3]) su.push(uv[i * 2], uv[i * 2 + 1]);
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      g.setAttribute('su', new THREE.Float32BufferAttribute(su, 2));
      g.computeVertexNormals();
      return g;
    },
  };
}

// Piste + barrières. couleurs : { piste1, piste2, bord, cote, bar1, bar2 }, motif : damier | planches | grille
export function maillagePiste(piste, barrieres, couleurs, motif) {
  const sol = quads(), bar = quads();
  const v = (s, u, h) => piste.pos(s, u, h, new THREE.Vector3());
  const EP = 0.6;
  const couleur = (s, col, pont) => {
    const r = Math.floor(s / 2);
    if (piste.boucleA(s)) return Math.floor(s / 1.5) % 2 ? couleurs.bar1 : couleurs.bar2;
    if (pont) return Math.floor(s) % 2 ? couleurs.bar2 : couleurs.piste1;
    if (motif === 'damier') return (r + Math.floor(col / 2)) % 2 ? couleurs.piste1 : couleurs.piste2;
    if (motif === 'cubes') return CHEMINS[Math.floor(s / 24) % 3][(r * 7 + col * 3 + ((r * r) % 5)) % 3];
    if (motif === 'briques') return COULEURS[[4, 1, 2, 4, 3, 0][Math.floor(s / 12) % 6]];
    if (motif === 'planches') return Math.floor(s) % 2 ? couleurs.piste1 : couleurs.piste2;
    return s % 4 < 0.5 ? couleurs.piste2 : couleurs.piste1;
  };
  for (let s = 0; s < piste.total; s += DS) {
    const vol = piste.boucleA(s)?.canon;
    if (vol || piste.estTrou(s) || piste.wagonA(s)) continue;
    const colle = piste.aimantA(s), tuile = motif === 'tuiles'; // route en tuiles : la barrière seule, les tuiles viennent de tuiles.js
    const s1 = s + DS, a = piste.largeur(s) / 2, b = piste.largeur(s1) / 2, e = 0.3;
    if (piste.marcheA(s) && motif === 'briques') {
      // escalier de briques : le dessus reste plat jusqu'au bord, puis une face droite
      const d = piste.Y[Math.round(s / DS)] - piste.Y[Math.round(s1 / DS)], hex = COULEURS[Math.floor(s / 5) % 6];
      sol.q(v(s, -a, 0), v(s, a, 0), v(s1, b, d), v(s1, -b, d), hex, [s, -a, s, a, s1, b, s1, -b]);
      for (const k of [-1, 1]) sol.q(v(s, k * a, 0), v(s, k * a, -1.6), v(s1, k * b, d - 1.6), v(s1, k * b, d), hex, [s, 0.5, s, 0.5, s, 0.5, s, 0.5]);
      if (d > 0.01) sol.q(v(s1, -b, d), v(s1, b, d), v(s1, b, -0.05), v(s1, -b, -0.05), hex, [2, -b, 2, b, 2, b, 2, -b]);
    }
    const pont = piste.trous.some(([d, f]) => s >= d && s < f);
    const ua = (k) => (k === 0 ? -a : k === 9 ? a : -a + e + ((2 * a - 2 * e) * (k - 1)) / 7.999);
    const ub = (k) => (k === 0 ? -b : k === 9 ? b : -b + e + ((2 * b - 2 * e) * (k - 1)) / 7.999);
    if (tuile && !colle) {
      // rangées de 2 m, 4 tuiles de large ; su compte en tuiles
      for (let k = 0; k < 4; k++) {
        const x = (w, f) => -w + (w * f) / 2;
        sol.q(v(s, x(a, k), 0), v(s, x(a, k + 1), 0), v(s1, x(b, k + 1), 0), v(s1, x(b, k), 0), TEINTES[(Math.floor(s / 2) + k * 3) % 8], [s / 2, k, s / 2, k + 1, s1 / 2, k + 1, s1 / 2, k].map((z, i) => (i % 2 ? z * 0.9999 : z)));
      }
      const u0 = [0, 0, 0, 0, 0, 0, 0, 0];
      for (const k of [-1, 1]) sol.q(v(s, k * a, 0.02), v(s, k * a, -0.3), v(s1, k * b, -0.3), v(s1, k * b, 0.02), TEINTES[(Math.floor(s / 2) + (k > 0 ? 9 : 0)) % 8], u0);
    }
    // 1 colonne si la couleur ne change pas en largeur, 4 pour le damier
    if (!tuile && !piste.fragileA(s) && !piste.toileA(s) && !piste.fouleA(s) && !(motif === 'briques' && piste.marcheA(s))) {
    const bornes = (motif === 'damier' || motif === 'cubes') && !pont ? [1, 3, 5, 7, 9] : [1, 9];
    const L = (k, f) => (k === 9 ? (f ? b - e : a - e) : f ? ub(k) : ua(k));
    for (let k = 0; k < bornes.length - 1; k++) {
      const g = bornes[k], d = bornes[k + 1];
      sol.q(v(s, L(g, 0), 0), v(s, L(d, 0), 0), v(s1, L(d, 1), 0), v(s1, L(g, 1), 0), couleur(s, g, pont), [s, L(g, 0), s, L(d, 0), s1, L(d, 1), s1, L(g, 1)]);
    }
    sol.q(v(s, -a, 0), v(s, -a + e, 0), v(s1, -b + e, 0), v(s1, -b, 0), couleurs.bord, [s, -a, s, -a + e, s1, -b + e, s1, -b]);
    sol.q(v(s, a - e, 0), v(s, a, 0), v(s1, b, 0), v(s1, b - e, 0), couleurs.bord, [s, a - e, s, a, s1, b, s1, b - e]);
    sol.q(v(s, a, 0), v(s, a, -EP), v(s1, b, -EP), v(s1, b, 0), couleurs.cote);
    sol.q(v(s1, -b, 0), v(s1, -b, -EP), v(s, -a, -EP), v(s, -a, 0), couleurs.cote);
    sol.q(v(s, -a, -EP), v(s1, -b, -EP), v(s1, b, -EP), v(s, a, -EP), couleurs.cote, [s, 0, s1, 0, s1, 0, s, 0]);
    if (s === 0 || piste.estTrou(s - DS) || piste.boucleA(s - DS)?.canon || piste.wagonA(s - DS) || piste.fragileA(s - DS) || piste.toileA(s - DS) || piste.fouleA(s - DS)) sol.q(v(s, -a, 0), v(s, -a, -EP), v(s, a, -EP), v(s, a, 0), couleurs.cote);
    }
    if (barrieres) {
      const hex = Math.floor(s / 2) % 2 ? couleurs.bar1 : couleurs.bar2, HB = 0.75, l = 0.3;
      for (const k of [-1, 1]) {
        // k = côté ; i = face intérieure, o = extérieure
        const ga = k < 0 ? -a - l : a, da = ga + l, gb = k < 0 ? -b - l : b, db = gb + l;
        bar.q(v(s, ga, HB), v(s, da, HB), v(s1, db, HB), v(s1, gb, HB), hex);
        bar.q(v(s, da, HB), v(s, da, -0.2), v(s1, db, -0.2), v(s1, db, HB), hex);
        bar.q(v(s1, gb, HB), v(s1, gb, -0.2), v(s, ga, -0.2), v(s, ga, HB), hex);
      }
    }
  }
  return { sol: sol.geo(), barrieres: barrieres ? bar.geo() : null };
}
