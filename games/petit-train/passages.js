// Passages à niveau : où la vraie rue coupe nos voies, sous quel angle, à quelle hauteur, et où se posent barrières et dalles.
// Tout part de l'axe réel de la rue (OpenStreetMap) : rien n'est supposé perpendiculaire à la voie.
export const DALLE = 0.7; // dessus des dalles, 2 cm sous le rail
const RAMPE = 16; // m : raccord avec le terrain de chaque côté
const G0 = 0.655, G1 = 0.8; // m depuis l'axe de la voie : ornière et champignon du rail, laissés libres

// rue : épaisseur de la chaussée au-dessus de la hauteur rendue
export function createPassages({ track, line, sol, voies, rue }) {
  const L = {}, F = {};
  const u0 = line.crossings.filter((u) => !line.quais.some((q) => u > q.pts[0][0] - 4 && u < q.pts[q.pts.length - 1][0] + 4));
  const liste = [];

  // La rue r (points g, largeur w, trottoir tr) coupe-t-elle la voie sur un passage connu ?
  function croiser(r) {
    for (const u of u0) {
      const c = liste.find((q) => q.u === u);
      track.frame(u, F);
      const T0 = voies.coupe(u).slice().sort((a, b) => a - b), T = [T0.reduce((m, v) => (Math.abs(v) < Math.abs(m) ? v : m), 99)];
      for (const v of T0) if (v > T[T.length - 1] && v - T[T.length - 1] < 7) T.push(v);
      for (const v of T0.slice().reverse()) if (v < T[0] && T[0] - v < 7) T.unshift(v);
      const mil = (T[0] + T[T.length - 1]) / 2, X = F.x + F.rx * mil, Z = F.z + F.rz * mil, f = [F.fx, F.fz], n = [F.rx, F.rz];
      for (let i = 1; i < r.g.length; i++) {
        const [a, b] = [r.g[i - 1], r.g[i]], la = (a[0] - X) * n[0] + (a[1] - Z) * n[1], lb = (b[0] - X) * n[0] + (b[1] - Z) * n[1];
        if (la > 0 === lb > 0 || Math.abs(la - lb) < 0.5) continue;
        const t = la / (la - lb), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, e = (x - X) * f[0] + (z - Z) * f[1];
        if (Math.abs(e) > 16) continue;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = lb > la ? 1 : -1, d = [(s * (b[0] - a[0])) / l, (s * (b[1] - a[1])) / l]; // axe de la rue, vers la droite de la voie
        const cr = c || { tous: [] };
        if (!cr.tous.some((q) => q.r === r)) cr.tous.push({ r, x, z, d });
        if (c && Math.abs(c.ecart) <= Math.abs(e)) continue;
        Object.assign(cr, { u, ecart: e, x, z, d, cos: d[0] * n[0] + d[1] * n[1], sin: d[0] * f[0] + d[1] * f[1], h: r.w / 2, tr: r.tr || 0, T, g0: T[0] - 2, g1: T[T.length - 1] + 2, demi: (T[T.length - 1] - T[0]) / 2, axe: r.g, rs: [r] });
        // lisse : de « bout » (poteau, au-delà du trottoir) à « dedans », mesurés à droite du conducteur qui arrive
        cr.bout = cr.h + cr.tr + 0.5; cr.dedans = cr.h > 2.2 ? 0.2 : -cr.h * 0.8;
        cr.y = haut;
        if (!c) liste.push(cr);
      }
    }
  }
  // La rue continue souvent sous un autre tronçon du relevé, parfois coupé juste sur les rails : l'axe les enchaîne sur 60 m de chaque côté.
  function finir(rues) {
    const meme = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.1;
    for (const c of liste) {
      if (!rues.includes(c.rs[0])) continue;
      c.axes = [c.rs[0], ...c.tous.map((q) => q.r).filter((r) => r !== c.rs[0])].map((r0) => { // deux axes pour une rue à chaussées séparées
      if (r0 !== c.rs[0]) c.rs.push(r0);
      c.axe = r0.g.slice();
      for (const fin of [true, false]) for (let t = 0; t < 8; t++) {
        const n = c.axe.length, b = fin ? c.axe[n - 1] : c.axe[0], a = fin ? c.axe[n - 2] : c.axe[1];
        if (Math.hypot(b[0] - c.x, b[1] - c.z) > 60) break;
        let m = 0.5, o = null; // la suite la plus droite
        for (const r of rues) {
          if (c.rs.includes(r) || r.pont || r.t === 'service' || r.t === 'pedestrian') continue;
          const g = meme(r.g[0], b) ? r.g : meme(r.g[r.g.length - 1], b) ? r.g.slice().reverse() : null;
          if (!g) continue;
          const v = ((b[0] - a[0]) * (g[1][0] - b[0]) + (b[1] - a[1]) * (g[1][1] - b[1])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(g[1][0] - b[0], g[1][1] - b[1]) || 1);
          if (v > m) { m = v; o = [r, g]; }
        }
        if (!o) break;
        c.rs.push(o[0]);
        c.axe = fin ? [...c.axe, ...o[1].slice(1)] : [...o[1].slice(1).reverse(), ...c.axe];
      }
      return c.axe;
      });
      c.axe = c.axes[0];
      c.cotes = [1, -1].map((k) => { // chaussées séparées : barrière à droite de celle que prend le conducteur, sur toute sa largeur
        const droite = (q) => k * ((q.x - c.x) * c.d[1] - (q.z - c.z) * c.d[0]), q = c.tous.reduce((m, v) => (droite(v) > droite(m) ? v : m)), seul = c.tous.length < 2;
        const v = { ...c, x: q.x, z: q.z, d: q.d, axe: c.axes[[c.rs[0], ...c.tous.map((o) => o.r).filter((r) => r !== c.rs[0])].indexOf(q.r)], dedans: seul ? c.dedans : 0.3 - c.h };
        return { ...cote(v, k), r: q.r, dedans: v.dedans };
      });
    }
  }
  // point à la distance t du milieu des voies en suivant la rue (k : 1 vers la droite, -1 vers la gauche), et sens vers l'extérieur
  function suivre(c, t, k) {
    const g = c.axe, n = [[c.x, c.z]];
    let s = 0, m = 1e9;
    for (let i = 1; i < g.length; i++) { const X = g[i][0] - g[i - 1][0], Z = g[i][1] - g[i - 1][1], q = Math.max(0, Math.min(1, ((c.x - g[i - 1][0]) * X + (c.z - g[i - 1][1]) * Z) / (X * X + Z * Z || 1))), d = Math.hypot(g[i - 1][0] + X * q - c.x, g[i - 1][1] + Z * q - c.z); if (d < m) { m = d; s = i; } }
    const av = (g[s][0] - g[s - 1][0]) * c.d[0] + (g[s][1] - g[s - 1][1]) * c.d[1] > 0 === k > 0;
    for (let q = av ? s : s - 1; q >= 0 && q < g.length; q += av ? 1 : -1) n.push(g[q]);
    for (let q = 1; q < n.length; q++) {
      const X = n[q][0] - n[q - 1][0], Z = n[q][1] - n[q - 1][1], l = Math.hypot(X, Z);
      if (l < 0.01) continue;
      if (t <= l || q === n.length - 1) return { x: n[q - 1][0] + (X / l) * t, z: n[q - 1][1] + (Z / l) * t, o: [X / l, Z / l], t };
      t -= l;
    }
    return { x: c.x + c.d[0] * k * t, z: c.z + c.d[1] * k * t, o: [c.d[0] * k, c.d[1] * k] };
  }
  // barrière d'un côté : le plus près possible des voies, toute la lisse à plus de 3,4 m de l'axe de la voie voisine, même si la rue est de biais
  function cote(c, k) {
    for (let t = 4; t < 40; t += 0.2) {
      const q = suivre(c, t, k), libre = [c.dedans, c.bout, c.bout + 0.6].every((e) => [0, 0.9].every((a) => { const l = lat([q.x + q.o[0] * a + q.o[1] * e, q.z + q.o[1] * a - q.o[0] * e]); return k > 0 ? l - c.T[c.T.length - 1] > 3.4 : c.T[0] - l > 3.4; }));
      if (libre) return { x: q.x, z: q.z, o: q.o, recul: t };
    }
    return { ...suivre(c, 8, k), recul: 8 };
  }
  const distAxe = (c, x, z) => { let m = 1e9; for (const g of c.axes || [c.axe]) for (let i = 1; i < g.length; i++) { const X = g[i][0] - g[i - 1][0], Z = g[i][1] - g[i - 1][1], t = Math.max(0, Math.min(1, ((x - g[i - 1][0]) * X + (z - g[i - 1][1]) * Z) / (X * X + Z * Z || 1))); m = Math.min(m, Math.hypot(g[i - 1][0] + X * t - x, g[i - 1][1] + Z * t - z)); } return m; };
  const proche = (x, z, m = 55) => liste.find((c) => Math.abs(c.x - x) < m && Math.abs(c.z - z) < m);

  // Hauteur de la base d'une rue près d'un passage (null : le terrain). Plate sur les voies, raccord doux ensuite, éteinte loin de la rue.
  function haut(x, z) {
    const c = proche(x, z);
    if (!c) return null;
    track.locate(x, z, L);
    const a = Math.max(0, c.g0 - L.lat, L.lat - c.g1);
    if (a >= RAMPE) return null;
    const e = distAxe(c, x, z) - c.h - c.tr - 0.6;
    if (e >= 6) return null;
    const t = a / RAMPE, g = sol.hauteur(x, z), s = 1 - t * t * (3 - 2 * t), y = g + (DALLE - rue - g) * s * (e > 0 ? 1 - e / 6 : 1);
    return y;
  }
  const lat = (p) => { track.locate(p[0], p[1], L); return L.lat; };
  // partie du polygone P entre deux écarts à la voie
  function trancher(P, l0, l1) {
    for (const [v, k] of [[l0, 1], [l1, -1]]) {
      const o = [], D = P.map((p) => (p[2] - v) * k);
      P.forEach((p, i) => { const j = (i + 1) % P.length, q = P[j]; if (D[i] >= 0) o.push(p); if (D[i] >= 0 !== D[j] >= 0) { const t = D[i] / (D[i] - D[j]); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, v]); } });
      P = o;
      if (P.length < 3) return null;
    }
    return P;
  }
  // Découpe un morceau de rue : dehors(P) pour la chaussée, dalle(P) entre et autour des rails
  function decouper(c, P, dehors, dalle) {
    const Q = P.map((p) => [p[0], p[1], lat(p)]), T = c.T;
    for (const [a, b] of [[-1e4, c.g0], [c.g1, 1e4]]) { const q = trancher(Q, a, b); if (q) dehors(q); }
    if (Q.every((p) => p[2] < c.g0) || Q.every((p) => p[2] > c.g1)) return;
    const B = [c.g0, ...T.flatMap((v) => [v - G1, v - G0, v + G0, v + G1]), c.g1];
    for (let i = 0; i < B.length; i += 2) { const q = trancher(Q, B[i], B[i + 1]); if (q) dalle(q); }
  }
  // position le long de la rue depuis le milieu des voies (+ : à droite de notre voie)
  const long = (c, x, z) => (x - c.x) * c.d[0] + (z - c.z) * c.d[1];
  return { u0, liste, croiser, finir, haut, proche, decouper, long, distAxe, lat };
}
